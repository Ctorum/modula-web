import { FN_LABEL, type Analysis, type Fn } from "./key.ts";
import { keyName, type Key, type Prefs } from "./names.ts";

/** Frase que diz o que o acorde é no tom: grau, tipo e função. Serve ao herói da exploração e aos conceitos. */
export function describeChord(ana: Analysis, key: Key, prefs: Prefs): { fn: Fn; txt: string } {
  const K = keyName(key, prefs);
  const fn: Fn = ana.kind === "borrowed" ? "B" : ana.fn;
  const txt =
    ana.kind === "diatonic" ? `${ana.roman} em ${K} · ${FN_LABEL[ana.fn]}`
    : ana.kind === "secondary" ? `${ana.roman} · Dominante secundário em ${K}`
    : ana.kind === "tritone" ? `${ana.roman} · Substituta de trítono em ${K}`
    : ana.kind === "borrowed" ? `${ana.roman} · Empréstimo do modo paralelo de ${K}`
    : ana.kind === "passing" ? `${ana.roman} · Diminuto de passagem em ${K}`
    : `Fora de ${K}`;
  return { fn, txt };
}
