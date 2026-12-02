"use client";
import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { playChord, playSequence } from "@/lib/audio";
import { parseChord, chordText, type Chord } from "@/lib/theory/chord";
import { CONCEPTS, type ConceptId } from "@/lib/theory/concepts";
import { analyze } from "@/lib/theory/key";
import { describeChord } from "@/lib/theory/label";
import { shapes } from "@/lib/theory/fretboard";
import type { Key } from "@/lib/theory/names";
import { pianoForms } from "@/lib/theory/voicing";
import { usePrefs } from "@/lib/storage";
import { ChordDiagram } from "./ChordDiagram";
import { ChordName } from "./ChordName";
import { FnMark } from "./FnMark";

const C_MAJOR: Key = { tonic: 0, mode: "major" };
const STEP = 1.05; // segundos entre acordes em playSequence
const GROUPS: { title: string; ids: ConceptId[] }[] = [
  { title: "Base", ids: ["funcoes"] },
  { title: "Cadências", ids: ["cadencia-autentica", "plagal", "deceptiva"] },
  { title: "Cromatismo", ids: ["dominante-secundario", "tritono", "passagem", "napolitana"] },
  { title: "Empréstimo e cor", ids: ["emprestimo", "mediante"] },
  { title: "Modulação", ids: ["pivo", "modulacao-direta"] },
];
const ORDER = GROUPS.flatMap((g) => g.ids);

const subscribe = (cb: () => void) => (addEventListener("hashchange", cb), () => removeEventListener("hashchange", cb));
const useHash = () => useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");

export function Conceitos() {
  const hash = useHash();
  const id = (ORDER as string[]).includes(hash) ? (hash as ConceptId) : ORDER[0];
  const i = ORDER.indexOf(id);
  const root = useRef<HTMLDivElement>(null);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const links = [...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-c]") ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (at < 0) return;
    e.preventDefault();
    links[Math.max(0, Math.min(links.length - 1, at + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1)))]?.focus();
  };

  return (
    <main className="stage cx" ref={root}>
      <nav className="cx-index" aria-label="Conceitos" onKeyDown={onKey}>
        <h1>Conceitos</h1>
        <p className="kbd-hint">Exemplos em C maior. Setas navegam, Enter abre.</p>
        <div className="cx-groups">
        {GROUPS.map((g) => (
          <section key={g.title} className="cx-group" aria-label={g.title}>
            <h2 className="also-h">{g.title}</h2>
            <ul>
              {g.ids.map((c) => (
                <li key={c}>
                  <a href={`#${c}`} data-c aria-current={c === id ? "true" : undefined}>
                    <span>{CONCEPTS[c].title}</span>
                    <small>{CONCEPTS[c].example.chords.join(" ")}</small>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        </div>
      </nav>

      <article className="cx-detail" aria-labelledby="cx-title" key={id}>
        <header className="cx-head">
          <h2 id="cx-title">{CONCEPTS[id].title}</h2>
          <p className="cx-text">{CONCEPTS[id].text}</p>
        </header>
        <Example id={id} />
        <footer className="cx-pager">
          {i > 0 ? <a href={`#${ORDER[i - 1]}`} rel="prev"><small>Anterior</small>{CONCEPTS[ORDER[i - 1]].title}</a> : <span />}
          {i < ORDER.length - 1 && <a href={`#${ORDER[i + 1]}`} rel="next"><small>Próximo</small>{CONCEPTS[ORDER[i + 1]].title}</a>}
        </footer>
      </article>
    </main>
  );
}

function Example({ id }: { id: ConceptId }) {
  const [prefs, setPrefs] = usePrefs();
  const { example } = CONCEPTS[id];
  const chords = useMemo(() => example.chords.map(parseChord).flatMap((r) => (r.ok ? [r.chord] : [])), [example]);
  const [sel, setSel] = useState(0);
  const [on, setOn] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const light = (idx: number, delay: number, secs: number) => {
    timers.current.push(setTimeout(() => setOn(idx), delay * 1000), setTimeout(() => setOn((p) => (p === idx ? null : p)), (delay + secs) * 1000));
  };
  const hear = (idx: number) => {
    timers.current.forEach(clearTimeout);
    setSel(idx);
    light(idx, 0, playChord(chords[idx], 0, 1.4));
  };
  const hearAll = () => {
    timers.current.forEach(clearTimeout);
    playSequence(chords);
    chords.forEach((_, k) => (light(k, k * STEP, STEP), timers.current.push(setTimeout(() => setSel(k), k * STEP * 1000))));
  };

  const ana = chords.map((c) => analyze(c, C_MAJOR));
  const label = describeChord(ana[sel], C_MAJOR, prefs);
  return (
    <section className="cx-example" aria-label="Exemplo">
      <div className="cx-bar">
        <button type="button" className="btn btn-primary" onClick={hearAll}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
          Ouvir exemplo
        </button>
        <div className="seg" role="group" aria-label="Instrumento">
          {(["piano", "guitar"] as const).map((ins) => (
            <button key={ins} type="button" aria-pressed={prefs.instrument === ins} onClick={() => setPrefs({ ...prefs, instrument: ins })}>{ins === "piano" ? "Piano" : "Violão"}</button>
          ))}
        </div>
      </div>

      <ol className="cx-steps">
        {chords.map((c, k) => (
          <Fragment key={k}>
            <li>
              <button type="button" className={`cx-step${on === k ? " is-playing" : ""}`} aria-pressed={k === sel} aria-label={`Ouvir ${chordText(c, prefs)}, ${ana[k].roman}`} onClick={() => hear(k)}>
                <span className="cx-chord"><ChordName chord={c} prefs={prefs} /></span>
                <span className="cx-rn"><FnMark fn={describeChord(ana[k], C_MAJOR, prefs).fn} />{ana[k].roman}</span>
              </button>
            </li>
          </Fragment>
        ))}
      </ol>
      <p className="hint cx-note">{example.note}</p>

      <div className="cx-view" key={`${sel}${prefs.instrument}`}>
        <p className="hero-fn"><FnMark fn={label.fn} />{label.txt}</p>
        <Diagram chords={chords} at={sel} guitar={prefs.instrument === "guitar"} />
      </div>
    </section>
  );
}

function Diagram({ chords, at, guitar }: { chords: Chord[]; at: number; guitar: boolean }) {
  const [prefs] = usePrefs();
  const [si, setSi] = useState(0);
  const c = chords[at];
  const prev = chords[at - 1];
  const list = useMemo(() => (guitar ? shapes(c) : []), [c, guitar]);
  const forms = useMemo(() => (!guitar ? pianoForms(c, prev) : []), [c, prev, guitar]);
  const total = guitar ? list.length : forms.length;
  const from = prev ? { chord: prev, shape: guitar ? shapes(prev)[0] : undefined } : undefined;
  return (
    <div className="cx-diagram">
      <ChordDiagram chord={c} from={from} prefs={prefs} shapes={list} voicings={forms} idx={Math.min(si, Math.max(total - 1, 0))} onIdx={setSi} />
    </div>
  );
}
