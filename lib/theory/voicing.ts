import { catalog } from "./catalog.ts";
import { Q, chordId, chordPcs, type Chord } from "./chord.ts";
import { mod } from "./names.ts";

export type Voicing = { bass: number; notes: number[] };

/** Faixa do teclado do app: duas oitavas, C3 a B4 (MIDI 48 a 71). */
export const KEY_LO = 48;
export const KEY_HI = 71;

/** Baixo entre C3 e B3 e as outras vozes acima dele, até B4, perto das notas do acorde anterior. */
export function voice(c: Chord, prev?: Voicing): Voicing {
  const bass = KEY_LO + mod(c.bass ?? c.root);
  const center = prev ? prev.notes.reduce((s, n) => s + n, 0) / prev.notes.length : 62;
  const notes = [...new Set(chordPcs(c))].map((pc) => {
    let m = KEY_LO + mod(pc);
    while (Math.abs(m + 12 - center) < Math.abs(m - center)) m += 12;
    while (m > KEY_HI) m -= 12;
    while (m <= bass) m += 12; // o baixo é sempre a nota mais grave (m <= B3 + 12 = B4, cabe)
    return m;
  });
  return { bass, notes: [...new Set(notes)].sort((a, b) => a - b) };
}

export type PianoForm = { name: string; midis: number[] };

/** Empilha as classes de baixo para cima a partir da oitava de C3; null se passar de B4. */
function stack(pcs: number[]) {
  const out = [KEY_LO + mod(pcs[0])];
  for (const p of pcs.slice(1)) out.push(out.at(-1)! + (mod(p - out.at(-1)!) || 12));
  return out.at(-1)! <= KEY_HI ? out : null;
}

/** Aberturas de jazz: drop 2 e shell (sétimas e sextas) e rootless A/B (nonas com sétima). O que não cabe fica de fora. */
function jazzForms(c: Chord): PianoForm[] {
  const p = chordPcs(c); // raiz, terça, quinta, sétima ou sexta, nona
  const out: [string, number[] | null][] = [];
  if (p.length === 4 && c.q !== "add9") {
    const [r, t, f, s] = p;
    out.push(
      ["Drop 2", stack([r, f, s, t])],
      ["Drop 2, quinta no baixo", stack([f, r, t, s])],
      ["Drop 2, sétima no baixo", stack([s, t, f, r])],
      ["Drop 2, terça no baixo", stack([t, s, r, f])],
      ["Terça no alto", stack([r, s, t])],
    );
  }
  if (p.length === 5) out.push(["Sem fundamental A", stack([p[1], p[2], p[3], p[4]])], ["Sem fundamental B", stack([p[3], p[4], p[1], p[2]])]);
  return out.flatMap(([name, midis]) => (midis ? [{ name, midis }] : []));
}

/**
 * Maneiras de tocar o acorde dentro de C3 a B4. A primeira é a que o app toca (conduzida a partir do acorde
 * anterior, quando há); depois vêm a posição fundamental, as inversões, a aberta, só terça e sétima e as aberturas de jazz.
 * `midis` vai do baixo (mais grave) para o agudo.
 */
export function pianoForms(c: Chord, prevChord?: Chord): PianoForm[] {
  const v = voice(c, prevChord ? voice(prevChord) : undefined);
  const out: PianoForm[] = [{ name: prevChord ? "Conduzida" : "Sugerida", midis: [v.bass, ...v.notes] }];
  out.push(...(catalog.piano[chordId(c)] ?? []));
  const pcs = [...new Set(chordPcs(c))]; // em ordem de empilhamento: raiz, terça, quinta, sétima...
  const slash = c.bass !== undefined && c.bass !== c.root;
  const closed = (low: number) => {
    const base = KEY_LO + mod(low);
    return [base, ...pcs.filter((p) => p !== low).map((p) => base + mod(p - low)).sort((a, b) => a - b)];
  };
  const lows = slash ? [mod(c.bass!)] : pcs;
  lows.forEach((low, k) => out.push({ name: slash ? "Fechada" : k === 0 ? "Fundamental" : `${k}ª inversão`, midis: closed(low) }));
  const root = closed(lows[0]);
  if (root.length >= 3 && root[1] + 12 <= KEY_HI) out.push({ name: "Aberta", midis: [root[0], ...root.slice(2), root[1] + 12] });
  if (!slash && Q[c.q].seventh && pcs.length >= 4) {
    const base = KEY_LO + mod(pcs[0]);
    out.push({ name: "Terça e sétima", midis: [base, base + mod(pcs[1] - pcs[0]), base + mod(pcs[3] - pcs[0])].sort((a, b) => a - b) });
  }
  if (!slash) out.push(...jazzForms(c));
  const seen = new Set<string>();
  return out.filter((f) => !seen.has(f.midis.join()) && seen.add(f.midis.join())).slice(0, 14);
}
