import assert from "node:assert/strict";
import { test } from "node:test";
import { chordPcs, parseChord, type Chord } from "./chord.ts";
import { barreOf, frettedPcs, shapeMidi, shapes } from "./fretboard.ts";

const c = (s: string): Chord => (parseChord(s) as { chord: Chord }).chord;
const fmt = (f: (number | null)[]) => f.map((x) => x ?? "x").join("");

test("formas conhecidas aparecem entre as primeiras", () => {
  const has = (name: string, shape: string) => assert.ok(shapes(c(name)).some((s) => fmt(s.frets) === shape), `${name} ${shape}`);
  has("C", "x32010");
  has("Am", "x02210");
  has("E", "022100");
  has("G7", "320001");
  has("F", "133211");
  assert.deepEqual(shapes(c("F")).find((s) => fmt(s.frets) === "133211")?.barre, { fret: 1, from: 0, to: 5 });
});

test("toda forma reproduz o acorde e tem o baixo certo", () => {
  for (const root of ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"])
    for (const q of ["", "m", "7", "maj7", "m7"]) {
      const ch = c(root + q);
      const list = shapes(ch);
      assert.ok(list.length > 0, root + q);
      for (const s of list) {
        const pcs = new Set(frettedPcs(s.frets));
        const want = chordPcs(ch);
        assert.ok([...pcs].every((p) => want.includes(p)), `${root}${q} ${fmt(s.frets)} nota estranha`);
        assert.ok(want.every((p) => pcs.has(p) || p === (ch.root + 7) % 12), `${root}${q} ${fmt(s.frets)} falta nota`);
        assert.equal(Math.min(...shapeMidi(s)) % 12, ch.root, `${root}${q} ${fmt(s.frets)} baixo`);
      }
    }
});

test("pestana só quando é um dedo deitado", () => {
  assert.equal(barreOf([null, null, null, 2, 3, 2]), null); // D/A, xxx232: três dedos
  assert.equal(barreOf([null, null, 0, 2, 3, 2]), null); // D aberto
  assert.equal(barreOf([3, 2, 0, 0, 0, 3]), null); // G aberto
  assert.deepEqual(barreOf([null, null, 3, 2, 1, 1]), { fret: 1, from: 4, to: 5 }); // F pequeno
  assert.deepEqual(barreOf([1, 3, 3, 2, 1, 1]), { fret: 1, from: 0, to: 5 }); // F completo
  assert.deepEqual(barreOf([null, 2, 4, 4, 3, 2]), { fret: 2, from: 1, to: 5 }); // Bm
});

test("voicing cabe em C3 a B4 com o baixo embaixo", async () => {
  const { voice, KEY_LO, KEY_HI } = await import("./voicing.ts");
  let prev;
  for (const root of ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"])
    for (const q of ["", "m", "7", "maj7", "m7b5", "dim7", "sus4", "/E", "7/B"]) {
      const v = voice(c(root + q), prev);
      prev = v;
      const all = [v.bass, ...v.notes];
      assert.ok(all.every((m) => m >= KEY_LO && m <= KEY_HI), `${root}${q} ${all}`);
      assert.equal(v.bass, Math.min(...all), `${root}${q} baixo`);
      assert.equal(new Set(all).size, all.length, `${root}${q} repetida`);
    }
});

test("formas do piano: dentro da faixa, completas e sem repetição", async () => {
  const { pianoForms, voice, KEY_LO, KEY_HI } = await import("./voicing.ts");
  const { chordPcs } = await import("./chord.ts");
  for (const root of ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"])
    for (const q of ["", "m", "7", "maj7", "m7", "dim7", "sus4", "9", "/E"]) {
      const ch = c(root + q);
      const forms = pianoForms(ch, c("Am7"));
      const v = voice(ch, voice(c("Am7")));
      assert.deepEqual(forms[0].midis, [v.bass, ...v.notes], `${root}${q} primeira = a que toca`);
      assert.equal(new Set(forms.map((f) => f.midis.join())).size, forms.length, `${root}${q} repetida`);
      for (const f of forms) {
        assert.ok(f.midis.every((m) => m >= KEY_LO && m <= KEY_HI), `${root}${q} ${f.name} ${f.midis}`);
        assert.equal(f.midis[0], Math.min(...f.midis), `${root}${q} ${f.name} baixo`);
        if (!/^(Terça|Sem fundamental)/.test(f.name)) {
          const pcs = new Set(f.midis.map((m) => m % 12));
          for (const p of chordPcs(ch)) assert.ok(pcs.has(p), `${root}${q} ${f.name} falta nota`);
        }
      }
    }
  assert.ok(pianoForms(c("G7")).some((f) => f.name === "Terça e sétima"));
  assert.deepEqual(pianoForms(c("Cmaj7")).find((f) => f.name === "Drop 2, quinta no baixo")?.midis, [55, 60, 64, 71]);
  assert.deepEqual(pianoForms(c("Dm9")).find((f) => f.name === "Sem fundamental A")?.midis, [53, 57, 60, 64]);
  assert.ok(pianoForms(c("C")).some((f) => f.name === "1ª inversão"));
});

test("capotraste: formas relativas soam o acorde real e a sugestão evita pestanas", async () => {
  const { bestCapo, capoShapes, MAX_CAPO } = await import("./fretboard.ts");
  const { chordPcs, chordText } = await import("./chord.ts");
  const { DEFAULT_PREFS } = await import("./names.ts");
  // capo na casa 2: a forma de C soa D
  assert.equal(fmt(capoShapes(c("D"), 2)[0].frets), fmt(shapes(c("C"))[0].frets));
  for (let n = 0; n <= MAX_CAPO; n++)
    for (const name of ["C", "F#m", "Bb7", "Dmaj7", "G/B"]) {
      const ch = c(name);
      const s = capoShapes(ch, n)[0];
      const allowed = new Set([...chordPcs(ch), ch.bass ?? ch.root]);
      assert.ok(shapeMidi(s, n).every((m) => allowed.has(m % 12)), `${name} capo ${n}`);
      assert.equal(Math.min(...shapeMidi(s, n)) % 12, ch.bass ?? ch.root, `${name} capo ${n} baixo`);
    }
  const tip = bestCapo(["Eb", "Bb", "Cm", "Ab"].map(c), 0)!;
  assert.deepEqual([tip.capo > 0, tip.forms.length], [true, 4]);
  console.log("sugestão", tip.capo, tip.forms.map((x) => chordText(x, DEFAULT_PREFS)).join(" "));
  assert.equal(bestCapo(["Eb", "Bb", "Cm", "Ab"].map(c), tip.capo), null, "já na melhor casa");
  assert.equal(bestCapo(["C", "G", "Am"].map(c), 0), null, "sem pestana, sem sugestão");
  assert.equal(bestCapo([], 0), null);
  assert.equal(bestCapo(["A", "Em", "D"].map(c), 0), null, "acordes abertos não pedem capo");
  const f = bestCapo(["C", "G", "Am", "F"].map(c), 0)!;
  assert.ok(f.forms.every((x) => { const sh = shapes(x)[0]; return !sh.barre || sh.frets.includes(0); }), "C G Am F sai sem pestana");
});
