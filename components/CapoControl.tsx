"use client";
import { useMemo } from "react";
import type { Chord } from "@/lib/theory/chord";
import { bestCapo, MAX_CAPO } from "@/lib/theory/fretboard";
import type { Prefs } from "@/lib/theory/names";
import { ChordName } from "./ChordName";

const step = (d: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
);

/** Casa do capotraste e, quando uma outra casa evita pestanas no caminho, a sugestão para usá-la. */
export function CapoControl({ chords, prefs, onCapo }: { chords: Chord[]; prefs: Prefs; onCapo: (n: number) => void }) {
  const capo = prefs.capo;
  const best = useMemo(() => bestCapo(chords, capo), [chords, capo]);
  return (
    <div className="capo">
      <div className="capo-set" role="group" aria-label="Capotraste">
        <span className="capo-label">Capo</span>
        <button type="button" className="icon-btn" aria-label="Capo uma casa abaixo" disabled={capo <= 0} onClick={() => onCapo(capo - 1)}>{step("M3.5 8h9")}</button>
        <output aria-live="polite">{capo ? `Casa ${capo}` : "Sem capo"}</output>
        <button type="button" className="icon-btn" aria-label="Capo uma casa acima" disabled={capo >= MAX_CAPO} onClick={() => onCapo(capo + 1)}>{step("M3.5 8h9M8 3.5v9")}</button>
      </div>
      {best && (
        <p className="capo-tip">
          <span>
            Mais fácil {best.capo ? `com capo na casa ${best.capo}` : "sem capo"}, nas formas{" "}
            {best.forms.slice(-6).map((c, i) => <span key={i}><ChordName chord={c} prefs={prefs} /> </span>)}
          </span>
          <button type="button" className="btn btn-quiet" onClick={() => onCapo(best.capo)}>Usar</button>
        </p>
      )}
    </div>
  );
}
