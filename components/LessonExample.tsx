"use client";
import { useEffect, useRef, useState } from "react";
import { playNotes } from "@/lib/audio";
import { usePrefs } from "@/lib/storage";
import { chordText, parseChord, type Chord } from "@/lib/theory/chord";
import { shapeMidi, shapes, type Shape, barreOf } from "@/lib/theory/fretboard";
import { analyze } from "@/lib/theory/key";
import { describeChord } from "@/lib/theory/label";
import type { Example, Step } from "@/lib/theory/lessons";
import { mod, noteName, type Key, type Prefs } from "@/lib/theory/names";
import { KEY_HI, pianoForms, voice, type Voicing } from "@/lib/theory/voicing";
import { FnMark } from "./FnMark";
import { Fretboard } from "./Fretboard";
import { Keyboard } from "./Keyboard";

const C_MAJOR: Key = { tonic: 0, mode: "major" };

const fromCode = (code: string): Shape => {
  const frets = [...code].map((f) => (f === "x" ? null : +f));
  return { frets, base: 1, barre: barreOf(frets) };
};

/** Posição fundamental com as notas na ordem da fórmula (a nona fica no alto); o que não cabe usa a forma do app. */
function rootPosition(c: Chord) {
  const forms = pianoForms(c);
  const f = forms.find((x) => x.name === "Fundamental" || x.name === "Fechada") ?? forms[0];
  if (c.q.endsWith("9") && c.bass === undefined) {
    const low = 48 + c.root;
    const ninth = [...forms[0].midis, ...f.midis].find((m) => mod(m - c.root) === 2)!;
    const rest = f.midis.filter((m) => mod(m - c.root) !== 2);
    let top = ninth;
    while (top < Math.max(...rest)) top += 12;
    if (top <= KEY_HI && rest[0] === low) return [...rest, top];
  }
  return f.midis;
}

function render(steps: Step[], guitar: boolean, led: boolean, prefs: Prefs) {
  let prev: Voicing | undefined;
  return steps.map((s) => {
    if (typeof s !== "string") {
      const shape = fromCode(s.frets);
      return { label: s.label, shape, midis: shapeMidi(shape) };
    }
    const c = (parseChord(s) as { chord: Chord }).chord;
    const label = chordText(c, prefs);
    if (guitar) {
      const shape = shapes(c)[0];
      return { label, shape, midis: shape ? shapeMidi(shape) : [] };
    }
    if (!led) return { label, midis: rootPosition(c) };
    prev = voice(c, prev);
    return { label, midis: [prev.bass, ...prev.notes] };
  });
}

/** Um exemplo audível: cada passo toca e aparece no instrumento, marcando o que mudou em relação ao anterior.
 *  Com `degrees`, cada acorde mostra também o grau e a função em C maior. */
export function LessonExample({ example, degrees }: { example: Example; degrees?: boolean }) {
  const [stored] = usePrefs();
  const prefs: Prefs = { ...stored, instrument: example.on ?? stored.instrument, accidental: example.sharp ? "sharp" : "flat" };
  const guitar = prefs.instrument === "guitar";
  const steps = render(example.steps, guitar, !!example.led, prefs);
  const [at, setAt] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => timers.current.splice(0).forEach(clearTimeout);
  useEffect(() => stop, []);

  const sound = (i: number) => {
    setAt(i);
    playNotes(steps[i].midis, 1.5, guitar ? 0.045 : 0.015, prefs.instrument);
  };
  const playAll = () => {
    stop();
    timers.current = steps.map((_, i) => setTimeout(() => sound(i), i * 1100));
  };

  const fns = degrees
    ? example.steps.map((s) => {
        const r = typeof s === "string" ? parseChord(s) : undefined;
        if (!r?.ok) return undefined;
        const ana = analyze(r.chord, C_MAJOR);
        return { roman: ana.roman, ...describeChord(ana, C_MAJOR, prefs) };
      })
    : [];
  const cur = steps[at];
  const before = steps[at - 1];
  const had = new Set(before?.midis.map((m) => mod(m)));
  const has = new Set(cur.midis.map((m) => mod(m)));

  return (
    <div className="ex">
      <p>{example.hear}</p>
      <div className="ex-steps">
        <button type="button" className="btn btn-primary" onClick={playAll}>Ouvir em sequência</button>
        {steps.map((s, i) => (
          <button key={i} type="button" className="chip" aria-pressed={i === at} onClick={() => (stop(), sound(i))}>
            {s.label}
            {fns[i] && <span className="ex-rn"><FnMark fn={fns[i].fn} />{fns[i].roman}</span>}
          </button>
        ))}
      </div>
      {guitar ? (
        cur.shape ? (
          <Fretboard frets={cur.shape.frets} base={cur.shape.base} from={before?.shape?.frets} prefs={prefs} />
        ) : (
          <p className="hint">Sem forma prática no violão.</p>
        )
      ) : (
        <Keyboard
          midis={cur.midis.filter((m) => m >= 48 && m <= KEY_HI)}
          entering={before ? cur.midis.filter((m) => !had.has(mod(m))) : []}
          leaving={before ? before.midis.filter((m) => !has.has(mod(m))) : []}
          prefs={prefs}
        />
      )}
      {fns[at] && <p className="hero-fn"><FnMark fn={fns[at].fn} />{fns[at].txt}</p>}
      <p className="ex-notes" aria-live="polite">
        {cur.label}, do grave ao agudo: {[...cur.midis].sort((a, b) => a - b).map((m) => noteName(m, prefs)).join(" ")}
        {before && (guitar ? ". Bolinha vazada: posição que mudou." : ". Bolinha vazada: nota que entrou; ×: nota que saiu.")}
      </p>
    </div>
  );
}
