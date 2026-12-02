import assert from "node:assert/strict";
import { test } from "node:test";
import { chordText, detect, parseChord, type Chord } from "./chord.ts";
import { analyze, inferKeys } from "./key.ts";
import { movesFrom } from "./moves.ts";
import { DEFAULT_PREFS as P, keyName } from "./names.ts";

const c = (s: string): Chord => {
  const r = parseChord(s);
  assert.ok(r.ok, s);
  return (r as { chord: Chord }).chord;
};

test("parser", () => {
  assert.equal(chordText(c("Cm"), P), "Cm");
  assert.equal(chordText(c("Dm7"), P), "Dm7");
  assert.equal(chordText(c("Bbmaj7"), P), "A♯maj7");
  assert.equal(chordText(c("F#m7b5"), P), "F♯m7♭5");
  assert.equal(chordText(c("C7M"), P), "Cmaj7");
  assert.equal(chordText(c("Sol7"), P), "G7");
  assert.equal(chordText(c("Fadd9"), P), "Fadd9");
  assert.equal(chordText(c("C/E"), P), "C/E");
  assert.equal(chordText(c("Db"), { ...P, accidental: "flat" }), "D♭");
  assert.ok(!parseChord("Xyz").ok);
});

test("detect por notas", () => {
  assert.equal(chordText(detect([0, 4, 7])[0], P), "C");
  assert.equal(chordText(detect([4, 7, 0])[0], P), "C/E");
  assert.equal(chordText(detect([9, 0, 4, 7])[0], P), "Am7");
});

test("inferência de tom", () => {
  assert.equal(keyName(inferKeys([c("C")])[0].key, P), "C maior");
  assert.equal(keyName(inferKeys([c("Am")])[0].key, P), "A menor");
  assert.equal(keyName(inferKeys([c("C"), c("Am"), c("D7"), c("G")])[0].key, P), "G maior");
});

test("análise", () => {
  const C = { tonic: 0, mode: "major" as const };
  assert.equal(analyze(c("G7"), C).roman, "V7");
  assert.equal(analyze(c("A7"), C).roman, "V7/ii");
  assert.equal(analyze(c("Fm"), C).kind, "borrowed");
  assert.equal(analyze(c("D♭7"), C).kind, "tritone");
});

test("movimentos de G7 em C", () => {
  const C = { tonic: 0, mode: "major" as const };
  const m = movesFrom(c("G7"), C, P);
  const by = (s: string) => m.find((x) => chordText(x.chord, P) === s)!;
  assert.equal(by("Cmaj7").group, "resolve");
  assert.equal(by("Am7").group, "surpreende");
  assert.ok(m.some((x) => x.group === "modula" && x.pivot !== undefined));
  assert.equal(new Set(m.map((x) => x.id)).size, m.length);
});
