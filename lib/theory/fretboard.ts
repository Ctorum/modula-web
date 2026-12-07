import { catalog } from "./catalog.ts";
import { chordId, chordPcs, transpose, type Chord } from "./chord.ts";
import DB from "./guitar-shapes.json" with { type: "json" };
import { mod } from "./names.ts";

/** Afinação padrão, da corda mais grave à mais aguda: E2 A2 D3 G3 B3 E4 (MIDI). */
export const TUNING = [40, 45, 50, 55, 59, 64];
export const STRING_NAMES = ["E", "A", "D", "G", "B", "E"];

/** frets por corda (grave para aguda): null = corda muda, 0 = solta. */
export type Shape = {
  frets: (number | null)[];
  /** primeira casa exibida no diagrama (1 = mostra a pestana do nut) */
  base: number;
  barre: { fret: number; from: number; to: number } | null;
};

export const shapeMidi = (s: Shape, capo = 0) => s.frets.flatMap((f, i) => (f == null ? [] : [TUNING[i] + capo + f]));

const fretted = (s: Shape) => s.frets.filter((f): f is number => !!f);
const avg = (s: Shape) => {
  const f = fretted(s);
  return f.length ? f.reduce((a, b) => a + b, 0) / f.length : 0;
};

/**
 * Pestana: 2+ cordas na casa mais baixa e nada solto ou mais grave no meio delas, e só quando é
 * mesmo um dedo deitado: as cordas são vizinhas, ou faltariam dedos (mais de 4 notas pressionadas).
 * Com 3 dedos em casas diferentes (D: xx0232) não há pestana, mesmo que duas notas caiam na mesma casa.
 */
export function barreOf(frets: (number | null)[]): Shape["barre"] {
  const idx = frets.flatMap((f, i) => (f == null ? [] : [i]));
  const fr = idx.filter((i) => frets[i]! > 0);
  if (!fr.length) return null;
  const m = Math.min(...fr.map((i) => frets[i]!));
  const at = fr.filter((i) => frets[i] === m);
  const from = at[0];
  const to = at.at(-1)!;
  const clear = idx.every((i) => i < from || i > to || frets[i]! >= m);
  return at.length >= 2 && clear && (to - from + 1 === at.length || fr.length > 4) ? { fret: m, from, to } : null;
}

export function shapeFrom(frets: (number | null)[]): Shape {
  const f = frets.filter((x): x is number => !!x);
  return { frets, base: Math.max(0, ...f) <= 4 ? 1 : Math.min(...f), barre: barreOf(frets) };
}

export const emptyFrets = (): (number | null)[] => [null, null, null, null, null, null];

function search(need: Set<number>, bass: number, minPlayed: number) {
  const found = new Map<string, { s: Shape; score: number }>();
  for (let lo = 1; lo <= 9; lo++) {
    // janela de 4 casas (lo..lo+3) mais a corda solta
    const opts = TUNING.map((t) => [null, ...[0, lo, lo + 1, lo + 2, lo + 3].filter((f) => need.has(mod(t + f)))] as (number | null)[]);
    const cur: (number | null)[] = [];
    const check = () => {
      const idx = cur.flatMap((f, i) => (f == null ? [] : [i]));
      if (idx.length < minPlayed || idx.at(-1)! - idx[0] + 1 !== idx.length) return;
      if (mod(Math.min(...idx.map((i) => TUNING[i] + cur[i]!))) !== bass) return;
      const pcs = new Set(idx.map((i) => mod(TUNING[i] + cur[i]!)));
      for (const p of need) if (!pcs.has(p)) return;
      const fr = idx.filter((i) => cur[i]! > 0);
      const m = fr.length ? Math.min(...fr.map((i) => cur[i]!)) : 0;
      const barre = barreOf(cur);
      const fingers = barre ? fr.filter((i) => cur[i]! > m).length + 1 : fr.length;
      if (fingers > 4) return;
      const top = fr.length ? Math.max(...fr.map((i) => cur[i]!)) : 0;
      const s: Shape = { frets: [...cur], base: top <= 4 ? 1 : m, barre };
      const opens = idx.filter((i) => cur[i] === 0).length;
      const score = fingers * 2 + m * 0.5 + (6 - idx.length) * 0.7 - opens * 0.4;
      const k = s.frets.join(",");
      if (!found.has(k)) found.set(k, { s, score });
    };
    const go = (i: number) => {
      if (i === 6) return check();
      for (const f of opts[i]) {
        cur[i] = f;
        go(i + 1);
      }
    };
    go(0);
  }
  return [...found.values()];
}

