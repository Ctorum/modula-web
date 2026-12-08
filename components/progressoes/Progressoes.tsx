"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { InstrumentToggle } from "@/components/InstrumentToggle";
import { errorMessage } from "@/lib/api";
import { useExpired, useSession } from "@/lib/session";
import { openInExplorer, progressionsApi, usePrefs, type Outcome, type PublicProgression, type Saved } from "@/lib/storage";
import { useCatalog } from "@/lib/useCatalog";
import { useProgressions } from "@/lib/useProgressions";
import { Editor } from "./Editor";
import { Entry } from "./Entry";
import { FavoriteToggle } from "../favoritos/FavoriteToggle";
import "../account.css";
import "./progressoes.css";

const OUTCOMES: Record<Outcome, string> = {
  saved: "Progressão salva.",
  pending: "Salva neste aparelho. Vai para a conta quando a conexão voltar.",
  rejected: "Salva só neste aparelho: o servidor recusou.",
  full: "Salva só neste aparelho: a conta chegou ao limite de 200 progressões.",
  expired: "Sua sessão expirou. A progressão fica neste aparelho até você entrar de novo.",
};
const PAGE = 20;

const focusEntry = (id: string, selector = "") => document.querySelector<HTMLElement>(`.prog[data-id="${id}"] ${selector}`)?.focus();

const subscribeOnline = (cb: () => void) => {
  addEventListener("online", cb);
  addEventListener("offline", cb);
  return () => (removeEventListener("online", cb), removeEventListener("offline", cb));
};

export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

