import type { Chord } from "./theory/chord.ts";
import { voice, type Voicing } from "./theory/voicing.ts";

// Síntese simples (Web Audio): sem arquivos de amostra, funciona offline e carrega instantâneo.
let ctx: AudioContext | null = null;
let master: GainNode;
let verb: GainNode;
let last: Voicing | undefined;

function ensure() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.7;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    conv.buffer = buf;
    verb = ctx.createGain();
    verb.gain.value = 0.22;
    verb.connect(conv).connect(master);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function tone(c: AudioContext, midi: number, t: number, dur: number, vel: number) {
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

/** Toca um acorde (leve arpejo) e devolve a duração em segundos. */
export function playChord(chord: Chord, at = 0, dur = 1.5): number {
  const c = ensure();
  const v = voice(chord, last);
  last = v;
  const t0 = c.currentTime + 0.02 + at;
  tone(c, v.bass, t0, dur, 0.22);
  v.notes.forEach((m, i) => tone(c, m, t0 + 0.012 + i * 0.018, dur - 0.05, 0.12));
  return at + dur;
}

/** Toca A e depois B, com condução de vozes. */
export function playTransition(a: Chord, b: Chord) {
  last = undefined;
  playChord(a, 0, 1.1);
  return playChord(b, 1.0, 1.8);
}

export function playSequence(chords: Chord[]) {
  last = undefined;
  chords.forEach((c, i) => playChord(c, i * 1.05, i === chords.length - 1 ? 2 : 1.2));
  return chords.length * 1.05 + 1;
}

export function resetVoicing() {
  last = undefined;
}

/** Toca notas exatas (MIDI), da primeira à última, como um acorde dedilhado. Serve aos diagramas. */
export function playNotes(midis: number[], dur = 1.8, gap = 0.04): number {
  const c = ensure();
  last = undefined;
  const t0 = c.currentTime + 0.02;
  midis.forEach((m, i) => tone(c, m, t0 + i * gap, dur, 0.14));
  return dur;
}
