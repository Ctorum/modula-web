"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";
import { playChord, playSequence, playTransition } from "@/lib/audio";
import { getSession } from "@/lib/session";
import { useCatalog } from "@/lib/useCatalog";
import { capoShapes, shapeFrom } from "@/lib/theory/fretboard";
import { chosenForm, fits, formAt, playedForm, samePositions, withForm, type Positions, type Step } from "@/lib/theory/forms";
import { canUndo, emptyPath, insert, pathFrom, remove, reshape, savePayload, select, swap, undo, type Path } from "@/lib/theory/path";
import { pianoForms } from "@/lib/theory/voicing";
import { chordFromId, chordId, chordPcs, chordText, type Chord } from "@/lib/theory/chord";
import { ALL_KEYS, analyze, inferKeys } from "@/lib/theory/key";
import { describeChord } from "@/lib/theory/label";
import { GROUPS, movesFrom, type Move } from "@/lib/theory/moves";
import { keyName, noteName, type Key, type Prefs } from "@/lib/theory/names";
import { progressionsApi, readPrefs, takeOpened, usePrefs, type Outcome, type Saved } from "@/lib/storage";
import { useProgressions } from "@/lib/useProgressions";
import { CapoControl } from "./CapoControl";
import { ChordDiagram } from "./ChordDiagram";
import { ChordInput } from "./ChordInput";
import { ChordName } from "./ChordName";
import { Destinations } from "./Destinations";
import { FnMark } from "./FnMark";
import { FavoriteToggle } from "./favoritos/FavoriteToggle";
import { TopNav } from "./TopNav";

const SAVE_MESSAGES: Record<Outcome, string> = {
  saved: "Progressão salva.",
  pending: "Salva neste aparelho. Vai para a conta quando a conexão voltar.",
  rejected: "Salva só neste aparelho: o servidor recusou.",
  full: "Salva só neste aparelho: a conta chegou ao limite de 200 progressões.",
  expired: "Sua sessão expirou. A progressão fica neste aparelho até você entrar de novo.",
};
const EXAMPLES = ["C", "Am7", "G7", "Dm7"];
let startInstrumentApplied = false;
const kid = (k: Key) => `${k.tonic}-${k.mode}`;
const fromKid = (s: string): Key => ({ tonic: +s.split("-")[0], mode: s.split("-")[1] as Key["mode"] });
const parseEx = (s: string): Chord => ({ root: { C: 0, A: 9, G: 7, D: 2 }[s[0]]!, q: s === "C" ? "maj" : s === "Am7" || s === "Dm7" ? "min7" : "dom7" });

