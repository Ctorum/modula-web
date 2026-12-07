"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { errorMessage } from "@/lib/api";
import { playChord, playSequence, playTransition } from "@/lib/audio";
import { useSession } from "@/lib/session";
import { useCatalog } from "@/lib/useCatalog";
import { capoShapes, shapeFrom } from "@/lib/theory/fretboard";
import { chosenForm, formAt, formsToSave, playedForm, samePositions, withForm, type Positions, type Step } from "@/lib/theory/forms";
import { pianoForms } from "@/lib/theory/voicing";
import { chordFromId, chordId, chordPcs, chordText, type Chord } from "@/lib/theory/chord";
import { ALL_KEYS, analyze, inferKeys } from "@/lib/theory/key";
import { describeChord } from "@/lib/theory/label";
import { GROUPS, movesFrom, type Move } from "@/lib/theory/moves";
import { keyName, noteName, type Key, type Prefs } from "@/lib/theory/names";
import { progressionsApi, usePrefs, type Outcome, type Saved } from "@/lib/storage";
import { AccountNav } from "./AccountNav";
import { CapoControl } from "./CapoControl";
import { ChordDiagram } from "./ChordDiagram";
import { ChordInput } from "./ChordInput";
import { ChordName } from "./ChordName";
import { Destinations } from "./Destinations";
import { FnMark } from "./FnMark";

const SAVE_MESSAGES: Record<Outcome, string> = {
  saved: "Progressão salva.",
  pending: "Salva neste aparelho. Vai para a conta quando a conexão voltar.",
  rejected: "Salva só neste aparelho: o servidor recusou.",
  expired: "Sua sessão expirou. A progressão fica neste aparelho até você entrar de novo.",
};
const EXAMPLES = ["C", "Am7", "G7", "Dm7"];
const kid = (k: Key) => `${k.tonic}-${k.mode}`;
const fromKid = (s: string): Key => ({ tonic: +s.split("-")[0], mode: s.split("-")[1] as Key["mode"] });
const parseEx = (s: string): Chord => ({ root: { C: 0, A: 9, G: 7, D: 2 }[s[0]]!, q: s === "C" ? "maj" : s === "Am7" || s === "Dm7" ? "min7" : "dom7" });

