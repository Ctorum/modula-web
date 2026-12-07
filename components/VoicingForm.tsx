"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ApiError, errorMessage, request } from "@/lib/api";
import { playNotes } from "@/lib/audio";
import { useExpired, useSession, VOICING_DRAFT } from "@/lib/session";
import { usePrefs } from "@/lib/storage";
import { chordFromId, chordId, chordPcs, chordText, type Chord } from "@/lib/theory/chord";
import { emptyFrets, shapeMidi, TUNING } from "@/lib/theory/fretboard";
import { mod, noteName } from "@/lib/theory/names";
import { ChordInput } from "./ChordInput";
import { ChordName } from "./ChordName";
import { Fretboard, ROWS } from "./Fretboard";
import { InstrumentToggle } from "./InstrumentToggle";
import { Keyboard } from "./Keyboard";
import "./account.css";

type Submission = { id: string; chord_id: string; instrument: "piano" | "guitar"; positions: (number | null)[]; name: string; status: "pending" | "approved" | "rejected"; review_note: string };

const STATUS = { pending: "Em revisão", approved: "Aprovada", rejected: "Recusada" };

const describe = (s: Submission) =>
  s.instrument === "guitar" ? `Violão: ${s.positions.map((f) => f ?? "×").join(" ")}` : `Piano: ${s.positions.length} notas`;

type Draft = { chord?: string; frets?: (number | null)[]; keys?: number[]; view?: number; name?: string };

function readDraft(): Draft {
  try {
    return JSON.parse(sessionStorage.getItem(VOICING_DRAFT) ?? "{}");
  } catch {
    return {};
  }
}

const focusOnMount = (el: HTMLElement | null) => el?.focus();

const failure = (error: unknown, byStatus?: Record<number, string>) =>
  error instanceof ApiError && error.status === 401 ? "" : errorMessage(error, byStatus);

function problem(chord: Chord, guitar: boolean, midis: number[]) {
  const bass = mod(chord.bass ?? chord.root);
  const allowed = new Set([...chordPcs(chord).map((p) => mod(p)), bass]);
  if (midis.length < 3) return "Marque pelo menos três notas.";
  if (midis.some((m) => !allowed.has(mod(m)))) return "Há nota que não pertence a esse acorde.";
  if ((guitar || bass !== chord.root) && mod(midis[0]) !== bass) return "A nota mais grave precisa ser o baixo do acorde.";
  if (!guitar && midis.length > 10) return "No máximo dez notas.";
  return "";
}