export function Modula() {
  const [prefs, setPrefs] = usePrefs();
  useCatalog();
  const [path, setPath] = useState<Path>(emptyPath);
  const { steps, sel: at } = path;
  const trail = useMemo(() => steps.map((s) => s.chord), [steps]);
  const [swapping, setSwapping] = useState(false);
  const [keyOv, setKeyOv] = useState<Key | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string } | null>(null);
  const [editing, setEditing] = useState<Saved | null>(null);
  const [online, setOnline] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  useProgressions();

  const cur = trail[at];
  const prev = trail[at - 1];
  const swapMode = swapping && !!cur;
  const origin = swapMode && prev ? prev : cur;
  const cands = useMemo(() => inferKeys(trail), [trail]);
  const key = keyOv ?? cands[0].key;
  const moves = useMemo(() => (origin ? movesFrom(origin, key, prefs) : []), [origin, key, prefs]);
  const ana = cur ? analyze(cur, key) : null;
  const guitar = prefs.instrument === "guitar";
  const stored = cur && chosenForm(steps[at], prefs.instrument, prefs.capo);
  const shapeList = cur && guitar ? capoShapes(cur, prefs.capo) : [];
  const keyForms = cur && !guitar ? pianoForms(cur, prev) : [];
  const positionsList: Positions[] = guitar ? shapeList.map((x) => x.frets) : keyForms.map((x) => x.midis);
  const found = stored ? positionsList.findIndex((p) => samePositions(p, stored)) : 0;
  if (stored && found < 0) {
    if (guitar) shapeList.unshift(shapeFrom(stored));
    else keyForms.unshift({ name: "Salva", midis: stored as number[] });
  }
  const shapeIdx = Math.max(0, found);
  const curShape = shapeList[shapeIdx];
  const curKeys = keyForms[shapeIdx]?.midis;
  const soundAt = (list: Step[], i: number) => playedForm(list, i, prefs.instrument, prefs.capo);
  const originAt = swapMode && prev ? at - 1 : at;
  const originForm = origin ? soundAt(steps, originAt) : undefined;
  const originShape = origin && guitar ? (originAt === at ? curShape : capoShapes(origin, prefs.capo).find((x) => originForm && samePositions(x.frets, originForm)) ?? shapeFrom(originForm ?? [])) : undefined;
  const originKeys = origin && !guitar ? (originAt === at ? curKeys : (originForm as number[] | undefined)) : undefined;
  const pickForm = (i: number) => {
    const positions = guitar ? shapeList[i]?.frets : keyForms[i]?.midis;
    setPath((p) => reshape(p, prefs.instrument, positions, prefs.capo));
  };

  useEffect(() => {
    let stale = false;
    void (async () => {
      await null;
      if (stale) return;
      const opened = takeOpened();
      const stored = readPrefs();
      const start = opened?.instrument ?? (startInstrumentApplied || stored.startInstrument === "last" ? stored.instrument : stored.startInstrument);
      startInstrumentApplied = true;
      setPrefs({ ...stored, instrument: start, capo: opened ? (opened.capo ?? 0) : stored.capo });
      if (!opened) return;
      setPath(pathFrom(opened.chords.flatMap((id, i) => {
        const chord = chordFromId(id);
        return chord ? [{ chord, forms: opened.forms?.[i] ?? {}, capo: opened.capo ?? 0 }] : [];
      })));
      setSwapping(false);
      setKeyOv(opened.key);
      setEditing((opened.owner ?? "") === (getSession()?.user.id ?? "") ? opened : null);
    })();
    return () => {
      stale = true;
    };
  }, [setPrefs]);

  useEffect(() => {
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

  const push = (c: Chord, positions?: Positions) => {
    const step = withForm({ chord: c, forms: {} }, prefs.instrument, positions, prefs.capo);
    const next = swapMode ? swap(path, step) : insert(path, step);
    const before = next.steps[next.sel - 1]?.chord;
    if (before) flash(chordId(c), playTransition(before, c, soundAt(next.steps, next.sel - 1), soundAt(next.steps, next.sel)));
    else playChord(c, 0, 1.5, soundAt(next.steps, next.sel));
    setPath(next);
    setSwapping(false);
  };

  const go = (m: Move, shapeIdx = 0) => {
    push(m.chord, formAt(m.chord, origin, prefs.instrument, prefs.capo, shapeIdx));
    if (m.modKey) setKeyOv(m.modKey);
  };
  const listen = (m: Move, shapeIdx = 0) =>
    origin && flash(m.id, playTransition(origin, m.chord, originForm, formAt(m.chord, origin, prefs.instrument, prefs.capo, shapeIdx)));
  const removeSelected = () => (setPath(remove), setSwapping(false));
  const undoLast = () => (setPath(undo), setSwapping(false));
  const pick = (i: number) => {
    setPath((p) => select(p, i));
    playChord(trail[i], 0, 1.5, soundAt(steps, i));
  };
  const reset = () => (setPath(emptyPath()), setSwapping(false), setKeyOv(null), setEditing(null));

  const fail = (e: unknown) => setToast({ msg: errorMessage(e) });
  const autoName = (ids: string[]) => ids.flatMap((id) => chordFromId(id) ?? []).map((c) => chordText(c, prefs)).join(" · ");
  const saveTrail = async (asNew: boolean) => {
    const { chords, forms } = savePayload(path, prefs.instrument, prefs.capo);
    const draft = { chords, forms, key: keyOv, capo: prefs.capo };
    try {
      if (editing && !asNew) {
        const name = editing.name === autoName(editing.chords) ? autoName(chords) : editing.name;
        const next = { ...editing, ...draft, name };
        const outcome = await progressionsApi.update(next);
        setEditing(next);
        setToast({ msg: outcome === "saved" ? "Progressão atualizada." : SAVE_MESSAGES[outcome] });
      } else {
        setToast({ msg: SAVE_MESSAGES[await progressionsApi.save({ ...draft, name: autoName(chords) })] });
      }
    } catch (e) {
      fail(e);
    }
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

  const heroLabel = cur && ana ? describeChord(ana, key, prefs) : null;

  const setPref = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs({ ...prefs, [k]: v });

  const shownForm = guitar ? curShape?.frets : curKeys;
  const favCapo = guitar ? prefs.capo : 0;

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
      onIdx={(i) => cur && pickForm(i)}
      onPick={push}
      extra={cur && shownForm && fits(cur, prefs.instrument, shownForm, favCapo) && (
        <FavoriteToggle
          target={{ kind: "chord", chord_id: chordId(cur), instrument: prefs.instrument, positions: shownForm, capo: favCapo }}
          what={chordText(cur, prefs)}
          idle="Favoritar forma"
          done="Forma favoritada"
        />
      )}
    />
  </div>
  );

  return (
    <>
      <a className="skip" href="#proximos">Pular para os próximos acordes</a>
      <TopNav onBrand={reset} />

      <main className="stage">
        <section className={`now${cur ? " has-cur" : ""}`} aria-label="Acorde atual">
          {cur && (
            <nav aria-label="Caminho percorrido" className="trail-wrap">
              <ol className="trail">
                {trail.map((c, i) => (
                  <li key={i}>
                    <button type="button" aria-current={i === at ? "step" : undefined} aria-label={`Selecionar ${chordText(c, prefs)}, acorde ${i + 1} de ${trail.length}`} onClick={() => pick(i)}>
                      <ChordName chord={c} prefs={prefs} />
                    </button>
                  </li>
                ))}
              </ol>
              <div className="trail-actions">
                <button type="button" className="btn btn-quiet" onClick={undoLast} disabled={!canUndo(path)}>Desfazer</button>
                <button type="button" className="btn btn-quiet" aria-pressed={swapMode} onClick={() => setSwapping((v) => !v)}>Trocar</button>
                <button type="button" className="btn btn-quiet" onClick={removeSelected}>Remover</button>
                <button type="button" className="btn btn-quiet" onClick={() => flash("trail", playSequence(trail, steps.map((_, i) => soundAt(steps, i))))}>Ouvir caminho</button>
                {editing && <button type="button" className="btn btn-quiet" onClick={() => saveTrail(false)}>Atualizar</button>}
                <button type="button" className="btn btn-quiet" onClick={() => saveTrail(true)}>{editing ? "Salvar como nova" : "Salvar"}</button>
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
              {swapMode && <p className="kbd-hint">Trocando {chordText(cur, prefs)}: o acorde escolhido entra no lugar dele.</p>}
              <Destinations key={`${chordId(origin)}${kid(key)}${originAt}`} moves={moves} cur={origin} prefs={prefs} curShape={originShape} curKeys={originKeys} playingId={playingId} onGo={go} onListen={listen} />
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
          </div>
        )}
      </div>
    </>
  );
}
