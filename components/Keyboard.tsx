"use client";
import { useEffect, useRef, useState } from "react";
import { KEY_HI, KEY_LO } from "@/lib/theory/voicing";
import { mod, noteName, type Prefs } from "@/lib/theory/names";

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const ALL = Array.from({ length: KEY_HI - KEY_LO + 1 }, (_, k) => KEY_LO + k);
const WHITES = ALL.filter((m) => WHITE.includes(mod(m)));
const BLACKS = ALL.filter((m) => !WHITE.includes(mod(m)));

/**
 * O teclado, no mesmo idioma do braço: bolinhas com o nome da nota, rótulo em cada tecla,
 * cores do tema. Sem `onKey` é só leitura (usado, menor, nos destinos).
 */
export function Keyboard({ midis, entering, leaving, onKey, prefs, compact }: {
  midis: number[];
  entering: number[];
  leaving: number[];
  onKey?: (m: number) => void;
  prefs: Prefs;
  compact?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<number>();
  const tabStop = focused ?? ALL.find((m) => midis.includes(m)) ?? KEY_LO;
  useEffect(() => {
    const box = scroller.current;
    const lit = [...(box?.querySelectorAll<HTMLElement>(".is-on") ?? [])];
    if (!box || !lit.length) return;
    const left = Math.min(...lit.map((el) => el.offsetLeft));
    const right = Math.max(...lit.map((el) => el.offsetLeft + el.offsetWidth));
    box.scrollLeft = Math.min(left, (left + right - box.clientWidth) / 2);
  }, []);
  const move = (e: React.KeyboardEvent) => {
    const m = +((e.target as HTMLElement).dataset.m ?? 0);
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!m || !d) return;
    e.preventDefault();
    root.current?.querySelector<HTMLElement>(`[data-m="${Math.max(KEY_LO, Math.min(KEY_HI, m + d))}"]`)?.focus();
  };
  const key = (m: number, black: boolean) => {
    const on = midis.includes(m);
    const name = noteName(m, prefs);
    const oct = Math.floor(m / 12) - 1;
    const cls = `pk ${black ? "pk-b" : "pk-w"}${on ? " is-on" : ""}`;
    const style = black ? ({ "--i": WHITES.indexOf(m - 1) } as React.CSSProperties) : undefined;
    const inner = (
      <>
        {on && <span className={`fc-dot${entering.includes(m) ? " is-new" : ""}`}>{name}</span>}
        {leaving.includes(m) && <span className="pk-out" aria-hidden="true">×</span>}
        {!black && <span className="pk-l" aria-hidden="true">{mod(m) === 0 ? `${name}${oct}` : name}</span>}
      </>
    );
    return onKey ? (
      <button key={m} type="button" data-m={m} className={cls} style={style} aria-pressed={on} aria-label={`${name}${oct}`} tabIndex={m === tabStop ? 0 : -1} onFocus={() => setFocused(m)} onClick={() => onKey(m)}>{inner}</button>
    ) : (
      <div key={m} className={cls} style={style}>{inner}</div>
    );
  };
  const summary = midis.map((m) => noteName(m, prefs)).join(", ");
  const keys = (
    <div className={`keys${compact ? " is-compact" : ""}`} ref={root} role={onKey ? "group" : "img"} aria-label={onKey ? "Teclado, duas oitavas, de Dó 3 a Si 4" : `Piano: ${summary}`} onKeyDown={onKey ? move : undefined}>
      {WHITES.map((m) => key(m, false))}
      {BLACKS.map((m) => key(m, true))}
    </div>
  );
  return onKey && !compact ? <div className="keys-scroll" ref={scroller}>{keys}</div> : keys;
}
