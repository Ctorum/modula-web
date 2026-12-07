import type { Chord } from "./theory/chord.ts";
import { capoShapes, shapeMidi } from "./theory/fretboard.ts";
import { voice, type Voicing } from "./theory/voicing.ts";

// Síntese (Web Audio), sem arquivos de amostra: funciona offline e carrega instantâneo.
//
// Piano: gravações reais do Salamander Grand Piano (Yamaha C5, Alexander Holm, CC-BY 3.0) em public/piano,
// transpostas até 1,5 semitom a partir da amostra mais próxima; enquanto carregam, toca a síntese de reserva.
//
// Violão de nylon (Karplus-Strong estendido): excitação suave de ponta de dedo, pente da posição do toque,
// filtro de laço de 3 pontos de fase zero (afina exato e os agudos morrem rápido), ganho de laço pelo T60,
// caixa com ressonâncias de ar (~100 Hz) e tampo (~210 Hz) e topo escurecido.
// Ref.: CMU 15-322 cap. 12; Jaffe & Smith, 1983.
let ctx: AudioContext | null = null;
let master: GainNode;
let verb: GainNode;
let noise: AudioBuffer;
let guitarBus: AudioNode;
let last: Voicing | undefined;

/** Instrumento escolhido nos Ajustes (mesma chave do app), para o som acompanhar o diagrama. */
function instrument(): "piano" | "guitar" {
  try {
    return JSON.parse(localStorage.getItem("modula:prefs") ?? "{}").instrument === "guitar" ? "guitar" : "piano";
  } catch {
    return "piano";
  }
}

function capo(): number {
  try {
    return JSON.parse(localStorage.getItem("modula:prefs") ?? "{}").capo || 0;
  } catch {
    return 0;
  }
}

function volume(): number {
  try {
    const v = JSON.parse(localStorage.getItem("modula:prefs") ?? "{}").volume;
    return typeof v === "number" ? clamp(v / 100, 0, 1) : 1;
  } catch {
    return 1;
  }
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function biquad(c: AudioContext, type: BiquadFilterType, f: number, q: number, gain = 0) {
  const n = c.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  n.gain.value = gain;
  return n;
}

/** Liga os nós em série e devolve [entrada, saída]. */
function chain(nodes: AudioNode[]): [AudioNode, AudioNode] {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  return [nodes[0], nodes[nodes.length - 1]];
}

function ensure() {
  if (!ctx) {
    const c = (ctx = new AudioContext());
    master = c.createGain();
    const comp = c.createDynamicsCompressor();
    master.connect(comp).connect(c.destination);

    const conv = c.createConvolver();
    const len = Math.floor(c.sampleRate * 2);
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    conv.buffer = ir;
    verb = c.createGain();
    verb.gain.value = 0.22;
    verb.connect(conv).connect(master);

    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.08), c.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // caixa do violão
    const [gi, go] = chain([
      c.createGain(),
      biquad(c, "peaking", 100, 4, 5),
      biquad(c, "peaking", 210, 3, 4),
      biquad(c, "peaking", 430, 4, 2.5),
      biquad(c, "highshelf", 2500, 0.7, -5),
      biquad(c, "lowpass", 4200, 0.6),
    ]);
    guitarBus = gi;
    go.connect(master);
    const gs = c.createGain();
    gs.gain.value = 0.3;
    go.connect(gs).connect(verb);

  }
  master.gain.value = 0.7 * volume() ** 2;
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// ---------- piano ----------

/** Síntese de reserva (timbre original do app), usada enquanto as gravações carregam ou se falharem. */
function pianoSynth(c: AudioContext, midi: number, t: number, dur: number, vel: number) {
  const f = freq(midi);
  const g = c.createGain();
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(Math.min(f * 7, 5200), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.6, 500), t + dur * 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vel, t + 0.012);
  g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [type, mul, gain, det] of [["triangle", 1, 1, 0], ["sine", 2, 0.28, 3], ["sine", 1, 0.5, -4]] as const) {
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = type;
    o.frequency.value = f * mul;
    o.detune.value = det;
    og.gain.value = gain;
    o.connect(og).connect(lp);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  lp.connect(g);
  g.connect(master);
  g.connect(verb);
}

const ROOTS: Record<string, number> = { C3: 48, Ds3: 51, Fs3: 54, A3: 57, C4: 60, Ds4: 63, Fs4: 66, A4: 69, C5: 72 };
const samples: { midi: number; buf: AudioBuffer }[] = [];
let loading = false;

