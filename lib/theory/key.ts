import { Q, chordPcs, tritone, type Chord, type QId } from "./chord.ts";
import { mod, type Key } from "./names.ts";

export type Fn = "T" | "S" | "D" | "B" | "X" | "M";
export type Kind = "diatonic" | "secondary" | "tritone" | "borrowed" | "passing" | "outside";

export const FN_LABEL: Record<Fn, string> = {
  T: "Tônica",
  S: "Subdominante",
  D: "Dominante",
  B: "Empréstimo",
  X: "Fora do tom",
  M: "Modulação",
};

export const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
const TRIADS: Record<Key["mode"], QId[]> = {
  major: ["maj", "min", "min", "maj", "maj", "min", "dim"],
  minor: ["min", "dim", "maj", "min", "min", "maj", "maj"],
};
const SEVENTHS: Record<Key["mode"], QId[]> = {
  major: ["maj7", "min7", "min7", "maj7", "dom7", "min7", "m7b5"],
  minor: ["min7", "m7b5", "maj7", "min7", "min7", "maj7", "dom7"],
};
const FN: Record<Key["mode"], Fn[]> = {
  major: ["T", "S", "T", "S", "D", "T", "D"],
  minor: ["T", "S", "T", "S", "D", "S", "D"],
};

const NUM = ["I", "II", "III", "IV", "V", "VI", "VII"];
const ACC = {
  major: { 1: "♭II", 3: "♭III", 6: "♯IV", 8: "♭VI", 10: "♭VII" } as Record<number, string>,
  minor: { 1: "♭II", 4: "♯III", 6: "♯IV", 9: "♯VI", 11: "♯VII" } as Record<number, string>,
};
const SUF: Record<QId, string> = {
  maj: "", min: "", dom7: "7", maj7: "maj7", min7: "7", m7b5: "ø7", dim: "°", dim7: "°7", aug: "+",
  sus2: "sus2", sus4: "sus4", "6": "6", m6: "6", mMaj7: "maj7", add9: "add9", "9": "9", m9: "9", maj9: "maj9",
};

export const dimIdx = (k: Key) => (k.mode === "major" ? 6 : 1);

export function roman(key: Key, c: Chord): string {
  const rel = mod(c.root - key.tonic);
  const i = SCALE[key.mode].indexOf(rel);
  const f = Q[c.q].fam;
  let base: string;
  if (i >= 0) base = NUM[i];
  else if (key.mode === "minor" && rel === 11) base = f === "dim" ? "VII" : "♯VII";
  else base = ACC[key.mode][rel] ?? "?";
  if (f === "min" || f === "dim") base = base.replace(/[IV]+/, (m) => m.toLowerCase());
  return base + SUF[c.q];
}

export type Degree = { idx: number; chord: Chord; roman: string; fn: Fn };

/** Acordes diatônicos. Em tom menor inclui V e vii° harmônicos (extras). */
export function diatonicChords(key: Key, sev: boolean, extras = true): Degree[] {
  const qs = (sev ? SEVENTHS : TRIADS)[key.mode];
  const out: Degree[] = SCALE[key.mode].map((s, idx) => {
    const chord = { root: mod(key.tonic + s), q: qs[idx] };
    return { idx, chord, roman: roman(key, chord), fn: FN[key.mode][idx] };
  });
  if (key.mode === "minor" && extras) {
    const V = { root: mod(key.tonic + 7), q: sev ? "dom7" : "maj" } as Chord;
    const vii = { root: mod(key.tonic + 11), q: sev ? "dim7" : "dim" } as Chord;
    out.push({ idx: 4, chord: V, roman: roman(key, V), fn: "D" }, { idx: 6, chord: vii, roman: roman(key, vii), fn: "D" });
  }
  return out;
}

export type Analysis = {
  roman: string;
  fn: Fn;
  kind: Kind;
  idx?: number;
  /** raiz do acorde para onde este acorde "aponta" (dominante secundário, trítono, passagem) */
  targetPc?: number;
  targetRoman?: string;
};

