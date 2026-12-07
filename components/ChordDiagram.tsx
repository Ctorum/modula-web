"use client";
import { useMemo, useState } from "react";
import { playNotes } from "@/lib/audio";
import { usePrefs } from "@/lib/storage";
import { chordPcs, chordText, detect, transpose, type Chord } from "@/lib/theory/chord";
import { emptyFrets, frettedPcs, shapeMidi, TUNING, type Shape } from "@/lib/theory/fretboard";
import { mod, noteName, type Prefs } from "@/lib/theory/names";
import { voice, type PianoForm } from "@/lib/theory/voicing";
import { ChordName } from "./ChordName";
import { Fretboard, ROWS } from "./Fretboard";
import { Keyboard } from "./Keyboard";

const pcsOf = (c: Chord) => new Set([...chordPcs(c), mod(c.bass ?? c.root)]);
const names = (pcs: number[], prefs: Prefs) => [...new Set(pcs.map((p) => mod(p)))].map((p) => noteName(p, prefs)).join(" ");
const voicingMidis = (c: Chord) => {
  const v = voice(c);
  return [v.bass, ...v.notes];
};

export type From = { chord: Chord; shape?: Shape; midis?: number[] };

/**
 * Uma visão só por instrumento, para ler e para editar.
 * Com `onPick` a visão é editável: ao mexer nas notas, o app reconhece o acorde e oferece ir para ele.
 * Sem `onPick` (destinos) é só leitura e `from` mostra o que fica, o que entra e o que sai.
 * Troque a `key` do componente para descartar a edição quando o acorde ou a forma mudar.
 */
