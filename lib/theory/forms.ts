import { chordPcs, type Chord } from "./chord.ts";
import { capoShapes, shapeMidi } from "./fretboard.ts";
import { mod, type Prefs } from "./names.ts";
import { KEY_HI, KEY_LO, pianoForms } from "./voicing.ts";

type Instrument = Prefs["instrument"];
export type Positions = (number | null)[];
export type Forms = { guitar?: Positions; piano?: number[] };
export type Step = { chord: Chord; forms: Forms; capo?: number };

export const samePositions = (a: Positions, b: Positions) => a.length === b.length && a.every((x, i) => x === b[i]);

export function fits(chord: Chord, instrument: Instrument, positions: Positions, capo: number) {
  const guitar = instrument === "guitar";
  const midis = guitar
    ? shapeMidi({ frets: positions, base: 1, barre: null }, capo).sort((a, b) => a - b)
    : positions.filter((m): m is number => m != null);
  const bass = mod(chord.bass ?? chord.root);
  const allowed = new Set([...chordPcs(chord).map((p) => mod(p)), bass]);
  const inRange = guitar || (midis.length <= 10 && midis.every((m, i) => m >= KEY_LO && m <= KEY_HI && (!i || m > midis[i - 1])));
  const bassOk = !(guitar || bass !== chord.root) || mod(midis[0]) === bass;
  return midis.length >= 3 && inRange && bassOk && midis.every((m) => allowed.has(mod(m)));
}

export function chosenForm(step: Step, instrument: Instrument, capo: number): Positions | undefined {
  if (instrument === "piano") return step.forms.piano;
  return step.capo === capo ? step.forms.guitar : undefined;
}

export function withForm(step: Step, instrument: Instrument, positions: Positions | undefined, capo: number): Step {
  if (!positions || !fits(step.chord, instrument, positions, capo)) return step;
  if (instrument === "piano") return { ...step, forms: { ...step.forms, piano: positions as number[] } };
  return { ...step, capo, forms: { ...step.forms, guitar: positions } };
}

export function formAt(chord: Chord, prev: Chord | undefined, instrument: Instrument, capo: number, index: number): Positions | undefined {
  return instrument === "guitar" ? capoShapes(chord, capo)[index]?.frets : pianoForms(chord, prev)[index]?.midis;
}

export const playedForm = (steps: Step[], i: number, instrument: Instrument, capo: number) =>
  chosenForm(steps[i], instrument, capo) ?? formAt(steps[i].chord, steps[i - 1]?.chord, instrument, capo, 0);

export function formsToSave(steps: Step[], instrument: Instrument, capo: number): (Forms | null)[] {
  return steps.map((step, i) => {
    const shown = withForm({ chord: step.chord, forms: {} }, instrument, playedForm(steps, i, instrument, capo), capo).forms;
    const forms: Forms = {};
    const guitar = shown.guitar ?? chosenForm(step, "guitar", capo);
    const piano = shown.piano ?? step.forms.piano;
    if (guitar) forms.guitar = guitar;
    if (piano) forms.piano = piano;
    return guitar || piano ? forms : null;
  });
}