type Borrow = { rel: number; fam: string; fn: Fn };
const BORROW: Record<Key["mode"], Borrow[]> = {
  major: [
    { rel: 5, fam: "min", fn: "S" }, { rel: 8, fam: "maj", fn: "S" }, { rel: 10, fam: "maj", fn: "D" },
    { rel: 3, fam: "maj", fn: "T" }, { rel: 2, fam: "dim", fn: "S" }, { rel: 0, fam: "min", fn: "T" },
    { rel: 1, fam: "maj", fn: "S" }, { rel: 7, fam: "min", fn: "D" },
  ],
  minor: [
    { rel: 5, fam: "maj", fn: "S" }, { rel: 0, fam: "maj", fn: "T" }, { rel: 2, fam: "min", fn: "S" }, { rel: 1, fam: "maj", fn: "S" },
  ],
};

export function analyze(c: Chord, key: Key): Analysis {
  const mode = key.mode;
  const sc = SCALE[mode];
  const rel = mod(c.root - key.tonic);
  const r = roman(key, c);
  const inScale = (p: number) => sc.includes(p) || (mode === "minor" && p === 11);
  if (chordPcs(c).every((p) => inScale(mod(p - key.tonic)))) {
    const idx = mode === "minor" && rel === 11 ? 6 : sc.indexOf(rel);
    return { roman: r, fn: FN[mode][idx], kind: "diatonic", idx };
  }
  const fam = Q[c.q].fam;
  const degs = diatonicChords(key, false, false);
  const target = (t: number) => {
    const i = sc.indexOf(t);
    return i >= 0 && i !== dimIdx(key) ? degs[i] : null;
  };
  if (fam === "dom" || c.q === "maj") {
    const t = target(mod(rel + 5));
    if (t) return { roman: `${fam === "dom" ? "V7" : "V"}/${t.roman}`, fn: "D", kind: "secondary", targetPc: t.chord.root, targetRoman: t.roman };
  }
  if (fam === "dom") {
    const t = target(mod(rel + 1));
    if (t) return { roman: `subV7/${t.roman}`, fn: "D", kind: "tritone", targetPc: t.chord.root, targetRoman: t.roman };
  }
  const b = BORROW[mode].find((x) => x.rel === rel && (x.fam === fam || (x.fam === "maj" && fam === "dom")));
  if (b) return { roman: r, fn: "B", kind: "borrowed" };
  if (c.q === "dim7" && inScale(mod(rel + 1))) {
    return { roman: r, fn: "X", kind: "passing", targetPc: mod(c.root + 1) };
  }
  return { roman: r, fn: "X", kind: "outside" };
}

/** Função "de fundo" de um empréstimo (iv age como subdominante etc.). */
export function borrowedFn(c: Chord, key: Key): Fn {
  const rel = mod(c.root - key.tonic);
  const fam = Q[c.q].fam;
  return BORROW[key.mode].find((x) => x.rel === rel && (x.fam === fam || (x.fam === "maj" && fam === "dom")))?.fn ?? "X";
}

// ---------- inferência de tonalidade ----------

export const ALL_KEYS: Key[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].flatMap((t) => [
  { tonic: t, mode: "major" as const },
  { tonic: t, mode: "minor" as const },
]);

const isTonic = (c: Chord, k: Key) => c.root === k.tonic && Q[c.q].fam === (k.mode === "major" ? "maj" : "min");

export function inferKeys(trail: Chord[]): { key: Key; score: number }[] {
  const n = trail.length;
  return ALL_KEYS.map((key) => {
    let score = 0;
    trail.forEach((c, i) => {
      const w = 1 + i / Math.max(n, 1);
      const a = analyze(c, key);
      score += w * (a.kind === "diatonic" ? 3 : a.kind === "outside" ? 0 : 1.2);
      if (c.q === "dom7" && c.root === mod(key.tonic + 7)) score += 1;
    });
    if (n && isTonic(trail[0], key)) score += 2;
    if (n > 1 && isTonic(trail[n - 1], key)) score += 2;
    return { key, score };
  }).sort((a, b) => b.score - a.score || (a.key.mode === "major" ? -1 : 1));
}

export { tritone };
