import assert from "node:assert/strict";
import { test } from "node:test";
import { QIDS, type Chord } from "./chord.ts";
import { fits, formAt, formsToSave, playedForm, withForm, type Step } from "./forms.ts";
import { MAX_CAPO } from "./fretboard.ts";

const C: Chord = { root: 0, q: "maj" };
const G7: Chord = { root: 7, q: "dom7" };

test("every form the app offers is accepted when saved", () => {
  for (const q of QIDS) {
    for (let root = 0; root < 12; root++) {
      for (const bass of [undefined, (root + 7) % 12]) {
        const chord = { root, q, bass };
        for (let capo = 0; capo <= MAX_CAPO; capo++) {
          for (let i = 0; i < 7; i++) {
            const frets = formAt(chord, undefined, "guitar", capo, i);
            if (frets) assert.ok(fits(chord, "guitar", frets, capo), `guitar ${root}:${q}/${bass} capo ${capo} ${frets}`);
          }
        }
        for (let i = 0; i < 14; i++) {
          const midis = formAt(chord, G7, "piano", 0, i);
          if (midis) assert.ok(fits(chord, "piano", midis, 0), `piano ${root}:${q}/${bass} ${midis}`);
        }
      }
    }
  }
});

test("the chosen form is the one played and saved", () => {
  const second = formAt(C, undefined, "guitar", 0, 1)!;
  const steps: Step[] = [withForm({ chord: C, forms: {} }, "guitar", second, 0), { chord: G7, forms: {} }];
  assert.deepEqual(playedForm(steps, 0, "guitar", 0), second);
  assert.deepEqual(formsToSave(steps, "guitar", 0).map((f) => f?.guitar), [second, formAt(G7, C, "guitar", 0, 0)]);
});

test("a guitar form only applies with the capo it was chosen for", () => {
  const step = withForm({ chord: C, forms: {} }, "guitar", formAt(C, undefined, "guitar", 0, 1), 0);
  assert.deepEqual(playedForm([step], 0, "guitar", 2), formAt(C, undefined, "guitar", 2, 0));
});

test("piano choices survive saving from the guitar view", () => {
  const inversion = formAt(C, undefined, "piano", 0, 2)!;
  const step = withForm({ chord: C, forms: {} }, "piano", inversion, 0);
  assert.deepEqual(formsToSave([step], "guitar", 0)[0]?.piano, inversion);
});
