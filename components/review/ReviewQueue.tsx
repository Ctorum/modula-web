"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChordName } from "@/components/ChordName";
import { Fretboard } from "@/components/Fretboard";
import { Keyboard } from "@/components/Keyboard";
import { ApiError, errorMessage, request } from "@/lib/api";
import { playNotes } from "@/lib/audio";
import { useSession } from "@/lib/session";
import { usePrefs, useStored } from "@/lib/storage";
import { chordFromId, chordPcs, chordText } from "@/lib/theory/chord";
import { shapeMidi } from "@/lib/theory/fretboard";
import { mod, noteName, type Prefs } from "@/lib/theory/names";
import { reloadCatalog } from "@/lib/useCatalog";

type Status = "pending" | "approved" | "rejected";
type Instrument = "piano" | "guitar";
type Item = {
  id: string;
  chord_id: string;
  instrument: Instrument;
  positions: (number | null)[];
  name: string;
  status: Status;
  review_note: string;
  reviewed_at: string | null;
  created_at: string;
  submitted_by: string;
};
type Page = { key: string; filter: string; items: Item[]; total: number; error: string };
type Decision = { id: string; previous: Status; previousNote: string; typed: string; label: string; index: number };

const PAGE_SIZE = 25;
const STATUSES = { pending: "Pendentes", approved: "Aprovadas", rejected: "Recusadas" };
const INSTRUMENTS = { "": "Todos", piano: "Piano", guitar: "Violão" };
const EMPTY = {
  pending: "Nada aguardando revisão. Os novos envios aparecem aqui, do mais antigo para o mais recente.",
  approved: "Nenhuma forma aprovada com este filtro.",
  rejected: "Nenhuma forma recusada com este filtro.",
};
const FORBIDDEN = "Sua conta não tem permissão de revisão.";
const REVIEW_PREFS = { shortcuts: true };

const date = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const author = (item: Item) => item.submitted_by || "Biblioteca original";

const midisOf = (item: Item) =>
  item.instrument === "guitar" ? shapeMidi({ frets: item.positions, base: 1, barre: null }) : (item.positions as number[]);

const positionsText = (item: Item, prefs: Prefs) =>
  item.instrument === "guitar"
    ? item.positions.map((f) => f ?? "×").join(" ")
    : (item.positions as number[]).map((m) => `${noteName(m, prefs)}${Math.floor(m / 12) - 1}`).join(" ");

const noteNames = (pcs: number[], prefs: Prefs) => [...new Set(pcs.map((p) => mod(p)))].map((p) => noteName(p, prefs)).join(" ");

function Name({ id, prefs }: { id: string; prefs: Prefs }) {
  const chord = chordFromId(id);
  return chord ? <ChordName chord={chord} prefs={prefs} /> : <span>{id}</span>;
}

function Diagram({ item, prefs }: { item: Item; prefs: Prefs }) {
  if (item.instrument === "piano") return <Keyboard midis={item.positions as number[]} entering={[]} leaving={[]} prefs={prefs} />;
  const played = item.positions.filter((f): f is number => f != null);
  const base = Math.max(...played) <= 4 ? 1 : Math.min(...played.filter((f) => f > 0));
  return <Fretboard frets={item.positions} base={base} prefs={prefs} />;
}