export function useToast() {
  const [toast, setToast] = useState<{ msg: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  useLayoutEffect(() => () => setToast(null), []);
  return [toast?.msg ?? "", (msg: string) => setToast({ msg })] as const;
}

export const authorName = (author?: string) => (!author?.trim() || author.includes("@") ? "Sem nome" : author);

function useOpen() {
  const router = useRouter();
  return (item: Saved) => {
    openInExplorer(item);
    router.push("/");
  };
}

function Mine() {
  const [prefs] = usePrefs();
  const { userId, items, fetching, error, retry, refresh } = useProgressions();
  const [editing, setEditing] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<Saved | null>(null);
  const [message, say] = useToast();
  const busy = useRef(false);
  const open = useOpen();
  useLayoutEffect(() => () => setEditing(null), []);

  const close = (id: string) => {
    flushSync(() => setEditing(null));
    focusEntry(id, "[data-edit]");
  };

  const save = async (before: Saved, next: Saved) => {
    try {
      const outcome = await progressionsApi.update(next);
      refresh();
      const visibilityHeld = outcome !== "saved" && !!before.public !== !!next.public;
      say(`${outcome === "saved" ? "Progressão atualizada." : OUTCOMES[outcome]}${visibilityHeld ? ` Na conta, ela continua ${before.public ? "pública" : "privada"} por enquanto.` : ""}`);
      close(next.id);
    } catch (e) {
      say(errorMessage(e));
    }
  };

  const remove = async (item: Saved) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await progressionsApi.remove(item.id);
      refresh();
      say("");
      setDeleted(item);
    } catch (e) {
      say(errorMessage(e));
    }
    busy.current = false;
  };

  const restore = async (item: Saved) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const outcome = await progressionsApi.restore(item);
      flushSync(() => {
        refresh();
        setDeleted(null);
      });
      focusEntry(item.id);
      if (outcome !== "saved") say(OUTCOMES[outcome]);
    } catch (e) {
      say(errorMessage(e));
    }
    busy.current = false;
  };

  const loading = userId === undefined || fetching;

  return (
    <section aria-labelledby="progs-mine" className="progs-view">
      <h2 id="progs-mine" className="sr">Minhas progressões</h2>
      {userId === "" && (
        <p className="progs-lead">Estas ficam só neste aparelho. <Link href="/entrar">Entre na sua conta</Link> para levar a outros aparelhos, publicar e favoritar.</p>
      )}
      {error && userId ? (
        <div className="saved-note">
          <p role="alert">Não deu para carregar sua conta. {error}{items.length ? " Mostrando o que está neste aparelho." : ""}</p>
          <button type="button" className="btn btn-quiet" aria-disabled={fetching} onClick={() => !fetching && retry()}>{fetching ? "Tentando…" : "Tentar de novo"}</button>
        </div>
      ) : (
        loading && <p className="progs-lead" role="status">Carregando…</p>
      )}
      {items.length > 0 ? (
        <ul className="progs-list">
          {items.map((s) => (
            <li key={s.id}>
              {editing === s.id ? (
                <Editor item={s} prefs={prefs} onSave={(next) => save(s, next)} onCancel={() => close(s.id)} />
              ) : (
                <Entry
                  item={s}
                  prefs={prefs}
                  author="Você"
                  visibility={!userId ? "Só neste aparelho" : s.public ? "Pública" : "Privada"}
                  note={!s.pending ? undefined : !s.rejected ? "Só neste aparelho, ainda não enviada" : s.rejected === "limit" ? "Não foi para a conta: limite de 200 progressões" : s.chords.length > 128 ? "Não foi para a conta: passa de 128 acordes" : "Não foi para a conta: o servidor recusou"}
                >
                  {userId && <FavoriteToggle target={{ kind: "progression", progression_id: s.id }} what={s.name} blocked={s.pending ? "Dá para favoritar depois que for enviada à conta." : undefined} />}
                  <button type="button" className="btn btn-quiet" onClick={() => open(s)}>Abrir no explorador</button>
                  <button type="button" className="btn btn-quiet" data-edit onClick={() => setEditing(s.id)} aria-label={`Editar ${s.name}`}>Editar</button>
                  <button type="button" className="btn btn-quiet prog-delete" onClick={() => remove(s)} aria-label={`Excluir ${s.name}`}>Excluir</button>
                </Entry>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !loading && !error && (
          <div className="progs-empty">
            <p>Nada salvo ainda. Monte um caminho de acordes e use “Salvar”.</p>
            <Link href="/" className="btn btn-primary">Explorar acordes</Link>
          </div>
        )
      )}
      <div className="toast-zone progs-toasts">
        <div role="status">{message && <div className="toast"><span>{message}</span></div>}</div>
        {deleted && (deleted.owner ?? "") === userId && (
          <div className="toast">
            <span id="undo-msg">Progressão excluída.</span>
            <button key={deleted.id} type="button" className="btn btn-quiet" autoFocus aria-describedby="undo-msg" onClick={() => restore(deleted)}>Desfazer</button>
            <button type="button" className="btn btn-quiet" onClick={() => setDeleted(null)}>Fechar</button>
          </div>
        )}
      </div>
    </section>
  );
}

function Others() {
  const [prefs] = usePrefs();
  const session = useSession();
  const expired = useExpired();
  const userId = session?.user.id;
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<{ key: string; items: PublicProgression[]; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string[]>([]);
  const [message, say] = useToast();
  const busy = useRef(false);
  const open = useOpen();
  const key = `${userId}:${offset}`;
  const shown = page?.key === key ? page : null;
  useLayoutEffect(() => () => setCopied([]), []);

  useEffect(() => {
    if (!userId) return;
    let stale = false;
    void (async () => {
      await null;
      if (stale) return;
      setLoading(true);
      try {
        const result = await progressionsApi.listPublic(offset);
        if (stale) return;
        if (!result.items.length && offset > 0) return setOffset(0);
        setPage({ ...result, key: `${userId}:${offset}` });
        setError("");
      } catch (e) {
        if (stale) return;
        setError(errorMessage(e));
      }
      setLoading(false);
    })();
    return () => {
      stale = true;
    };
  }, [userId, offset, attempt]);

  useEffect(() => {
    const retry = () => setAttempt((n) => n + 1);
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, []);

  const copy = async ({ id, name, chords, forms, key: tone, capo }: PublicProgression) => {
    if (busy.current || copied.includes(id)) return;
    busy.current = true;
    try {
      const outcome = await progressionsApi.save({ name, chords, forms, key: tone, capo, public: false });
      setCopied((c) => [...c, id]);
      say(outcome === "saved" ? "Cópia salva em Minhas, como privada." : OUTCOMES[outcome]);
    } catch (e) {
      say(errorMessage(e));
    }
    busy.current = false;
  };

  const turn = (to: number) => {
    flushSync(() => {
      setOffset(to);
      setError("");
      setLoading(true);
    });
    document.getElementById("progs-title")?.focus();
  };

  if (session === undefined) return <p className="progs-lead" role="status">Carregando…</p>;

  if (!session) {
    return (
      <div className="progs-empty">
        <p>{expired ? "Sua sessão expirou. " : ""}Entre na sua conta para ver as progressões que outras pessoas publicaram.</p>
        <Link href="/entrar" className="btn btn-primary">Entrar</Link>
      </div>
    );
  }

  return (
    <section aria-labelledby="progs-others" className="progs-view">
      <h2 id="progs-others" className="sr">Progressões de outras pessoas</h2>
      {error ? (
        <div className="saved-note">
          <p role="alert">Não deu para carregar as progressões. {error}</p>
          <button type="button" className="btn btn-quiet" aria-disabled={loading} onClick={() => !loading && setAttempt((n) => n + 1)}>{loading ? "Tentando…" : "Tentar de novo"}</button>
        </div>
      ) : (
        !shown && <p className="progs-lead" role="status">Carregando…</p>
      )}
      {shown && shown.items.length > 0 && (
        <ul className="progs-list">
          {shown.items.map((s) => (
            <li key={s.id}>
              <Entry item={s} prefs={prefs} author={authorName(s.author)} visibility="Pública">
                <FavoriteToggle target={{ kind: "progression", progression_id: s.id }} what={s.name} />
                <button type="button" className="btn btn-quiet" onClick={() => open(s)}>Abrir no explorador</button>
                <button type="button" className="btn btn-quiet" aria-disabled={copied.includes(s.id)} onClick={() => copy(s)}>{copied.includes(s.id) ? "Salva em Minhas" : "Salvar cópia"}</button>
              </Entry>
            </li>
          ))}
        </ul>
      )}
      {shown && !shown.items.length && !error && (
        <div className="progs-empty">
          <p>Ninguém publicou uma progressão ainda. Para publicar uma sua, edite-a em Minhas e escolha “Pública”.</p>
        </div>
      )}
      {(offset > 0 || (shown && shown.total > PAGE)) && (
        <nav className="progs-pages" aria-label="Páginas">
          <button type="button" className="btn btn-quiet" disabled={offset === 0} onClick={() => turn(Math.max(0, offset - PAGE))}>Anteriores</button>
          <span>{shown ? `${offset + 1}–${offset + shown.items.length} de ${shown.total}` : ""}</span>
          <button type="button" className="btn btn-quiet" disabled={!shown || offset + PAGE >= shown.total} onClick={() => turn(offset + PAGE)}>Próximas</button>
        </nav>
      )}
      <div className="toast-zone progs-toasts" role="status">{message && <div className="toast"><span>{message}</span></div>}</div>
    </section>
  );
}

export function Progressoes() {
  const [view, setView] = useState<"mine" | "others">("mine");
  const online = useOnline();
  useCatalog();

  return (
    <main className="progs">
      <h1 id="progs-title" tabIndex={-1}>Progressões</h1>
      <div className="progs-bar">
        <div className="seg" role="group" aria-label="Quais progressões">
          <button type="button" aria-pressed={view === "mine"} onClick={() => setView("mine")}>Minhas</button>
          <button type="button" aria-pressed={view === "others"} onClick={() => setView("others")}>De outras pessoas</button>
        </div>
        <InstrumentToggle />
      </div>
      {!online && <p className="progs-lead" role="status">Sem conexão. As suas continuam aqui; as de outras pessoas precisam de internet.</p>}
      <Activity mode={view === "mine" ? "visible" : "hidden"}><Mine /></Activity>
      <Activity mode={view === "others" ? "visible" : "hidden"}><Others /></Activity>
    </main>
  );
}