// decodifica com um contexto à parte, assim carrega no início da página, sem esperar o primeiro toque
function loadPiano() {
  if (loading || typeof window === "undefined") return;
  loading = true;
  const c = new OfflineAudioContext(2, 1, 44100);
  for (const [name, midi] of Object.entries(ROOTS)) {
    fetch(`/piano/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((b) => c.decodeAudioData(b))
      .then((buf) => samples.push({ midi, buf }))
      .catch(() => {});
  }
}

loadPiano();

function piano(c: AudioContext, midi: number, t: number, dur: number, vel: number) {
  if (samples.length < Object.keys(ROOTS).length) return pianoSynth(c, midi, t, dur, vel);
  const s = samples.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a));
  const src = c.createBufferSource();
  src.buffer = s.buf;
  src.playbackRate.value = Math.pow(2, (midi - s.midi) / 12);
  const g = c.createGain();
  g.gain.setValueAtTime(vel * 5.1, t);
  // abafador ao soltar a tecla; o resto do decaimento vem da própria gravação
  g.gain.setValueAtTime(vel * 5.1, t + dur);
  g.gain.setTargetAtTime(0, t + dur, 0.12);
  src.connect(g);
  g.connect(master);
  const send = c.createGain();
  send.gain.value = 0.3;
  g.connect(send).connect(verb);
  src.start(t);
  src.stop(t + dur + 1);
}

// ---------- violão ----------

const plucks = new Map<number, { buf: AudioBuffer; rate: number }>();

/** Karplus-Strong estendido: excitação suave + pente da posição do toque + laço [h, 1-2h, h] com ganho pelo T60. */
function pluck(c: AudioContext, midi: number) {
  const hit = plucks.get(midi);
  if (hit) return hit;
  const sr = c.sampleRate;
  const f = freq(midi);
  const N = Math.max(4, Math.round(sr / f));
  const buf = c.createBuffer(1, Math.floor(sr * 3.5), sr);
  const d = buf.getChannelData(0);

  // ruído repetível por nota, suavizado (ponta de dedo / unha macia: sem estridência)
  let seed = midi * 7919 + 17;
  const e = new Float32Array(N);
  let prev = 0;
  for (let i = 0; i < N; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    prev = 0.3 * ((seed / 2 ** 32) * 2 - 1) + 0.7 * prev;
    e[i] = prev;
  }
  // posição do toque (~1/6 da corda, perto da boca): pente x[n] - x[n - βN]
  const k = Math.max(1, Math.round(N / 6));
  const line = new Float32Array(N);
  let mean = 0;
  for (let i = 0; i < N; i++) {
    line[i] = e[i] - e[(i - k + N) % N];
    mean += line[i] / N;
  }
  for (let i = 0; i < N; i++) line[i] -= mean;

  // T60: graves sustentam, agudos morrem logo (nylon)
  const T = clamp(4.2 - (midi - 40) * 0.04, 1.4, 4.2);
  const g = Math.pow(10, (-3 * N) / (sr * T));
  const h = 0.22;
  let idx = 0;
  let old = line[N - 1]; // valor anterior, que o laço de 3 pontos precisa
  let peak = 0;
  for (let i = 0; i < d.length; i++) {
    const a = line[idx];
    line[idx] = g * (h * old + (1 - 2 * h) * a + h * line[(idx + 1) % N]);
    old = a;
    d[i] = a;
    peak = Math.max(peak, Math.abs(a));
    idx = (idx + 1) % N;
  }
  for (let i = 0; i < d.length; i++) d[i] /= peak || 1;
  // o laço de fase zero tem período exato N amostras: lê mais rápido/devagar só para corrigir o arredondamento
  const entry = { buf, rate: (f * N) / sr };
  plucks.set(midi, entry);
  return entry;
}

function guitar(c: AudioContext, midi: number, t: number, dur: number, vel: number) {
  const { buf, rate } = pluck(c, midi);
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = c.createGain();
  const v = vel * 3.7;
  g.gain.setValueAtTime(v, t);
  g.gain.setValueAtTime(v, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
  src.connect(g).connect(guitarBus);
  src.start(t);
  src.stop(t + dur + 0.6);
  // toque da unha/ponta do dedo na corda: ruído grave curtíssimo
  const n = c.createBufferSource();
  n.buffer = noise;
  const lp = biquad(c, "lowpass", 1400, 0.7);
  const ng = c.createGain();
  ng.gain.setValueAtTime(vel * 0.5, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
  n.connect(lp).connect(ng).connect(guitarBus);
  n.start(t);
  n.stop(t + 0.04);
}

// ---------- API ----------

/** Toca um acorde e devolve a duração em segundos. Piano: leve arpejo; violão: rasgueado da forma mais fácil. */
export function playChord(chord: Chord, at = 0, dur = 1.5, form?: (number | null)[]): number {
  const c = ensure();
  const t0 = c.currentTime + 0.02 + at;
  if (instrument() === "guitar") {
    const n = capo();
    const frets = form ?? capoShapes(chord, n)[0]?.frets;
    const v = voice(chord);
    const midis = frets ? shapeMidi({ frets, base: 1, barre: null }, n) : [v.bass, ...v.notes];
    midis.forEach((m, i) => guitar(c, m, t0 + i * 0.042, dur, i < 2 ? 0.14 : 0.12));
    return at + dur;
  }
  const v = form ? { bass: form[0]!, notes: form.slice(1) as number[] } : voice(chord, last);
  last = v;
  piano(c, v.bass, t0, dur, 0.22);
  v.notes.forEach((m, i) => piano(c, m, t0 + 0.012 + i * 0.018, dur - 0.05, 0.12));
  return at + dur;
}

/** Toca A e depois B, com condução de vozes. */
export function playTransition(a: Chord, b: Chord, aForm?: (number | null)[], bForm?: (number | null)[]) {
  last = undefined;
  playChord(a, 0, 1.1, aForm);
  return playChord(b, 1.0, 1.8, bForm);
}

export function playSequence(chords: Chord[], forms?: ((number | null)[] | undefined)[]) {
  last = undefined;
  chords.forEach((c, i) => playChord(c, i * 1.05, i === chords.length - 1 ? 2 : 1.2, forms?.[i]));
  return chords.length * 1.05 + 1;
}

export function resetVoicing() {
  last = undefined;
}

/** Toca notas exatas (MIDI), da primeira à última, como um acorde dedilhado. Serve aos diagramas. */
export function playNotes(midis: number[], dur = 1.8, gap = 0.04, on = instrument()): number {
  const c = ensure();
  last = undefined;
  const t0 = c.currentTime + 0.02;
  const play = on === "guitar" ? guitar : piano;
  midis.forEach((m, i) => play(c, m, t0 + i * gap, dur, 0.14));
  return dur;
}
