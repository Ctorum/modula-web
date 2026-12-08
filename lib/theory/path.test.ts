import assert from "node:assert/strict";
import { test } from "node:test";
import { chordId, type Chord } from "./chord.ts";
import { formsToSave, type Step } from "./forms.ts";
import { capoShapes } from "./fretboard.ts";
import { canUndo, emptyPath, insert, pathFrom, remove, reshape, savePayload, select, swap, undo, type Path } from "./path.ts";
import { pianoForms } from "./voicing.ts";

const C: Chord = { root: 0, q: "maj" };
const Am: Chord = { root: 9, q: "min7" };
const Dm: Chord = { root: 2, q: "min7" };
const G7: Chord = { root: 7, q: "dom7" };
const F: Chord = { root: 5, q: "maj" };
const E7: Chord = { root: 4, q: "dom7" };

const step = (chord: Chord): Step => ({ chord, forms: {} });
const ids = (p: Path) => p.steps.map((s) => chordId(s.chord));
const walk = (...chords: Chord[]) => chords.reduce((p, c) => insert(p, step(c)), emptyPath());
const fourChords = () => pathFrom([C, Am, Dm, G7].map(step));
const names = (...chords: Chord[]) => chords.map(chordId);

test("an empty path has nothing selected and nothing to undo", () => {
  const p = emptyPath();
  assert.equal(p.sel, -1);
  assert.deepEqual(p.steps, []);
  assert.equal(canUndo(p), false);
});

test("a path opened from saved steps selects the last chord", () => {
  const p = fourChords();
  assert.equal(p.sel, 3);
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
  assert.equal(canUndo(p), false);
});

test("walking forward appends each chord and selects it", () => {
  const p = walk(C, Am, Dm, G7);
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
  assert.equal(p.sel, 3);
});

test("clicking an earlier chord selects it and keeps every later chord", () => {
  const p = select(fourChords(), 1);
  assert.equal(p.sel, 1);
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
});

test("selecting is not an undoable edit", () => {
  const p = select(fourChords(), 0);
  assert.equal(canUndo(p), false);
});

test("selecting out of range leaves the path as it was", () => {
  const p = fourChords();
  assert.equal(select(p, -1), p);
  assert.equal(select(p, 4), p);
});

test("inserting after a selected chord puts the new chord right after it and selects it", () => {
  const p = insert(select(fourChords(), 1), step(F));
  assert.deepEqual(ids(p), names(C, Am, F, Dm, G7));
  assert.equal(p.sel, 2);
});

test("inserting after the first chord keeps the rest of the path", () => {
  const p = insert(select(fourChords(), 0), step(E7));
  assert.deepEqual(ids(p), names(C, E7, Am, Dm, G7));
  assert.equal(p.sel, 1);
});

test("changing the shape changes only the selected chord", () => {
  const before = select(fourChords(), 1);
  const frets = capoShapes(Am, 0)[1].frets;
  const after = reshape(before, "guitar", frets, 0);
  assert.deepEqual(after.steps[1].forms.guitar, frets);
  assert.equal(after.steps[1].capo, 0);
  for (const i of [0, 2, 3]) assert.equal(after.steps[i], before.steps[i]);
  assert.deepEqual(ids(after), names(C, Am, Dm, G7));
  assert.equal(after.sel, 1);
});

test("changing the piano voicing changes only the selected chord", () => {
  const before = select(fourChords(), 2);
  const midis = pianoForms(Dm, Am)[1].midis;
  const after = reshape(before, "piano", midis, 0);
  assert.deepEqual(after.steps[2].forms.piano, midis);
  for (const i of [0, 1, 3]) assert.equal(after.steps[i], before.steps[i]);
});

test("changing the shape is not an undoable edit", () => {
  const p = reshape(select(fourChords(), 1), "guitar", capoShapes(Am, 0)[1].frets, 0);
  assert.equal(canUndo(p), false);
});

