import { mod, noteName, type Prefs } from "./names.ts";

export type QId =
  | "maj" | "min" | "dom7" | "maj7" | "min7" | "m7b5" | "dim" | "dim7" | "aug"
  | "sus2" | "sus4" | "6" | "m6" | "mMaj7" | "add9" | "9" | "m9" | "maj9";
export type Fam = "maj" | "min" | "dom" | "dim" | "aug" | "sus";
export type Chord = { root: number; q: QId; bass?: number };

type QDef = { iv: number[]; sym: string; seventh: boolean; fam: Fam; alias: string[] };

export const Q: Record<QId, QDef> = {
  maj: { iv: [0, 4, 7], sym: "", seventh: false, fam: "maj", alias: ["", "M", "maj", "major", "maior"] },
  min: { iv: [0, 3, 7], sym: "m", seventh: false, fam: "min", alias: ["m", "min", "-", "minor", "menor"] },
  dom7: { iv: [0, 4, 7, 10], sym: "7", seventh: true, fam: "dom", alias: ["7", "dom7"] },
  maj7: { iv: [0, 4, 7, 11], sym: "maj7", seventh: true, fam: "maj", alias: ["maj7", "M7", "7M", "Δ", "Δ7", "△", "△7", "ma7"] },
  min7: { iv: [0, 3, 7, 10], sym: "m7", seventh: true, fam: "min", alias: ["m7", "min7", "-7", "mi7"] },
  m7b5: { iv: [0, 3, 6, 10], sym: "m7♭5", seventh: true, fam: "dim", alias: ["m7b5", "ø", "ø7", "min7b5", "-7b5", "m7-5"] },
  dim: { iv: [0, 3, 6], sym: "dim", seventh: false, fam: "dim", alias: ["dim", "°", "o", "mb5"] },
  dim7: { iv: [0, 3, 6, 9], sym: "dim7", seventh: true, fam: "dim", alias: ["dim7", "°7", "o7"] },
  aug: { iv: [0, 4, 8], sym: "aug", seventh: false, fam: "aug", alias: ["aug", "+", "#5", "aug5"] },
  sus2: { iv: [0, 2, 7], sym: "sus2", seventh: false, fam: "sus", alias: ["sus2"] },
  sus4: { iv: [0, 5, 7], sym: "sus4", seventh: false, fam: "sus", alias: ["sus4", "sus"] },
  "6": { iv: [0, 4, 7, 9], sym: "6", seventh: false, fam: "maj", alias: ["6", "M6", "maj6"] },
  m6: { iv: [0, 3, 7, 9], sym: "m6", seventh: false, fam: "min", alias: ["m6", "min6", "-6"] },
  mMaj7: { iv: [0, 3, 7, 11], sym: "m(maj7)", seventh: true, fam: "min", alias: ["mmaj7", "mM7", "minmaj7", "-Δ", "mΔ", "m△", "-maj7"] },
  add9: { iv: [0, 4, 7, 14], sym: "add9", seventh: false, fam: "maj", alias: ["add9", "add2"] },
  "9": { iv: [0, 4, 7, 10, 14], sym: "9", seventh: true, fam: "dom", alias: ["9", "dom9"] },
  m9: { iv: [0, 3, 7, 10, 14], sym: "m9", seventh: true, fam: "min", alias: ["m9", "min9", "-9"] },
  maj9: { iv: [0, 4, 7, 11, 14], sym: "maj9", seventh: true, fam: "maj", alias: ["maj9", "M9", "Δ9"] },
};

export const QIDS = Object.keys(Q) as QId[];
export const isMinorFam = (q: QId) => Q[q].fam === "min" || Q[q].fam === "dim";

export const transpose = (c: Chord, n: number): Chord => ({ root: mod(c.root + n), q: c.q, bass: c.bass === undefined ? undefined : mod(c.bass + n) });

export const chordPcs = (c: Chord) => Q[c.q].iv.map((i) => mod(c.root + i));
export const chordEq = (a: Chord, b: Chord) => a.root === b.root && a.q === b.q && (a.bass ?? a.root) === (b.bass ?? b.root);
export const chordId = (c: Chord) => `${c.root}:${c.q}${c.bass !== undefined && c.bass !== c.root ? `/${c.bass}` : ""}`;

export function chordFromId(id: string): Chord | null {
  const m = /^(\d+):([^/]+)(?:\/(\d+))?$/.exec(id);
  if (!m || !(m[2] in Q)) return null;
  return { root: mod(+m[1]), q: m[2] as QId, bass: m[3] ? mod(+m[3]) : undefined };
}

