import { chordId } from "./chord.ts";
import { formsToSave, withForm, type Positions, type Step } from "./forms.ts";
import type { Prefs } from "./names.ts";

type Instrument = Prefs["instrument"];
type Snapshot = { steps: Step[]; sel: number };
export type Path = Snapshot & { history: Snapshot[] };

export const emptyPath = (): Path => ({ steps: [], sel: -1, history: [] });

export const pathFrom = (steps: Step[]): Path => ({ steps, sel: steps.length - 1, history: [] });

const commit = (p: Path, steps: Step[], sel: number): Path => ({ steps, sel, history: [...p.history, { steps: p.steps, sel: p.sel }] });

export const select = (p: Path, i: number): Path => (i >= 0 && i < p.steps.length ? { ...p, sel: i } : p);

export const insert = (p: Path, step: Step): Path => commit(p, p.steps.toSpliced(p.sel + 1, 0, step), p.sel + 1);

export const swap = (p: Path, step: Step): Path => (p.sel < 0 ? insert(p, step) : commit(p, p.steps.with(p.sel, step), p.sel));

export function reshape(p: Path, instrument: Instrument, positions: Positions | undefined, capo: number): Path {
  if (p.sel < 0) return p;
  return { ...p, steps: p.steps.with(p.sel, withForm(p.steps[p.sel], instrument, positions, capo)) };
}

export function remove(p: Path): Path {
  if (p.sel < 0) return p;
  const steps = p.steps.toSpliced(p.sel, 1);
  return commit(p, steps, Math.min(Math.max(p.sel - 1, 0), steps.length - 1));
}

export function undo(p: Path): Path {
  const last = p.history.at(-1);
  return last ? { ...last, history: p.history.slice(0, -1) } : p;
}

export const canUndo = (p: Path) => p.history.length > 0;

export const savePayload = (p: Path, instrument: Instrument, capo: number) => ({
  chords: p.steps.map((s) => chordId(s.chord)),
  forms: formsToSave(p.steps, instrument, capo),
});
