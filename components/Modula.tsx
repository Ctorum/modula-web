"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playChord, playSequence, playTransition } from "@/lib/audio";
import { capoShapes } from "@/lib/theory/fretboard";
import { pianoForms } from "@/lib/theory/voicing";
import { chordFromId, chordId, chordPcs, chordText, type Chord } from "@/lib/theory/chord";
import { ALL_KEYS, analyze, FN_LABEL, inferKeys, type Fn } from "@/lib/theory/key";
import { GROUPS, movesFrom, type Move } from "@/lib/theory/moves";
import { keyName, noteName, type Key, type Prefs } from "@/lib/theory/names";
import { progressionsApi, usePrefs, type Saved } from "@/lib/storage";
import { CapoControl } from "./CapoControl";
import { ChordDiagram } from "./ChordDiagram";
import { ChordInput } from "./ChordInput";
import { ChordName } from "./ChordName";
import { Destinations } from "./Destinations";
import { FnMark } from "./FnMark";

const EXAMPLES = ["C", "Am7", "G7", "Dm7"];
const kid = (k: Key) => `${k.tonic}-${k.mode}`;
const fromKid = (s: string): Key => ({ tonic: +s.split("-")[0], mode: s.split("-")[1] as Key["mode"] });
const parseEx = (s: string): Chord => ({ root: { C: 0, A: 9, G: 7, D: 2 }[s[0]]!, q: s === "C" ? "maj" : s === "Am7" || s === "Dm7" ? "min7" : "dom7" });

