import assert from "node:assert/strict";
import { test } from "node:test";
import { chordPcs, parseChord, QIDS } from "./chord.ts";
import { CONCEPTS } from "./concepts.ts";
import { TUNING } from "./fretboard.ts";
import { LESSONS } from "./lessons.ts";

test("lições: cifras válidas, desenhos batem com o nome e os 18 tipos aparecem", () => {
  const seen = new Set<string>();
  for (const l of LESSONS)
    for (const e of l.examples)
      for (const s of e.steps) {
        // rótulo "C–E": um intervalo de duas notas; o desenho tem de soar exatamente elas
        if (typeof s !== "string" && s.label.includes("–")) {
          const want = s.label.split("–").map((n) => (parseChord(n.replace("♭", "b")) as { chord: { root: number } }).chord.root);
          assert.deepEqual([...s.frets].flatMap((f, i) => (f === "x" ? [] : [(TUNING[i] + +f) % 12])), want, `${l.id} ${s.label}`);
          continue;
        }
        const label = typeof s === "string" ? s : s.label.replace("♯", "#");
        const r = parseChord(label);
        assert.ok(r.ok, `${l.id} ${label}`);
        if (typeof s === "string") seen.add(r.chord.q);
        else if (l.id !== "notas-e-semitom") {
          const pcs = [...s.frets].flatMap((f, i) => (f === "x" ? [] : [(TUNING[i] + +f) % 12]));
          assert.ok(pcs.every((p) => chordPcs(r.chord).includes(p)), `${label} ${s.frets}`);
          assert.equal(pcs[0], r.chord.bass ?? r.chord.root, `${label} ${s.frets} baixo`);
        }
      }
  assert.deepEqual(QIDS.filter((q) => !seen.has(q)), []);
});

test("conceitos: toda cifra de exemplo é válida", () => {
  for (const [id, c] of Object.entries(CONCEPTS))
    for (const s of c.example.chords) assert.ok(parseChord(s).ok, `${id} ${s}`);
});