export function ChordDiagram({ chord, from, prefs, shapes, voicings, idx, onIdx, onPick, compact, extra }: {
  chord?: Chord; from?: From; prefs: Prefs; shapes: Shape[]; voicings: PianoForm[]; idx: number; onIdx: (i: number) => void; onPick?: (c: Chord, positions: (number | null)[]) => void; compact?: boolean; extra?: React.ReactNode;
}) {
  const guitar = prefs.instrument === "guitar";
  const capo = guitar ? prefs.capo : 0;
  const [stored, setStored] = usePrefs();
  const shape = chord ? shapes[idx] : undefined;
  const [fretDraft, setFretDraft] = useState<(number | null)[] | null>(null);
  const [keyDraft, setKeyDraft] = useState<number[] | null>(null);
  const count = guitar ? shapes.length : voicings.length;
  const [view, setView] = useState(shape?.base ?? 1);

  const frets = fretDraft ?? shape?.frets ?? emptyFrets();
  const form = chord ? voicings[idx] : undefined;
  const midis = keyDraft ?? form?.midis ?? [];
  const edited = guitar ? !!fretDraft : !!keyDraft;
  const picked = guitar ? frettedPcs(frets, capo) : [...midis].sort((a, b) => a - b).map((m) => mod(m));
  const found = useMemo(() => (edited ? detect(picked) : []), [edited, picked]);

  const clickCell = (i: number, f: number) => {
    const next = [...frets];
    next[i] = frets[i] === f ? null : f;
    setFretDraft(next);
    if (next[i] !== null) playNotes([TUNING[i] + capo + f], 1.4);
  };
  const clickKey = (m: number) => {
    const next = midis.includes(m) ? midis.filter((x) => x !== m) : [...midis, m];
    setKeyDraft(next);
    if (!midis.includes(m)) playNotes([m], 1.4);
  };
  const play = () => playNotes(guitar ? shapeMidi({ frets, base: view, barre: null }, capo) : [...midis].sort((a, b) => a - b), 2, guitar ? 0.05 : 0.02);
  const reset = () => (setFretDraft(null), setKeyDraft(null));
  const hiddenFrets = guitar && onPick && frets.some((f) => f && (f < view || f >= view + ROWS));
  const empty = guitar ? frets.every((f) => f == null) : midis.length === 0;

  const mine = chord ? pcsOf(chord) : new Set<number>();
  const theirs = from ? pcsOf(from.chord) : new Set<number>();
  const fromMidis = from && !keyDraft ? (from.midis ?? voicingMidis(from.chord)) : [];
  const kept = midis.filter((m) => theirs.has(mod(m)));
  const entering = midis.filter((m) => !theirs.has(mod(m)));
  const leaving = fromMidis.filter((m) => !mine.has(mod(m)));
  const stay = frets.filter((f, i) => f && from?.shape && from.shape.frets[i] === f).length;
  const moves = frets.filter((f, i) => f && from?.shape && from.shape.frets[i] !== f).length;

  return (
    <figure className={`diagram${guitar ? " is-fret" : ""}`}>
      <figcaption className="d-bar">
        <span className="d-title">{guitar ? "Violão ou guitarra" : "Piano"}</span>
        {chord && count > 1 && (
          <span className="d-pager">
            <button type="button" className="icon-btn" aria-label="Forma anterior" disabled={idx === 0} onClick={() => onIdx(idx - 1)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <span aria-live="polite">{guitar ? `Forma ${idx + 1} de ${count}` : `${form?.name} · ${idx + 1} de ${count}`}</span>
            <button type="button" className="icon-btn" aria-label="Próxima forma" disabled={idx === count - 1} onClick={() => onIdx(idx + 1)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </span>
        )}
      </figcaption>

      {guitar ? (
        chord && !shape && !fretDraft ? (
          capo ? (
            <p className="hint">Sem forma prática com o capo aqui. <button type="button" className="link-btn" onClick={() => setStored({ ...stored, capo: 0 })}>Tirar o capo</button></p>
          ) : (
            <p className="hint">Sem forma prática em afinação padrão. Use o piano ou digite a cifra.</p>
          )
        ) : (
          <Fretboard frets={frets} base={onPick ? view : (shape?.base ?? 1)} from={from?.shape && !fretDraft ? from.shape.frets : undefined} onCell={onPick ? clickCell : undefined} prefs={prefs} compact={compact} capo={capo} />
        )
      ) : (
        <Keyboard midis={midis} entering={fromMidis.length ? entering : []} leaving={leaving} onKey={onPick ? clickKey : undefined} prefs={prefs} compact={compact} />
      )}

      {capo > 0 && chord && shape && !fretDraft && (
        <p className="d-capo">Capo na casa {capo}, forma de <ChordName chord={transpose(chord, -capo)} prefs={prefs} /></p>
      )}

      <div className="d-tools">
        <button type="button" className={`btn d-play${onPick ? " btn-primary" : " btn-quiet"}`} onClick={play} disabled={empty} aria-label={guitar ? "Ouvir forma" : "Ouvir teclas"}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
          Ouvir
        </button>
        {onPick && (
          <button type="button" className="btn btn-quiet" onClick={reset} disabled={!edited}>{chord ? "Desfazer edição" : "Limpar"}</button>
        )}
        {guitar && onPick && (
          <span className="d-view" role="group" aria-label="Casas visíveis">
            <button type="button" className="icon-btn" aria-label="Casas anteriores" disabled={view <= 1} onClick={() => setView(view - 1)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 10 4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <span>Casas {view} a {view + ROWS - 1}</span>
            <button type="button" className="icon-btn" aria-label="Próximas casas" disabled={view >= 10} onClick={() => setView(view + 1)}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </span>
        )}
      </div>

      {!edited && extra}

      {from && !edited && !guitar && (
        <ul className="d-diff">
          <li><b>● Mantém</b> {kept.length ? names(kept, prefs) : "nenhuma"}</li>
          {entering.length > 0 && <li><b>○ Entra</b> {names(entering, prefs)}</li>}
          {leaving.length > 0 && <li><b>× Sai</b> {names(leaving, prefs)}</li>}
        </ul>
      )}
      {from?.shape && !edited && guitar && shape && (
        <p className="d-diff"><b>● Fica</b> {stay} {stay === 1 ? "dedo" : "dedos"} no lugar <b>○ Muda</b> {moves}</p>
      )}

      {onPick && (
        <div className="found" aria-live="polite">
          {!edited && empty && <p className="hint">{guitar ? "Toque nas casas para montar um acorde." : "Toque nas teclas para montar um acorde."}</p>}
          {hiddenFrets && <p className="hint">Há notas marcadas fora das casas que aparecem.</p>}
          {edited && picked.length < 3 && <p className="hint">Marque pelo menos três notas.</p>}
          {edited && picked.length >= 3 && found.length === 0 && <p className="hint hint-err">Essa combinação não tem nome comum. Tente trocar uma nota.</p>}
          {found.slice(0, 4).map((c) => (
            <button key={chordText(c, prefs)} type="button" className="chip" onClick={() => onPick(c, guitar ? frets : [...midis].sort((a, b) => a - b))}>
              <ChordName chord={c} prefs={prefs} />
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}