export function ReviewQueue() {
  const session = useSession();
  const [prefs] = usePrefs();
  const [status, setStatus] = useState<Status>("pending");
  const [instrument, setInstrument] = useState<Instrument | "">("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(0);
  const [tick, setTick] = useState(0);
  const [data, setData] = useState<Page>();
  const [draft, setDraft] = useState({ id: "", text: "" });
  const [last, setLast] = useState<Decision>();
  const [busy, setBusy] = useState(false);
  const [{ shortcuts }, setReviewPrefs] = useStored("modula:review", REVIEW_PREFS);
  const [notice, setNotice] = useState({ text: "", failed: false });
  const main = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const stand = useRef<HTMLElement>(null);
  const noteField = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);

  const token = session?.token;
  const allowed = session?.user.role === "reviewer";
  const filter = `${status}|${instrument}|${page}`;
  const key = `${filter}|${tick}`;

  useEffect(() => {
    if (!allowed) return;
    let live = true;
    const query = new URLSearchParams({ status, limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE) });
    if (instrument) query.set("instrument", instrument);
    request<{ items: Item[]; total: number }>(`/review/voicings?${query}`).then(
      ({ items, total }) => {
        if (!live) return;
        if (!items.length && page && total) return setPage(Math.ceil(total / PAGE_SIZE) - 1);
        setData({ key, filter, items, total, error: "" });
        if (shortcuts && document.activeElement === document.body) main.current?.focus({ preventScroll: true });
      },
      (e) => {
        if (live) setData({ key, filter, items: [], total: 0, error: errorMessage(e, { 403: FORBIDDEN }) });
      },
    );
    return () => {
      live = false;
    };
  }, [allowed, token, status, instrument, page, filter, key, shortcuts]);

  if (session === undefined) return <main className="sheet" aria-busy="true" />;
  if (!session || !allowed) {
    return (
      <main className="sheet rv-gate">
        <h1>Revisão de formas</h1>
        {session ? (
          <>
            <p className="doc-lead">{FORBIDDEN} Você entrou como {session.user.email}.</p>
            <p><Link href="/">Voltar a explorar acordes</Link></p>
          </>
        ) : (
          <>
            <p className="doc-lead">Entre com uma conta de revisão para aprovar ou recusar formas.</p>
            <Link href="/entrar" className="btn btn-primary rv-enter">Entrar</Link>
          </>
        )}
      </main>
    );
  }

  const view = data?.filter === filter ? data : undefined;
  const items = view?.items ?? [];
  const index = Math.max(0, Math.min(selected, items.length - 1));
  const item = items[index] as Item | undefined;
  const chord = item && chordFromId(item.chord_id);
  const note = item && draft.id === item.id ? draft.text : "";
  const total = view?.total ?? 0;
  const pages = Math.ceil(total / PAGE_SIZE);

  const send = async (id: string, to: Status, text: string | undefined, label: string, done: () => void) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setNotice({ text: "", failed: false });
    try {
      await request(`/review/voicings/${id}`, { method: "PATCH", body: { status: to, note: text } });
      done();
      setTick((t) => t + 1);
      void reloadCatalog().catch(() => {});
    } catch (e) {
      const known: Record<number, string> = {
        403: FORBIDDEN,
        404: `A forma de ${label} não existe mais.`,
        409: `Já existe uma forma de ${label} idêntica ativa. Esta não pode voltar a ficar ativa.`,
      };
      const code = e instanceof ApiError ? e.status : -1;
      setNotice({ text: known[code] ?? `A decisão sobre ${label} não foi salva. ${errorMessage(e)}`, failed: true });
      if (code === 404 || code === 409) {
        setLast((d) => (d?.id === id ? undefined : d));
        setTick((t) => t + 1);
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const undo = () => {
    if (!last) return;
    void send(last.id, last.previous, last.previousNote, last.label, () => {
      main.current?.focus({ preventScroll: true });
      setLast(undefined);
      setSelected(last.index);
      setDraft({ id: last.id, text: last.typed });
      setNotice({ text: `Decisão sobre ${last.label} desfeita.`, failed: false });
    });
  };

  const leave = () => {
    setLast(undefined);
    setSelected(0);
    setNotice({ text: "", failed: false });
  };
  const restart = () => (leave(), setPage(0));
  const goToPage = (n: number) => (leave(), setPage(n), main.current?.focus({ preventScroll: true }));

  const pick = (i: number) => {
    setSelected(i);
    setNotice({ text: "", failed: false });
    const above = (stand.current?.getBoundingClientRect().top ?? 0) < 0;
    stand.current?.scrollIntoView({ block: above ? "start" : "nearest" });
  };

  const move = (step: number) => {
    const next = Math.max(0, Math.min(items.length - 1, index + step));
    setSelected(next);
    setNotice({ text: "", failed: false });
    list.current?.querySelectorAll("button")[next]?.focus();
  };

  const play = () => {
    if (item) playNotes(midisOf(item), 2, item.instrument === "guitar" ? 0.05 : 0.02, item.instrument);
  };

  const decide = (to: "approved" | "rejected") => {
    if (!item || item.status === to) return;
    const label = chord ? chordText(chord, prefs) : item.chord_id;
    const verb = to === "approved" ? "aprovada" : item.status === "approved" ? "revogada" : "recusada";
    const decision = { id: item.id, previous: item.status, previousNote: item.review_note, typed: note, label, index };
    void send(item.id, to, note.trim() ? note : undefined, label, () => {
      setData((page) => page && { ...page, items: page.items.filter((x) => x.id !== item.id), total: page.total - 1 });
      setLast(decision);
      setNotice({ text: `Forma de ${label} ${verb}.`, failed: false });
    });
  };

  const shortcut = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as HTMLElement).matches("textarea, select")) {
      if (e.key === "Escape") main.current?.focus({ preventScroll: true });
      return;
    }
    if (!shortcuts) return;
    const letter = e.key.toLowerCase();
    const action = {
      j: () => move(1),
      k: () => move(-1),
      o: play,
      a: () => decide("approved"),
      r: () => decide("rejected"),
      n: () => noteField.current?.focus(),
    }[letter];
    if (!action || (e.repeat && letter !== "j" && letter !== "k")) return;
    e.preventDefault();
    action();
  };

  return (
    <main className="rv" ref={main} tabIndex={-1} onKeyDown={shortcut}>
      <div className="rv-head">
        <h1>Revisão de formas</h1>
        <div className="seg" role="group" aria-label="Situação">
          {(Object.keys(STATUSES) as Status[]).map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => (setStatus(s), restart())}>{STATUSES[s]}</button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Instrumento">
          {(Object.keys(INSTRUMENTS) as (Instrument | "")[]).map((i) => (
            <button key={i} type="button" aria-pressed={instrument === i} onClick={() => (setInstrument(i), restart())}>{INSTRUMENTS[i]}</button>
          ))}
        </div>
      </div>
      <div className="rv-keys">
        <label>
          <input type="checkbox" checked={shortcuts} onChange={(e) => setReviewPrefs({ shortcuts: e.target.checked })} />
          Atalhos de teclado
        </label>
        {shortcuts && (
          <p className="kbd-hint">
          <kbd>J</kbd> próxima <kbd>K</kbd> anterior <kbd>O</kbd> ouvir <kbd>A</kbd> aprovar <kbd>R</kbd> recusar ou revogar <kbd>N</kbd> nota <kbd>Esc</kbd> sai da nota
        </p>
        )}
      </div>

      <div className="rv-bench">
        <section className="rv-queue" aria-label="Fila" aria-busy={data?.key !== key}>
          {!view && (
            <>
              <p className="sr" role="status">Carregando formas</p>
              <div className="rv-skeleton" aria-hidden="true"><i /><i /><i /><i /></div>
            </>
          )}
          {view?.error && (
            <div role="alert">
              <p className="hint hint-err">{view.error}</p>
              <button type="button" className="btn btn-quiet" onClick={() => (main.current?.focus({ preventScroll: true }), setTick((t) => t + 1))}>Tentar de novo</button>
            </div>
          )}
          {view && !view.error && !view.items.length && <p className="rv-empty">{EMPTY[status]}</p>}
          {items.length > 0 && (
            <>
              <p className="hint">
                {page * PAGE_SIZE + 1} a {page * PAGE_SIZE + items.length} de {total}, mais antigas primeiro
              </p>
              <ol className="rv-list" ref={list}>
                {items.map((x, i) => (
                  <li key={x.id}>
                    <button type="button" aria-current={i === index || undefined} onClick={() => pick(i)}>
                      <Name id={x.chord_id} prefs={prefs} />
                      <span>
                        <span>{INSTRUMENTS[x.instrument]} · {positionsText(x, prefs)}</span>
                        <small>{author(x)} · {date(x.created_at)}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
          {pages > 1 && (
            <nav className="rv-pager" aria-label="Páginas">
              <button type="button" className="btn btn-quiet" disabled={page === 0} onClick={() => goToPage(page - 1)}>Anterior</button>
              <select aria-label="Página" value={page} onChange={(e) => goToPage(+e.target.value)}>
                {Array.from({ length: pages }, (_, n) => <option key={n} value={n}>Página {n + 1} de {pages}</option>)}
              </select>
              <button type="button" className="btn btn-quiet" disabled={page >= pages - 1} onClick={() => goToPage(page + 1)}>Próxima</button>
            </nav>
          )}
        </section>

        <section className="rv-stand" ref={stand} aria-label="Forma selecionada">
          {item && (
            <>
              <header className="rv-title">
                <h2><Name id={item.chord_id} prefs={prefs} /></h2>
                <p>{[INSTRUMENTS[item.instrument], item.name].filter(Boolean).join(" · ")}</p>
              </header>
              <div className="rv-sight">
                <Diagram item={item} prefs={prefs} />
                <dl className="rv-facts">
                  {chord && (
                    <>
                      <dt>Notas do acorde</dt>
                      <dd>{noteNames([...chordPcs(chord), chord.bass ?? chord.root], prefs)}</dd>
                    </>
                  )}
                  <dt>Esta forma, da grave à aguda</dt>
                  <dd>{midisOf(item).sort((a, b) => a - b).map((m) => noteName(m, prefs)).join(" ")}</dd>
                  <dt>{item.instrument === "guitar" ? "Casas, da 6ª à 1ª corda" : "Teclas"}</dt>
                  <dd>{positionsText(item, prefs)}</dd>
                  <dt>Enviada por</dt>
                  <dd>{author(item)}, em {date(item.created_at)}</dd>
                  {item.reviewed_at && (
                    <>
                      <dt>{item.status === "approved" ? "Aprovada em" : "Recusada em"}</dt>
                      <dd>{date(item.reviewed_at)}</dd>
                    </>
                  )}
                  {item.review_note && (
                    <>
                      <dt>Nota da revisão</dt>
                      <dd>{item.review_note}</dd>
                    </>
                  )}
                </dl>
              </div>
              <label>
                <span className="label">Nota para quem enviou (opcional)</span>
                <textarea ref={noteField} rows={2} maxLength={300} value={note} onChange={(e) => setDraft({ id: item.id, text: e.target.value })} />
              </label>
            </>
          )}
          <div className="rv-actions">
            <div className="rv-notice">
              <p className={`hint${notice.failed ? " hint-err" : ""}`} role="status">{notice.text}</p>
              {last && (
                <button key={last.id} type="button" className="btn rv-undo" aria-label={`Desfazer decisão sobre ${last.label}`} aria-disabled={busy} autoFocus onClick={undo}>
                  Desfazer
                </button>
              )}
            </div>
            {item && (
              <div className="rv-buttons">
                <button type="button" className="btn rv-hear" onClick={play}>
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
                  Ouvir
                </button>
                {item.status !== "rejected" && (
                  <button type="button" className="btn rv-reject" aria-disabled={busy} onClick={() => decide("rejected")}>
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    {item.status === "approved" ? "Revogar" : "Recusar"}
                  </button>
                )}
                {item.status !== "approved" && (
                  <button type="button" className="btn btn-primary" aria-disabled={busy} onClick={() => decide("approved")}>
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m3 8.5 3.5 3.5L13 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Aprovar
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
