"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChordName } from "@/components/ChordName";
import { playSequence } from "@/lib/audio";
import type { Saved } from "@/lib/storage";
import { chordFromId, chordText } from "@/lib/theory/chord";
import { playedForm, type Step } from "@/lib/theory/forms";
import { keyName, type Prefs } from "@/lib/theory/names";

const date = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

const autoName = (ids: string[], prefs: Prefs) => ids.flatMap((id) => chordFromId(id) ?? []).map((c) => chordText(c, prefs)).join(" · ");

export const isAutoName = (item: Saved, prefs: Prefs) =>
  !item.name || (["sharp", "flat"] as const).some((accidental) => item.name === autoName(item.chords, { ...prefs, accidental }));

export const nameFor = (item: Saved, name: string, chords: string[], prefs: Prefs) =>
  !name.trim() || (name === item.name && isAutoName(item, prefs)) ? autoName(chords, prefs) : name.trim();

type Props = { item: Saved; prefs: Prefs; author: string; visibility: string; note?: string; children: ReactNode };

export function Entry({ item, prefs, author, visibility, note, children }: Props) {
  const [lit, setLit] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setLit(null);
  };
  useLayoutEffect(() => stop, []);

  const steps: Step[] = [];
  const positions: number[] = [];
  item.chords.forEach((id, i) => {
    const chord = chordFromId(id);
    if (!chord) return;
    steps.push({ chord, forms: item.forms?.[i] ?? {}, capo: item.capo ?? 0 });
    positions.push(i);
  });

  const listen = () => {
    if (lit !== null || !steps.length) return;
    const capo = item.capo ?? 0;
    const shift = prefs.instrument === "guitar" ? capo - prefs.capo : 0;
    const seconds = playSequence(
      steps.map((s) => s.chord),
      steps.map((_, i) => playedForm(steps, i, prefs.instrument, capo)?.map((f) => (f == null ? null : f + shift))),
    );
    setLit(positions[0]);
    timers.current = [
      ...positions.slice(1).map((p, i) => window.setTimeout(() => setLit(p), (i + 1) * 1050)),
      window.setTimeout(stop, seconds * 1000),
    ];
  };

  const auto = isAutoName(item, prefs);

  return (
    <article className="prog" data-id={item.id} tabIndex={-1} aria-labelledby={`t-${item.id}`}>
      <h3 id={`t-${item.id}`} className={auto ? "sr" : "prog-name"}>{auto ? autoName(item.chords, prefs) || "Progressão" : item.name}</h3>
      <ol className="prog-bars" aria-label="Acordes">
        {item.chords.map((id, i) => {
          const chord = chordFromId(id);
          return <li key={i} className={lit === i ? "is-lit" : undefined}>{chord ? <ChordName chord={chord} prefs={prefs} /> : "?"}</li>;
        })}
      </ol>
      <ul className="prog-meta">
        <li>{author}</li>
        <li className="prog-vis">{visibility}</li>
        <li>{item.key ? keyName(item.key, prefs) : "Tom automático"}</li>
        <li>{item.capo ? `Capo na casa ${item.capo}` : "Sem capo"}</li>
        {Number.isFinite(item.at) && <li><time dateTime={new Date(item.at).toISOString()}>{date.format(item.at)}</time></li>}
      </ul>
      {note && <p className="prog-note">{note}</p>}
      <div className="prog-actions">
        <button type="button" className="btn prog-listen" aria-disabled={lit !== null} onClick={listen}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M2 1l9 5-9 5z" fill="currentColor" /></svg>
          {lit === null ? "Ouvir" : "Tocando…"}
        </button>
        {children}
      </div>
    </article>
  );
}
