"use client";
import { useId, useRef, useState } from "react";
import { playSequence } from "@/lib/audio";
import { chordText, parseChord, type Chord } from "@/lib/theory/chord";
import { useCatalog } from "@/lib/useCatalog";
import { CONCEPTS } from "@/lib/theory/concepts";
import { FN_LABEL } from "@/lib/theory/key";
import { GROUPS, type Move } from "@/lib/theory/moves";
import type { Prefs } from "@/lib/theory/names";
import { capoShapes, type Shape } from "@/lib/theory/fretboard";
import { pianoForms } from "@/lib/theory/voicing";
import { ChordDiagram } from "./ChordDiagram";
import { ChordName } from "./ChordName";
import { FnMark } from "./FnMark";

const TENSION = ["Repouso", "Caminho", "Tensão", "Instável"];
const SHOWN = 5;

function Row({ m, cur, curShape, curKeys, prefs, playing, onGo, onListen }: { m: Move; cur: Chord; curShape?: Shape; curKeys?: number[]; prefs: Prefs; playing: boolean; onGo: (m: Move, shapeIdx?: number) => void; onListen: (m: Move, shapeIdx?: number) => void }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [si, setSi] = useState(0);
  const guitar = prefs.instrument === "guitar";
  useCatalog();
  const list = seen && guitar ? capoShapes(m.chord, prefs.capo) : [];
  const forms = seen && !guitar ? pianoForms(m.chord, cur) : [];
  const total = guitar ? list.length : forms.length;
  const chosen = Math.min(si, Math.max(total - 1, 0));
  const pid = useId();
  const concept = CONCEPTS[m.concept];
  const name = chordText(m.chord, prefs);
  const example = () => {
    const cs = concept.example.chords.map(parseChord).flatMap((r) => (r.ok ? [r.chord] : []));
    playSequence(cs);
  };
  return (
    <li className={`row${playing ? " is-playing" : ""}${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="row-main"
        data-row
        onClick={() => onGo(m, chosen)}
        onKeyDown={(e) => e.key === " " && (e.preventDefault(), onListen(m, chosen))}
        onKeyUp={(e) => e.key === " " && e.preventDefault()}
      >
        <span className="sr">Ir para </span>
        <span className="r-chord"><ChordName chord={m.chord} prefs={prefs} /></span>
        <span className="r-meta">
          <FnMark fn={m.fn} />
          <span className="r-roman">{m.roman}</span>
          <span className="r-fn">{FN_LABEL[m.fn]}</span>
        </span>
        <span className="r-why">{m.why}</span>
      </button>
      <button type="button" className="icon-btn" aria-label={`Ouvir ${name} depois de ${chordText(cur, prefs)}`} onClick={() => onListen(m, chosen)}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
      </button>
      <button type="button" className="icon-btn" aria-label={`${open ? "Ocultar" : "Ver"} por que ${name} funciona`} aria-expanded={open} aria-controls={pid} onClick={() => (setOpen(!open), setSeen(true))}>
        <svg className="chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className="more" id={pid} inert={!open}>
        <div className="more-in">
          <p className="more-p">{m.more}</p>
          {seen && <ChordDiagram key={prefs.capo} chord={m.chord} from={{ chord: cur, shape: curShape, midis: curKeys }} prefs={prefs} shapes={list} voicings={forms} idx={chosen} onIdx={setSi} compact />}
          <ul className="facts">
            <li>{m.common}</li>
            <li>{m.bass}</li>
            <li className="tension">
              <span className="pips" data-t={m.tension} aria-hidden="true"><i /><i /><i /><i /></span>
              Tensão: {TENSION[m.tension].toLowerCase()}.
            </li>
          </ul>
          {m.also.length > 0 && (
            <div className="also">
              <p className="also-h">Também pode ser lido como</p>
              <ul>{m.also.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
          )}
          <div className="concept">
            <p className="concept-h">{concept.title}</p>
            <p className="concept-p">{concept.text}</p>
            <button type="button" className="btn btn-quiet" onClick={example}>Ouvir exemplo: {concept.example.chords.join(" ")}</button>
          </div>
        </div>
      </div>
    </li>
  );
}

export function Destinations({ moves, cur, curShape, curKeys, prefs, playingId, onGo, onListen }: { moves: Move[]; cur: Chord; curShape?: Shape; curKeys?: number[]; prefs: Prefs; playingId: string | null; onGo: (m: Move, shapeIdx?: number) => void; onListen: (m: Move, shapeIdx?: number) => void }) {
  const [more, setMore] = useState<Record<string, boolean>>({});
  const root = useRef<HTMLDivElement>(null);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = [...(root.current?.querySelectorAll<HTMLButtonElement>("[data-row]") ?? [])];
    const i = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  return (
    <div ref={root} onKeyDown={onKey} className="groups">
      {GROUPS.map((g) => {
        const items = moves.filter((m) => m.group === g.id);
        if (!items.length) return null;
        const all = more[g.id];
        const shown = all ? items : items.slice(0, SHOWN);
        return (
          <section key={g.id} className={`group g-${g.id}`} aria-labelledby={`h-${g.id}`}>
            <header className="g-head">
              <h2 id={`h-${g.id}`}>{g.title}</h2>
              <span className="g-count">{items.length}</span>
              <p>{g.hint}</p>
            </header>
            <ul className="rows">
              {shown.map((m) => (
                <Row key={m.id} m={m} cur={cur} curShape={curShape} curKeys={curKeys} prefs={prefs} playing={playingId === m.id} onGo={onGo} onListen={onListen} />
              ))}
            </ul>
            {items.length > SHOWN && (
              <button type="button" className="btn btn-quiet" onClick={() => setMore({ ...more, [g.id]: !all })}>
                {all ? "Mostrar menos" : `Mostrar mais ${items.length - SHOWN}`}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