export function Modula() {
  const [prefs, setPrefs] = usePrefs();
  const [trail, setTrail] = useState<Chord[]>([]);
  const [keyOv, setKeyOv] = useState<Key | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [online, setOnline] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const cur = trail.at(-1);
  const cands = useMemo(() => inferKeys(trail), [trail]);
  const key = keyOv ?? cands[0].key;
  const moves = useMemo(() => (cur ? movesFrom(cur, key, prefs) : []), [cur, key, prefs]);
  const ana = cur ? analyze(cur, key) : null;
  const guitar = prefs.instrument === "guitar";
  const shapeList = useMemo(() => (cur && guitar ? capoShapes(cur, prefs.capo) : []), [cur, guitar, prefs.capo]);
  const [pick, setPick] = useState({ id: "", i: 0 });
  const keyForms = useMemo(() => (cur && !guitar ? pianoForms(cur, trail.at(-2)) : []), [cur, guitar, trail]);
  const formKey = (c: Chord) => chordId(c) + prefs.instrument + prefs.capo;
  const shapeIdx = cur && pick.id === formKey(cur) ? pick.i : 0;
  const curShape = shapeList[shapeIdx];
  const curKeys = keyForms[shapeIdx]?.midis;

  useEffect(() => {
    void progressionsApi.list().then(setSaved);
    const on = () => setOnline(navigator.onLine);
    on();
    addEventListener("online", on);
    addEventListener("offline", on);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", on);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const flash = (id: string, secs: number) => {
    setPlayingId(id);
    setTimeout(() => setPlayingId((p) => (p === id ? null : p)), secs * 1000);
  };

  const push = useCallback((c: Chord, sound = true) => {
    if (sound) {
      if (cur) flash(chordId(c), playTransition(cur, c));
      else playChord(c);
    }
    setTrail((t) => [...t, c]);
  }, [cur]);

  const go = (m: Move, shapeIdx = 0) => {
    push(m.chord);
    setPick({ id: formKey(m.chord), i: shapeIdx });
    if (m.modKey) setKeyOv(m.modKey);
  };
  const listen = (m: Move) => cur && flash(m.id, playTransition(cur, m.chord));
  const back = () => setTrail((t) => t.slice(0, -1));
  const reset = () => (setTrail([]), setKeyOv(null));

  const saveTrail = async () => {
    const s = await progressionsApi.save({ name: trail.map((c) => chordText(c, prefs)).join(" · "), chords: trail.map(chordId), key: keyOv, capo: prefs.capo });
    setSaved((l) => [s, ...l]);
    setToast({ msg: "Progressão salva." });
  };
  const load = (s: Saved) => {
    setTrail(s.chords.flatMap((id) => chordFromId(id) ?? []));
    setKeyOv(s.key);
    setPrefs({ ...prefs, capo: s.capo ?? 0 });
    document.getElementById("saved")?.hidePopover?.();
  };
  const remove = async (s: Saved) => {
    await progressionsApi.remove(s.id);
    setSaved((l) => l.filter((x) => x.id !== s.id));
    setToast({ msg: "Progressão excluída.", undo: async () => { await progressionsApi.restore(s); setSaved(await progressionsApi.list()); setToast(null); } });
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  const heroLabel = (() => {
    if (!cur || !ana) return null;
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
  })();

  const setPref = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs({ ...prefs, [k]: v });

  const board = (
  <div className="board">
    <div className="seg" role="group" aria-label="Instrumento">
      {(["piano", "guitar"] as const).map((ins) => (
        <button key={ins} type="button" aria-pressed={prefs.instrument === ins} onClick={() => setPrefs({ ...prefs, instrument: ins })}>{ins === "piano" ? "Piano" : "Violão"}</button>
      ))}
    </div>
    {guitar && <CapoControl chords={trail} prefs={prefs} onCapo={(n) => setPref("capo", n)} />}
    <ChordDiagram
      key={`${cur ? chordId(cur) : "vazio"}-${shapeIdx}-${prefs.instrument}-${prefs.capo}`}
      chord={cur}
      prefs={prefs}
      shapes={shapeList}
      voicings={keyForms}
      idx={shapeIdx}
      onIdx={(i) => cur && setPick({ id: formKey(cur), i })}
      onPick={(c) => push(c)}
    />
  </div>
  );

  return (
    <>
      <a className="skip" href="#proximos">Pular para os próximos acordes</a>
      <header className="top">
        <Link href="/" className="brand" onClick={reset}>Modula</Link>
        <nav className="top-nav" aria-label="Principal">
          <Link href="/aprender">Aprender</Link>
          <button type="button" className="btn btn-quiet" popoverTarget="saved">Progressões{saved.length ? ` (${saved.length})` : ""}</button>
          <button type="button" className="btn btn-quiet" popoverTarget="settings">Ajustes</button>
        </nav>

        <div id="settings" popover="auto" className="pop" aria-label="Ajustes">
          <h2>Ajustes</h2>
          <Radio name="acc" legend="Acidentes" value={prefs.accidental} onChange={(v) => setPref("accidental", v)} options={[["sharp", "Sustenido ♯"], ["flat", "Bemol ♭"]]} />
          <Radio name="sol" legend="Nomes de tons e notas" value={prefs.solfege ? "s" : "l"} onChange={(v) => setPref("solfege", v === "s")} options={[["l", "Letras (C D E)"], ["s", "Solfejo (Dó Ré Mi)"]]} />
          <Radio name="sev" legend="Acordes sugeridos" value={prefs.sevenths} onChange={(v) => setPref("sevenths", v)} options={[["auto", "Como o atual"], ["triads", "Tríades"], ["sevenths", "Com sétima"]]} />
        </div>

        <div id="saved" popover="auto" className="pop" aria-label="Progressões salvas">
          <h2>Progressões</h2>
          {saved.length === 0 ? (
            <p className="hint">Nada salvo ainda. Monte um caminho e use “Salvar”.</p>
          ) : (
            <ul className="saved">
              {saved.map((s) => (
                <li key={s.id}>
                  <button type="button" className="saved-load" onClick={() => load(s)}>
                    <span>{s.chords.flatMap((id) => chordFromId(id) ?? []).map((c) => chordText(c, prefs)).join(" · ")}</span>
                    <small>{s.key ? keyName(s.key, prefs) : "Tom automático"}{s.capo ? ` · capo na casa ${s.capo}` : ""}</small>
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => remove(s)} aria-label={`Excluir ${s.name}`}>Excluir</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <main className="stage">
        <section className={`now${cur ? " has-cur" : ""}`} aria-label="Acorde atual">
          {cur && (
            <nav aria-label="Caminho percorrido" className="trail-wrap">
              <ol className="trail">
                {trail.map((c, i) => (
                  <li key={i}>
                    <button type="button" aria-current={i === trail.length - 1 ? "step" : undefined} aria-label={`Voltar para ${chordText(c, prefs)}`} onClick={() => setTrail(trail.slice(0, i + 1))}>
                      <ChordName chord={c} prefs={prefs} />
                    </button>
                  </li>
                ))}
              </ol>
              <div className="trail-actions">
                <button type="button" className="btn btn-quiet" onClick={back}>Voltar</button>
                <button type="button" className="btn btn-quiet" onClick={() => flash("trail", playSequence(trail))}>Ouvir caminho</button>
                <button type="button" className="btn btn-quiet" onClick={saveTrail}>Salvar</button>
                <button type="button" className="btn btn-quiet" onClick={reset}>Recomeçar</button>
              </div>
            </nav>
          )}

          {cur ? (
            <div className="hero" key={chordId(cur)}>
              <div className="hero-chord"><ChordName chord={cur} prefs={prefs} /></div>
              <p className="hero-notes">{chordPcs(cur).map((p) => noteName(p, prefs)).join("  ")}</p>
              {heroLabel && <p className="hero-fn"><FnMark fn={heroLabel.fn} />{heroLabel.txt}</p>}
            </div>
          ) : (
            <div className="hero hero-empty">
              <h1>Qual acorde você está tocando?</h1>
              <p>Digite a cifra ou marque as notas. O app mostra para onde dá para ir e o que cada caminho faz.</p>
              <div className="examples" role="group" aria-label="Exemplos">
                {EXAMPLES.map((e) => (
                  <button key={e} type="button" className="chip" onClick={() => push(parseEx(e))}>{e}</button>
                ))}
              </div>
            </div>
          )}

          {cur && board}

          {cur && (
            <div className="keybar">
              <label htmlFor="tom">Tom</label>
              <select id="tom" value={keyOv ? kid(keyOv) : "auto"} onChange={(e) => setKeyOv(e.target.value === "auto" ? null : fromKid(e.target.value))}>
                <option value="auto">Automático: {keyName(cands[0].key, prefs)}</option>
                <optgroup label="Mais prováveis">
                  {cands.slice(0, 4).map((c) => <option key={kid(c.key)} value={kid(c.key)}>{keyName(c.key, prefs)}</option>)}
                </optgroup>
                <optgroup label="Todos os tons">
                  {ALL_KEYS.map((k) => <option key={kid(k)} value={kid(k)}>{keyName(k, prefs)}</option>)}
                </optgroup>
              </select>
            </div>
          )}

          <ChordInput prefs={prefs} onSubmit={(c) => push(c)} inputRef={inputRef} />
          {!cur && board}
          {!online && <p className="offline">Sem conexão. O app continua funcionando.</p>}
        </section>

        <section className="next" id="proximos" aria-label="Próximos acordes" tabIndex={-1}>
          {cur ? (
            <>
              <p className="kbd-hint">Setas navegam, Enter vai, Espaço ouve, / foca o campo.</p>
              <Destinations key={`${chordId(cur)}${kid(key)}`} moves={moves} cur={cur} prefs={prefs} curShape={curShape} curKeys={curKeys} playingId={playingId} onGo={go} onListen={listen} />
            </>
          ) : (
            <div className="legend">
              <h2>O que aparece depois do primeiro acorde</h2>
              <dl>
                {GROUPS.map((g) => (
                  <div key={g.id} className={`legend-i g-${g.id}`}>
                    <dt>{g.title}</dt>
                    <dd>{g.hint}</dd>
                  </div>
                ))}
              </dl>
              <p className="hint">Cada sugestão traz o porquê em uma linha. Abra para ver notas em comum, movimento do baixo e o conceito por trás.</p>
            </div>
          )}
        </section>
      </main>

      <div className="toast-zone" role="status" aria-live="polite">
        {toast && (
          <div className="toast">
            <span>{toast.msg}</span>
            {toast.undo && <button type="button" className="btn btn-quiet" onClick={toast.undo}>Desfazer</button>}
          </div>
        )}
      </div>
    </>
  );
}

function Radio<T extends string>({ name, legend, value, onChange, options }: { name: string; legend: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <fieldset className="radio">
      <legend>{legend}</legend>
      {options.map(([v, label]) => (
        <label key={v}>
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