/** Pedaços para renderização tipográfica (raiz, acidente, qualidade, baixo). */
export function chordParts(c: Chord, p: Prefs) {
  const r = noteName(c.root, { ...p, solfege: false });
  const bass = c.bass !== undefined && c.bass !== c.root ? noteName(c.bass, { ...p, solfege: false }) : "";
  return { letter: r[0], acc: r.slice(1), sym: Q[c.q].sym, bass };
}

/** Cifra em texto simples. Cifras ficam sempre em letras; solfejo vale só para tons e notas. */
export function chordText(c: Chord, p: Prefs) {
  const x = chordParts(c, p);
  return `${x.letter}${x.acc}${x.sym}${x.bass ? "/" + x.bass : ""}`;
}

/** Trítono do acorde (notas que pedem resolução), se houver. */
export function tritone(c: Chord): [number, number] | null {
  const f = Q[c.q].fam;
  if (c.q === "dom7" || c.q === "9") return [mod(c.root + 4), mod(c.root + 10)];
  if (f === "dim") return [c.root, mod(c.root + 6)];
  return null;
}

// ---------- parser de cifra ----------

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SOLFEGE: [string, number][] = [["sol", 7], ["do", 0], ["dó", 0], ["re", 2], ["ré", 2], ["mi", 4], ["fa", 5], ["fá", 5], ["la", 9], ["lá", 9], ["si", 11]];

const ALIAS = new Map<string, QId>();
const ALIAS_LOWER = new Map<string, QId>();
for (const id of QIDS) {
  for (const a of Q[id].alias) {
    ALIAS.set(a, id);
    if (/^[a-z]{3,}/.test(a)) ALIAS_LOWER.set(a, id);
  }
}

function readNotes(s: string): { pc: number; len: number }[] {
  const low = s.toLowerCase();
  const out: { pc: number; len: number }[] = [];
  const withAcc = (pc: number, len: number) => {
    const a = s[len];
    if (a === "#" || a === "♯") return { pc: mod(pc + 1), len: len + 1 };
    if (a === "b" || a === "♭") return { pc: mod(pc - 1), len: len + 1 };
    return { pc: mod(pc), len };
  };
  for (const [n, v] of SOLFEGE) if (low.startsWith(n)) out.push(withAcc(v, n.length));
  const L = s[0]?.toUpperCase();
  if (L && L in LETTER) out.push(withAcc(LETTER[L], 1));
  return out;
}

function readQuality(raw: string): QId | null {
  const s = raw.replace(/[()\s]/g, "").replace(/♭/g, "b").replace(/♯/g, "#").replace(/−/g, "-");
  return ALIAS.get(s) ?? ALIAS_LOWER.get(s.toLowerCase()) ?? null;
}

export type ParseResult = { ok: true; chord: Chord } | { ok: false; error: string };

/** Aceita Cm, F#7, Bbmaj7, Dm7b5, C/E, Dó menor, Sol7... */
export function parseChord(input: string): ParseResult {
  const text = input.trim();
  if (!text) return { ok: false, error: "Digite um acorde, por exemplo Cm, F♯7 ou Dm7." };
  let body = text;
  let bass: number | undefined;
  const slash = text.lastIndexOf("/");
  if (slash > 0) {
    const b = readNotes(text.slice(slash + 1).trim()).find((n) => n.len === text.slice(slash + 1).trim().length);
    if (b) {
      bass = b.pc;
      body = text.slice(0, slash);
    }
  }
  for (const r of readNotes(body)) {
    const q = readQuality(body.slice(r.len));
    if (q) return { ok: true, chord: { root: r.pc, q, bass: bass !== undefined && bass !== r.pc ? bass : undefined } };
  }
  return { ok: false, error: `Não reconheci “${text}”. Tente algo como Cm, F♯7, B♭maj7 ou Dm7♭5.` };
}

// ---------- identificar acorde a partir de notas ----------

const sig = (a: number[]) => [...new Set(a.map((n) => mod(n)))].sort((x, y) => x - y).join(",");
const SIGS = QIDS.map((q) => [q, sig(Q[q].iv)] as const);

/** Notas (pitch classes, na ordem em que foram marcadas) -> acordes possíveis, melhor primeiro. */
export function detect(notes: number[]): Chord[] {
  const set = [...new Set(notes.map((n) => mod(n)))];
  if (set.length < 3) return [];
  const bass = set[0];
  const out: { c: Chord; score: number }[] = [];
  for (const root of set) {
    const rel = sig(set.map((n) => n - root));
    SIGS.forEach(([q, s], i) => {
      if (s === rel) out.push({ c: { root, q, bass: root === bass ? undefined : bass }, score: (root === bass ? 0 : 100) + i });
    });
  }
  return out.sort((a, b) => a.score - b.score).map((x) => x.c);
}
