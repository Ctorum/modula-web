"use client";
import { useRef } from "react";
import { barreOf, STRING_NAMES, TUNING } from "@/lib/theory/fretboard";
import { noteName, type Prefs } from "@/lib/theory/names";

export const ROWS = 5;
type Frets = (number | null)[];

/**
 * O braço do violão, o mesmo desenho para ler e para editar.
 * Sem `onCell` é só leitura (usado, menor, nos destinos). `from` marca o que fica e o que muda.
 */
export function Fretboard({ frets, base, from, onCell, prefs, compact, capo = 0 }: {
  frets: Frets;
  base: number;
  from?: Frets;
  onCell?: (string: number, fret: number) => void;
  prefs: Prefs;
  compact?: boolean;
  /** com capo, `frets` e a numeração contam a partir dele */
  capo?: number;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const barre = barreOf(frets);
  const fromBarre = from && barreOf(from);
  const barreKept = !from || (fromBarre?.fret === barre?.fret && fromBarre?.from === barre?.from && fromBarre?.to === barre?.to);
  const move = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    const r = +(t.dataset.r ?? -1), s = +(t.dataset.s ?? -1);
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!d || r < 0) return;
    e.preventDefault();
    grid.current?.querySelector<HTMLElement>(`[data-r="${Math.max(0, Math.min(ROWS, r + d[0]))}"][data-s="${Math.max(0, Math.min(5, s + d[1]))}"]`)?.focus();
  };
  // posição explícita: a pestana ocupa células da grade e o auto-posicionamento deslocaria as demais
  const at = (i: number, r: number): React.CSSProperties => ({ gridColumn: i + 1, gridRow: r + 1 });
  const cell = (i: number, r: number, label: string, pressed: boolean, cls: string, children: React.ReactNode) =>
    onCell ? (
      <button key={`${r}-${i}`} type="button" style={at(i, r)} data-r={r} data-s={i} className={cls} aria-pressed={pressed} aria-label={label} onClick={() => onCell(i, r === 0 ? 0 : base + r - 1)}>
        {children}
      </button>
    ) : (
      <div key={`${r}-${i}`} style={at(i, r)} className={cls}>{children}</div>
    );
  const summary = frets.map((f, i) => (f == null ? `${STRING_NAMES[i]} muda` : f === 0 ? `${STRING_NAMES[i]} solta` : `${STRING_NAMES[i]} casa ${f}`)).join(", ");
  return (
    <div className={`fretin${compact ? " is-compact" : ""}${capo && base === 1 ? " has-capo" : ""}`}>
      <div className="fret-grid" ref={grid} role={onCell ? "group" : "img"} aria-label={`${onCell ? "Braço do violão, 6 cordas" : `Braço: ${summary}`}${capo ? `. Capo na casa ${capo}, casas contadas a partir dele` : ""}`} onKeyDown={onCell ? move : undefined}>
        {frets.map((f, i) =>
          cell(i, 0, `Corda ${6 - i} (${STRING_NAMES[i]}), solta`, f === 0, "fc fc-head", (
            <>
              <span className="fc-str">{STRING_NAMES[i]}</span>
              <span aria-hidden="true" className={f === 0 ? "fc-o" : "fc-x"}>{f === 0 ? "○" : f == null ? "×" : " "}</span>
            </>
          )),
        )}
        {Array.from({ length: ROWS }, (_, r) =>
          frets.map((f, i) => {
            const fret = base + r;
            const on = f === fret;
            const hidden = on && barre && fret === barre.fret && i >= barre.from && i <= barre.to;
            const isNew = from && from[i] !== f;
            return cell(i, r + 1, `Corda ${6 - i} (${STRING_NAMES[i]}), casa ${fret}, nota ${noteName(TUNING[i] + capo + fret, prefs)}`, on, "fc", on && !hidden ? <span className={`fc-dot${isNew ? " is-new" : ""}`}>{noteName(TUNING[i] + capo + fret, prefs)}</span> : null);
          }),
        )}
        {barre && barre.fret >= base && barre.fret < base + ROWS && (
          <span aria-hidden="true" className={`fc-barre${barreKept ? "" : " is-new"}`} style={{ gridColumn: `${barre.from + 1} / ${barre.to + 2}`, gridRow: barre.fret - base + 2 }} />
        )}
      </div>
      <div className="fret-side" aria-hidden="true">
        {Array.from({ length: ROWS }, (_, r) => <span key={r}>{base + r}</span>)}
      </div>
    </div>
  );
}