export function Modula() {
  const [prefs, setPrefs] = usePrefs();
  const session = useSession();
  const userId = session === undefined ? undefined : (session?.user.id ?? "");
  useCatalog();
  const [steps, setSteps] = useState<Step[]>([]);
  const trail = useMemo(() => steps.map((s) => s.chord), [steps]);
  const [keyOv, setKeyOv] = useState<Key | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string } | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [fetching, setFetching] = useState(true);
  const [listError, setListError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [deleted, setDeleted] = useState<Saved | null>(null);
  const [online, setOnline] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const cur = trail.at(-1);
  const cands = useMemo(() => inferKeys(trail), [trail]);
  const key = keyOv ?? cands[0].key;
  const moves = useMemo(() => (cur ? movesFrom(cur, key, prefs) : []), [cur, key, prefs]);
  const ana = cur ? analyze(cur, key) : null;
  const guitar = prefs.instrument === "guitar";
  const stored = cur && chosenForm(steps[steps.length - 1], prefs.instrument, prefs.capo);
  const shapeList = cur && guitar ? capoShapes(cur, prefs.capo) : [];
  const keyForms = cur && !guitar ? pianoForms(cur, trail.at(-2)) : [];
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
  const pickForm = (i: number) => {
    const positions = guitar ? shapeList[i]?.frets : keyForms[i]?.midis;
    setSteps((l) => [...l.slice(0, -1), withForm(l[l.length - 1], prefs.instrument, positions, prefs.capo)]);
  };

  const retry = () => setAttempt((n) => n + 1);

  useEffect(() => {
    if (userId === undefined) return;
    let stale = false;
    const show = () => !stale && setSaved(progressionsApi.local());
    void (async () => {
      await null;
      if (stale) return;
      show();
      setFetching(true);
      const error = await progressionsApi.list().then(() => "", errorMessage);
      if (stale) return;
      show();
      setListError(error);
      setFetching(false);
      await progressionsApi.sync().catch(() => {});
      show();
    })();
    return () => {
      stale = true;
    };
  }, [userId, attempt]);

  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    on();
    addEventListener("online", retry);
    addEventListener("online", on);
    addEventListener("offline", on);
    return () => {
      removeEventListener("online", retry);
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
    const next = [...steps, withForm({ chord: c, forms: {} }, prefs.instrument, positions, prefs.capo)];
    const end = next.length - 1;
    if (cur) flash(chordId(c), playTransition(cur, c, soundAt(next, end - 1), soundAt(next, end)));
    else playChord(c, 0, 1.5, soundAt(next, 0));
    setSteps(next);
  };

  const go = (m: Move, shapeIdx = 0) => {
    push(m.chord, formAt(m.chord, cur, prefs.instrument, prefs.capo, shapeIdx));
    if (m.modKey) setKeyOv(m.modKey);
  };
  const listen = (m: Move, shapeIdx = 0) =>
    cur && flash(m.id, playTransition(cur, m.chord, soundAt(steps, steps.length - 1), formAt(m.chord, cur, prefs.instrument, prefs.capo, shapeIdx)));
  const back = () => setSteps((l) => l.slice(0, -1));
  const reset = () => (setSteps([]), setKeyOv(null));

  const fail = (e: unknown) => setToast({ msg: errorMessage(e) });
  const saveTrail = async () => {
    try {
      const outcome = await progressionsApi.save({ name: trail.map((c) => chordText(c, prefs)).join(" · "), chords: trail.map(chordId), forms: formsToSave(steps, prefs.instrument, prefs.capo), key: keyOv, capo: prefs.capo });
      setSaved(progressionsApi.local());
      setToast({ msg: SAVE_MESSAGES[outcome] });
    } catch (e) {
      fail(e);
    }
  };
  const load = (s: Saved) => {
    setSteps(s.chords.flatMap((id, i) => {
      const chord = chordFromId(id);
      return chord ? [{ chord, forms: s.forms?.[i] ?? {}, capo: s.capo ?? 0 }] : [];
    }));
    setKeyOv(s.key);
    setPrefs({ ...prefs, capo: s.capo ?? 0 });
    document.getElementById("saved")?.hidePopover?.();
  };
  const restore = async (s: Saved) => {
    try {
      const outcome = await progressionsApi.restore(s);
      flushSync(() => {
        setSaved(progressionsApi.local());
        setDeleted(null);
      });
      document.querySelector<HTMLElement>(`#saved [data-id="${s.id}"]`)?.focus();
      if (outcome !== "saved") setToast({ msg: SAVE_MESSAGES[outcome] });
    } catch (e) {
      fail(e);
    }
  };
  const remove = async (s: Saved) => {
    try {
      await progressionsApi.remove(s.id);
      setSaved(progressionsApi.local());
      setDeleted(s);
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
          <AccountNav />
        </nav>

        <div id="settings" popover="auto" className="pop" aria-label="Ajustes">
          <h2>Ajustes</h2>
          <Radio name="acc" legend="Acidentes" value={prefs.accidental} onChange={(v) => setPref("accidental", v)} options={[["sharp", "Sustenido ♯"], ["flat", "Bemol ♭"]]} />
          <Radio name="sol" legend="Nomes de tons e notas" value={prefs.solfege ? "s" : "l"} onChange={(v) => setPref("solfege", v === "s")} options={[["l", "Letras (C D E)"], ["s", "Solfejo (Dó Ré Mi)"]]} />
          <Radio name="sev" legend="Acordes sugeridos" value={prefs.sevenths} onChange={(v) => setPref("sevenths", v)} options={[["auto", "Como o atual"], ["triads", "Tríades"], ["sevenths", "Com sétima"]]} />
        </div>

        <div
          id="saved"
          popover="auto"
          className="pop"
          aria-label="Progressões salvas"
          onToggle={(e) => e.newState === "open" && !fetching && (listError || saved.some((s) => s.pending && !s.rejected)) && retry()}
        >
          <h2>Progressões</h2>
          {deleted && (deleted.owner ?? "") === userId && (
            <div className="saved-note">
              <p id="undo-msg">Progressão excluída.</p>
              <button key={deleted.id} type="button" className="btn btn-quiet" autoFocus aria-describedby="undo-msg" onClick={() => restore(deleted)}>Desfazer</button>
            </div>
          )}
          {listError ? (
            <div className="saved-note">
              <p className="hint" role="alert">Não deu para carregar sua conta. {listError}{saved.length ? " Mostrando o que está neste aparelho." : ""}</p>
              <button type="button" className="btn btn-quiet" aria-disabled={fetching} onClick={() => !fetching && retry()}>{fetching ? "Tentando…" : "Tentar de novo"}</button>
            </div>
          ) : (
            fetching && <p className="hint" role="status">Carregando…</p>
          )}
          {saved.length > 0 ? (
            <ul className="saved">
              {saved.map((s) => (
                <li key={s.id}>
                  <button type="button" className="saved-load" data-id={s.id} onClick={() => load(s)}>
                    <span>{s.chords.flatMap((id) => chordFromId(id) ?? []).map((c) => chordText(c, prefs)).join(" · ")}</span>
                    <small>{s.key ? keyName(s.key, prefs) : "Tom automático"}{s.capo ? ` · capo na casa ${s.capo}` : ""}</small>
                    {s.pending && <small>{!s.rejected ? "Só neste aparelho, ainda não enviada" : s.chords.length > 128 ? "Não foi para a conta: passa de 128 acordes" : "Não foi para a conta: o servidor recusou"}</small>}
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => remove(s)} aria-label={`Excluir ${s.name}`}>Excluir</button>
                </li>
              ))}
            </ul>
          ) : (
            !fetching && !listError && <p className="hint">Nada salvo ainda. Monte um caminho e use “Salvar”.</p>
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
                    <button type="button" aria-current={i === trail.length - 1 ? "step" : undefined} aria-label={`Voltar para ${chordText(c, prefs)}`} onClick={() => setSteps(steps.slice(0, i + 1))}>
                      <ChordName chord={c} prefs={prefs} />
                    </button>
                  </li>
                ))}
              </ol>
              <div className="trail-actions">
                <button type="button" className="btn btn-quiet" onClick={back}>Voltar</button>
                <button type="button" className="btn btn-quiet" onClick={() => flash("trail", playSequence(trail, steps.map((_, i) => soundAt(steps, i))))}>Ouvir caminho</button>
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