test("a shape that does not fit the chord is ignored", () => {
  const before = select(fourChords(), 0);
  const after = reshape(before, "guitar", capoShapes(G7, 0)[0].frets, 0);
  assert.deepEqual(after.steps, before.steps);
});

test("changing the shape of an empty path does nothing", () => {
  const p = emptyPath();
  assert.equal(reshape(p, "guitar", capoShapes(C, 0)[0].frets, 0), p);
});

test("swapping replaces only the selected chord and keeps it selected", () => {
  const p = swap(select(fourChords(), 2), step(F));
  assert.deepEqual(ids(p), names(C, Am, F, G7));
  assert.equal(p.sel, 2);
});

test("swapping into an empty path inserts the chord", () => {
  const p = swap(emptyPath(), step(C));
  assert.deepEqual(ids(p), names(C));
  assert.equal(p.sel, 0);
});

test("removing deletes only the selected chord and selects the one before it", () => {
  const p = remove(select(fourChords(), 2));
  assert.deepEqual(ids(p), names(C, Am, G7));
  assert.equal(p.sel, 1);
});

test("removing the first chord selects the new first chord", () => {
  const p = remove(select(fourChords(), 0));
  assert.deepEqual(ids(p), names(Am, Dm, G7));
  assert.equal(p.sel, 0);
});

test("removing the only chord empties the path", () => {
  const p = remove(walk(C));
  assert.deepEqual(p.steps, []);
  assert.equal(p.sel, -1);
});

test("removing from an empty path does nothing", () => {
  const p = emptyPath();
  assert.equal(remove(p), p);
});

test("undo reverts an insert and restores the selection", () => {
  const before = select(fourChords(), 1);
  const p = undo(insert(before, step(F)));
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
  assert.equal(p.sel, 1);
  assert.equal(canUndo(p), false);
});

test("undo reverts a swap", () => {
  const p = undo(swap(select(fourChords(), 2), step(F)));
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
  assert.equal(p.sel, 2);
});

test("undo reverts a remove", () => {
  const p = undo(remove(select(fourChords(), 1)));
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
  assert.equal(p.sel, 1);
});

test("undo steps back through several edits in reverse order", () => {
  let p = select(fourChords(), 0);
  p = insert(p, step(E7));
  p = swap(p, step(F));
  p = remove(select(p, 3));
  assert.deepEqual(ids(p), names(C, F, Am, G7));
  p = undo(p);
  assert.deepEqual(ids(p), names(C, F, Am, Dm, G7));
  p = undo(p);
  assert.deepEqual(ids(p), names(C, E7, Am, Dm, G7));
  p = undo(p);
  assert.deepEqual(ids(p), names(C, Am, Dm, G7));
  assert.equal(p.sel, 0);
  assert.equal(canUndo(p), false);
});

test("undo with nothing to undo leaves the path as it was", () => {
  const p = fourChords();
  assert.equal(undo(p), p);
});

test("saving after selecting an earlier chord keeps the whole path", () => {
  const p = select(fourChords(), 0);
  const saved = savePayload(p, "guitar", 0);
  assert.deepEqual(saved.chords, names(C, Am, Dm, G7));
  assert.equal(saved.forms.length, 4);
});

test("saving keeps edits made in the middle of the path", () => {
  let p = select(fourChords(), 1);
  p = insert(p, step(F));
  p = swap(select(p, 3), step(E7));
  const saved = savePayload(p, "guitar", 0);
  assert.deepEqual(saved.chords, names(C, Am, F, E7, G7));
});

test("saving keeps the shape chosen for a chord in the middle", () => {
  const frets = capoShapes(Am, 0)[1].frets;
  const p = reshape(select(fourChords(), 1), "guitar", frets, 0);
  const saved = savePayload(p, "guitar", 0);
  assert.deepEqual(saved.forms[1]?.guitar, frets);
  assert.deepEqual(saved.forms, formsToSave(p.steps, "guitar", 0));
});