/** Formas curadas (chords-db, MIT), validadas na geração; a busca só completa a lista. */
const curated = (c: Chord) =>
  ((catalog.guitar ?? (DB as Record<string, (number | null)[][]>))[chordId(c)] ?? []).map((frets, score) => ({ s: shapeFrom(frets), score }));

/** Digitações no braço, as mais fáceis primeiro. `near` favorece formas próximas dessa (para ver o que muda). */
export function shapes(c: Chord, near?: Shape, max = 6): Shape[] {
  const bass = mod(c.bass ?? c.root);
  const need = new Set([...chordPcs(c), bass]);
  let found = search(need, bass, 4);
  if (!found.length && need.size > 3) {
    // sem forma completa: tira a quinta (alterada ou justa), que é a nota mais dispensável
    const lean = new Set([...need].filter((p) => p === bass || ![6, 7, 8].includes(mod(p - c.root))));
    found = search(lean, bass, 3);
  }
  const n = near ? avg(near) : 0;
  const db = curated(c);
  const have = new Set(db.map((x) => x.s.frets.join()));
  return [...db, ...found.filter((x) => !have.has(x.s.frets.join())).map((x) => ({ s: x.s, score: x.score + 100 }))]
    .map(({ s, score }) => ({ s, score: score + (near ? Math.abs(avg(s) - n) * 0.4 : 0) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, Math.max(max, db.length))
    .map((x) => x.s);
}

/** Notas (pitch classes, da corda grave à aguda) de uma seleção feita no braço. */
export const frettedPcs = (frets: (number | null)[], capo = 0) => frets.flatMap((f, i) => (f == null ? [] : [mod(TUNING[i] + capo + f)]));

// ---------- capotraste ----------
// Com capo na casa n, as casas contam a partir dele: a forma de um acorde é a do acorde n semitons abaixo.

export const MAX_CAPO = 7;
export const capoShapes = (c: Chord, capo: number, near?: Shape) => shapes(transpose(c, -capo), near);

/**
 * Dificuldade da forma que o app mostra e toca: pestana pesa mais, depois dedos e posição; corda solta ajuda.
 * Só conta como pestana a de forma sem cordas soltas: em A ou Em abertos, as notas lado a lado saem com dedos comuns.
 */
function effort(s: Shape | undefined) {
  if (!s) return { barres: 1, cost: 20 };
  const f = fretted(s);
  const opens = s.frets.filter((x) => x === 0).length;
  const barre = !opens && s.barre;
  const fingers = barre ? f.filter((x) => x > barre.fret).length + 1 : f.length;
  return { barres: barre ? 1 : 0, cost: (barre ? 4 : 0) + fingers + (Math.max(0, ...f) > 4 ? 2 : 0) - opens * 0.5 };
}

/** Casa que deixa o caminho mais fácil que a atual, ou null. Só vale a troca se evitar ao menos uma pestana. */
export function bestCapo(chords: Chord[], current: number): { capo: number; forms: Chord[] } | null {
  const unique = [...new Map(chords.map((c) => [chordId(c), c])).values()];
  if (!unique.length) return null;
  const rate = (capo: number) =>
    unique.reduce((t, c) => {
      const e = effort(capoShapes(c, capo)[0]);
      return { capo, barres: t.barres + e.barres, cost: t.cost + e.cost };
    }, { capo, barres: 0, cost: 0 });
  const now = rate(current);
  if (!now.barres) return null;
  const best = Array.from({ length: MAX_CAPO + 1 }, (_, n) => rate(n)).sort((a, b) => a.barres - b.barres || a.cost - b.cost || a.capo - b.capo)[0];
  return best.barres < now.barres && best.cost < now.cost ? { capo: best.capo, forms: unique.map((c) => transpose(c, -best.capo)) } : null;
}