export function VoicingForm() {
  const session = useSession();
  const [prefs] = usePrefs();
  const guitar = prefs.instrument === "guitar";
  const expired = useExpired();
  const [draft] = useState(readDraft);
  const [chord, setChord] = useState(() => (draft.chord ? chordFromId(draft.chord) : null));
  const [frets, setFrets] = useState(() => draft.frets ?? emptyFrets());
  const [keys, setKeys] = useState(draft.keys ?? []);
  const [view, setView] = useState(draft.view ?? 1);
  const [name, setName] = useState(draft.name ?? "");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState("");
  const [mine, setMine] = useState<Submission[]>([]);
  const status = useRef<HTMLParagraphElement>(null);
  const token = session?.token;

  const midis = guitar ? shapeMidi({ frets, base: view, barre: null }).sort((a, b) => a - b) : [...keys].sort((a, b) => a - b);
  const issue = chord ? problem(chord, guitar, midis) : "Escolha o acorde.";

  const load = useCallback(() => request<Submission[]>("/voicings/mine").then(setMine), []);

  useEffect(() => {
    if (token) void load().catch((e) => setNotice(failure(e)));
  }, [token, load]);

  useEffect(() => {
    if (chord) sessionStorage.setItem(VOICING_DRAFT, JSON.stringify({ chord: chordId(chord), frets, keys, view, name }));
  }, [chord, frets, keys, view, name]);

  if (session === undefined) return null;
  if (!session) {
    return expired ? (
      <p ref={focusOnMount} tabIndex={-1}>Sua sessão expirou. <Link href="/entrar">Entre de novo</Link> para continuar: o acorde, as notas e o nome ficam guardados.</p>
    ) : (
      <p>Para cadastrar uma forma, <Link href="/entrar">entre na sua conta</Link>.</p>
    );
  }

  const say = (text: string) => {
    flushSync(() => setNotice(text));
    status.current?.focus();
  };

  const subject = (s: Submission) => {
    const c = chordFromId(s.chord_id);
    return `forma${s.name ? ` “${s.name}”` : ""} de ${c ? chordText(c, prefs) : s.chord_id} para ${s.instrument === "guitar" ? "violão" : "piano"}`;
  };

  const clear = () => (setFrets(emptyFrets()), setKeys([]), setName(""));

  const clickCell = (string: number, fret: number) => {
    const next = [...frets];
    next[string] = frets[string] === fret ? null : fret;
    setFrets(next);
    setNotice("");
    if (next[string] !== null) playNotes([TUNING[string] + fret], 1.4);
  };

  const clickKey = (m: number) => {
    setKeys(keys.includes(m) ? keys.filter((x) => x !== m) : [...keys, m]);
    setNotice("");
    if (!keys.includes(m)) playNotes([m], 1.4);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chord || issue || busy) return;
    setBusy(true);
    setNotice("");
    try {
      await request("/voicings", { method: "POST", body: { chord_id: chordId(chord), instrument: prefs.instrument, positions: guitar ? frets : midis, name } });
      clear();
      say("Forma enviada para revisão.");
      await load();
    } catch (err) {
      say(failure(err, { 409: "Essa forma já está cadastrada.", 429: "Você tem muitas formas aguardando revisão." }));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s: Submission) => {
    if (removing || !confirm(`Excluir a ${subject(s)}?`)) return;
    setRemoving(s.id);
    setNotice("");
    try {
      await request(`/voicings/${s.id}`, { method: "DELETE" });
      say(`A ${subject(s)} foi excluída.`);
      await load();
    } catch (err) {
      say(failure(err, { 404: "Essa forma já foi aprovada ou excluída." }));
    } finally {
      setRemoving("");
    }
  };

  return (
    <>
      <ChordInput prefs={prefs} onSubmit={(c) => (setChord(c), setNotice(""))} />
      <InstrumentToggle />

      {chord && (
        <form className="form" onSubmit={submit}>
          <p className="voicing-chord">
            <ChordName chord={chord} prefs={prefs} />
            <small>{[...new Set(chordPcs(chord).map((p) => noteName(p, prefs)))].join(" ")}</small>
          </p>
          {guitar ? (
            <>
              <Fretboard frets={frets} base={view} onCell={clickCell} prefs={prefs} />
              <div className="d-view" role="group" aria-label="Casas visíveis">
                <button type="button" className="btn btn-quiet" disabled={view <= 1} onClick={() => setView(view - 1)}>Casas anteriores</button>
                <span>{view} a {view + ROWS - 1}</span>
                <button type="button" className="btn btn-quiet" disabled={view >= 10} onClick={() => setView(view + 1)}>Próximas casas</button>
              </div>
            </>
          ) : (
            <Keyboard midis={keys} entering={[]} leaving={[]} onKey={clickKey} prefs={prefs} />
          )}
          <label>
            <span className="label">Nome da forma (opcional)</span>
            <input type="text" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          </label>
          <p className="hint" aria-live="polite">{issue}</p>
          <div className="d-tools">
            <button type="button" className="btn btn-quiet" disabled={!midis.length} onClick={() => playNotes(midis, 2, guitar ? 0.05 : 0.02)}>Ouvir</button>
            <button type="button" className="btn btn-quiet" disabled={!midis.length} onClick={clear}>Limpar</button>
            <button type="submit" className="btn btn-primary" aria-disabled={!!issue || busy}>{busy ? "Enviando…" : "Enviar para revisão"}</button>
          </div>
        </form>
      )}

      <p ref={status} role="status" tabIndex={-1}>{notice}</p>

      {mine.length > 0 && (
        <section aria-labelledby="mine">
          <h2 id="mine">Seus envios</h2>
          <ul className="submissions">
            {mine.map((s) => {
              const c = chordFromId(s.chord_id);
              return (
                <li key={s.id}>
                  {c && <ChordName chord={c} prefs={prefs} />}
                  <span>
                    {STATUS[s.status]}
                    <small>{[s.name, describe(s), s.review_note].filter(Boolean).join(" · ")}</small>
                  </span>
                  {s.status !== "approved" && (
                    <button type="button" className="btn btn-quiet" aria-label={`${removing === s.id ? "Excluindo" : "Excluir"} ${subject(s)}`} aria-disabled={removing === s.id} onClick={() => remove(s)}>
                      {removing === s.id ? "Excluindo…" : "Excluir"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
