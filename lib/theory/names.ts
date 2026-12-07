export type Prefs = {
  accidental: "sharp" | "flat";
  solfege: boolean;
  sevenths: "auto" | "triads" | "sevenths";
  instrument: "piano" | "guitar";
  startInstrument: "last" | "piano" | "guitar";
  theme: "system" | "light" | "dark";
  /** casa do capotraste no violão; 0 = sem */
  capo: number;
  volume: number;
};

// Default: sempre sustenido (decisão do produto). Bemol é uma configuração.
export const DEFAULT_PREFS: Prefs = { accidental: "sharp", solfege: false, sevenths: "auto", instrument: "piano", startInstrument: "last", theme: "system", capo: 0, volume: 100 };

export const mod = (n: number, m = 12) => ((n % m) + m) % m;

const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const SOLFEGE: Record<string, string> = { C: "Dó", D: "Ré", E: "Mi", F: "Fá", G: "Sol", A: "Lá", B: "Si" };

/** Nome de nota (ou raiz) respeitando as preferências. */
export function noteName(pc: number, p: Prefs): string {
  const n = (p.accidental === "flat" ? FLAT : SHARP)[mod(pc)];
  return p.solfege ? SOLFEGE[n[0]] + n.slice(1) : n;
}

export type Key = { tonic: number; mode: "major" | "minor" };

export const keyName = (k: Key, p: Prefs) => `${noteName(k.tonic, p)} ${k.mode === "major" ? "maior" : "menor"}`;
export const keyEq = (a: Key, b: Key) => a.tonic === b.tonic && a.mode === b.mode;
