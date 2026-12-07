"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChordName } from "@/components/ChordName";
import { Fretboard } from "@/components/Fretboard";
import { InstrumentToggle } from "@/components/InstrumentToggle";
import { Keyboard } from "@/components/Keyboard";
import { Entry } from "@/components/progressoes/Entry";
import { authorName, useOnline, useToast } from "@/components/progressoes/Progressoes";
import { errorMessage } from "@/lib/api";
import { playNotes } from "@/lib/audio";
import { libraryApi, loadLibrary, useLibrary, type Favorite, type Folder, type NewFavorite } from "@/lib/library";
import { useExpired } from "@/lib/session";
import { openInExplorer, readPrefs, usePrefs, type Saved } from "@/lib/storage";
import { chordFromId, chordText } from "@/lib/theory/chord";
import { shapeFrom, shapeMidi } from "@/lib/theory/fretboard";
import { noteName, type Prefs } from "@/lib/theory/names";
import { useCatalog } from "@/lib/useCatalog";
import { FAVORITE_ERRORS, FolderSelect } from "./FavoriteToggle";
import "../progressoes/progressoes.css";
import "./favoritos.css";

const ALL = "all";
const NONE = "";
const FOLDER_ERRORS = { 400: "Use de 1 a 60 caracteres.", 404: "Essa pasta não existe mais.", 409: "Já existe uma pasta com esse nome.", 422: "Você chegou ao limite de pastas." };

type ChordFavorite = Extract<Favorite, { kind: "chord" }>;
type ProgressionFavorite = Extract<Favorite, { kind: "progression" }>;

const restoreBody = (f: Favorite): NewFavorite =>
  f.kind === "chord"
    ? { kind: "chord", chord_id: f.chord_id, instrument: f.instrument, positions: f.positions, capo: f.capo }
    : { kind: "progression", progression_id: f.progression_id };

const focus = (selector: string) => document.querySelector<HTMLElement>(`.favs ${selector}`)?.focus();

function NameForm({ initial, action, onSubmit, onCancel }: { initial: string; action: string; onSubmit: (name: string) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) return setError(FOLDER_ERRORS[400]);
    setBusy(true);
    try {
      await onSubmit(name.trim());
    } catch (e) {
      setError(errorMessage(e, FOLDER_ERRORS));
      setBusy(false);
    }
  };

  return (
    <form className="favs-name form" onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <label>
        <span className="label">Nome da pasta</span>
        <input type="text" value={name} maxLength={60} autoFocus aria-invalid={!!error} onChange={(e) => (setName(e.target.value), setError(""))} />
      </label>
      {error && <p className="hint hint-err" role="alert">{error}</p>}
      <div className="prog-actions">
        <button type="submit" className="btn btn-primary" aria-disabled={busy}>{busy ? "Salvando…" : action}</button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

type RowProps = { prefs: Prefs; folders: Folder[]; onMove: (folder: string) => void; onRemove: () => void };

function ChordRow({ fav, prefs, folders, onMove, onRemove }: RowProps & { fav: ChordFavorite }) {
  const router = useRouter();
  const [, setPrefs] = usePrefs();
  const chord = chordFromId(fav.chord_id);
  const guitar = fav.instrument === "guitar";
  const midis = guitar ? shapeMidi({ frets: fav.positions, base: 1, barre: null }, fav.capo) : (fav.positions as number[]);
  const name = chord ? chordText(chord, prefs) : "acorde desconhecido";
  const instrument = guitar ? "Violão" : "Piano";

  const open = () => {
    const stored = readPrefs();
    openInExplorer({ id: "", owner: "favorite", name: "", chords: [fav.chord_id], forms: [{ [fav.instrument]: fav.positions }], key: null, at: Date.now(), capo: guitar ? fav.capo : stored.capo, instrument: fav.instrument });
    setPrefs({ ...stored, instrument: fav.instrument, capo: guitar ? fav.capo : stored.capo });
    router.push("/");
  };

  return (
    <article className={`fav-chord${guitar ? " is-fret" : ""}`} data-fav={fav.id} tabIndex={-1} aria-labelledby={`f-${fav.id}`}>
      <div className="fav-who">
        <h3 id={`f-${fav.id}`}>{chord ? <ChordName chord={chord} prefs={prefs} /> : "?"}</h3>
        <p className="fav-where">{instrument}{guitar ? `, ${fav.capo ? `capo na casa ${fav.capo}` : "sem capo"}` : ""}</p>
        <p className="fav-notes"><span className="sr">Notas: </span>{[...midis].sort((a, b) => a - b).map((m) => noteName(m, prefs)).join(" ")}</p>
      </div>
      <div className="fav-shape">
        {guitar
          ? <Fretboard frets={fav.positions} base={shapeFrom(fav.positions).base} capo={fav.capo} prefs={prefs} compact />
          : <Keyboard midis={midis} entering={[]} leaving={[]} prefs={prefs} compact />}
      </div>
      <div className="prog-actions">
        <button type="button" className="btn prog-listen" aria-label={`Ouvir ${name}, ${instrument}`} onClick={() => playNotes(midis, 2, guitar ? 0.05 : 0.02, fav.instrument)}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M2 1l9 5-9 5z" fill="currentColor" /></svg>
          Ouvir
        </button>
        {chord && <button type="button" className="btn btn-quiet" onClick={open}>Abrir no explorador</button>}
        <FolderSelect folders={folders} value={fav.folder_id ?? ""} label={`Pasta de ${name}`} onChange={onMove} />
        <button type="button" className="btn btn-quiet prog-delete" aria-label={`Remover ${name} dos favoritos`} onClick={onRemove}>Remover</button>
      </div>
    </article>
  );
}

function ProgressionRow({ fav, prefs, folders, userId, onMove, onRemove }: RowProps & { fav: ProgressionFavorite; userId: string }) {
  const router = useRouter();
  const p = fav.progression;

  if (!p) {
    return (
      <article className="prog fav-gone" data-fav={fav.id} tabIndex={-1} aria-labelledby={`f-${fav.id}`}>
        <h3 id={`f-${fav.id}`} className="prog-name">Progressão indisponível</h3>
        <p>Quem publicou deixou esta progressão privada. Ela volta a aparecer se for publicada de novo.</p>
        <div className="prog-actions">
          <FolderSelect folders={folders} value={fav.folder_id ?? ""} label="Pasta da progressão indisponível" onChange={onMove} />
          <button type="button" className="btn btn-quiet prog-delete" aria-label="Remover progressão indisponível dos favoritos" onClick={onRemove}>Remover</button>
        </div>
      </article>
    );
  }

  const item: Saved = { id: p.id, name: p.name, chords: p.chords, forms: p.forms, key: p.key, capo: p.capo, public: p.public, at: Date.parse(p.created_at), owner: fav.mine ? userId : undefined };
  const name = p.name || "progressão";

  return (
    <div data-fav={fav.id}>
      <Entry item={{ ...item, id: fav.id }} prefs={prefs} author={fav.mine ? "Você" : authorName(p.author)} visibility={p.public ? "Pública" : "Privada"}>
        <button type="button" className="btn btn-quiet" onClick={() => (openInExplorer(item), router.push("/"))}>Abrir no explorador</button>
        <FolderSelect folders={folders} value={fav.folder_id ?? ""} label={`Pasta de ${name}`} onChange={onMove} />
        <button type="button" className="btn btn-quiet prog-delete" aria-label={`Remover ${name} dos favoritos`} onClick={onRemove}>Remover</button>
      </Entry>
    </div>
  );
}

function Shelf() {
  const { userId, data, error } = useLibrary();
  const expired = useExpired();
  const online = useOnline();
  const [prefs] = usePrefs();
  const [chosen, setChosen] = useState(ALL);
  const [panel, setPanel] = useState<"" | "new" | "rename" | "delete">("");
  const [removed, setRemoved] = useState<{ fav: Favorite; owner: string } | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [message, say] = useToast();
  const busy = useRef(false);
  useLayoutEffect(() => () => (setPanel(""), setRemoved(null)), []);

  if (userId === undefined) return <p className="progs-lead" role="status">Carregando…</p>;

  if (!userId) {
    return (
      <div className="progs-empty">
        <p>{expired ? "Sua sessão expirou. " : ""}Favoritos ficam na sua conta: entre para guardar formas de acorde e progressões e organizá-las em pastas. O resto do Modula funciona sem conta.</p>
        <Link href="/entrar" className="btn btn-primary">Entrar</Link>
      </div>
    );
  }

  const retry = async () => {
    if (retrying) return;
    setRetrying(true);
    await loadLibrary();
    setRetrying(false);
  };

  const alert = (error || !online) && (
    <div className="saved-note">
      <p role="alert">
        {online ? `Não deu para carregar seus favoritos. ${error}` : "Sem conexão. Favoritos precisam de internet; o explorador continua funcionando."}
        {data ? " Mostrando o que já tinha sido carregado." : ""}
      </p>
      {online && <button type="button" className="btn btn-quiet" aria-disabled={retrying} onClick={retry}>{retrying ? "Tentando…" : "Tentar de novo"}</button>}
    </div>
  );

  if (!data) return alert || <p className="progs-lead" role="status">Carregando…</p>;

  const { folders, favorites } = data;
  const folder = folders.find((f) => f.id === chosen);
  const view = folder ? folder.id : chosen === NONE && folders.length ? NONE : ALL;
  const countOf = (id: string) => (id === ALL ? favorites.length : favorites.filter((f) => (f.folder_id ?? NONE) === id).length);
  const shown = view === ALL ? favorites : favorites.filter((f) => (f.folder_id ?? NONE) === view);
  const chords = shown.filter((f): f is ChordFavorite => f.kind === "chord");
  const progressions = shown.filter((f): f is ProgressionFavorite => f.kind === "progression");
  const places = [{ id: ALL, name: "Todos" }, ...(folders.length ? [{ id: NONE, name: "Sem pasta" }, ...folders] : [])];

  const show = (id: string) => (setChosen(id), setPanel(""));
  const close = (selector: string) => {
    flushSync(() => setPanel(""));
    focus(selector);
  };

  const run = async (action: () => Promise<unknown>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
    } catch (e) {
      say(errorMessage(e, FAVORITE_ERRORS));
    }
    busy.current = false;
  };

  const move = (fav: Favorite, to: string) =>
    run(async () => {
      await libraryApi.move(fav.id, to);
      say(to ? `Movido para ${folders.find((f) => f.id === to)?.name}.` : "Tirado da pasta.");
      if (view !== ALL) requestAnimationFrame(() => focus(".favs-title"));
    });

  const remove = (fav: Favorite) =>
    run(async () => {
      await libraryApi.remove(fav.id);
      say("");
      setRemoved({ fav, owner: userId });
      if (fav.kind === "progression" && !fav.progression) requestAnimationFrame(() => focus(".favs-title"));
    });

  const undo = (fav: Favorite) =>
    run(async () => {
      const keep = folders.some((f) => f.id === fav.folder_id) ? fav.folder_id! : undefined;
      const made = await libraryApi.add({ ...restoreBody(fav), folder_id: keep });
      flushSync(() => setRemoved(null));
      focus(`:is(article[data-fav="${made.id}"], [data-fav="${made.id}"] article)`);
    });

  return (
    <>
      {alert}
      <div className="favs-shelf">
        <nav className="favs-index" aria-label="Pastas">
          {folders.length > 0 && (
            <>
              <ul>
                {places.map((p) => (
                  <li key={p.id}>
                    <button type="button" aria-current={view === p.id ? "true" : undefined} onClick={() => show(p.id)}>
                      <span>{p.name}</span>
                      <span className="favs-count">{countOf(p.id)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <label className="favs-pick">
                <span className="label">Mostrar</span>
                <select value={view} onChange={(e) => show(e.target.value)}>
                  {places.map((p) => <option key={p.id} value={p.id}>{p.name} ({countOf(p.id)})</option>)}
                </select>
              </label>
            </>
          )}
          {panel === "new" ? (
            <NameForm
              initial=""
              action="Criar pasta"
              onCancel={() => close("[data-new]")}
              onSubmit={async (name) => {
                const made = await libraryApi.createFolder(name);
                flushSync(() => show(made.id));
                focus(".favs-title");
              }}
            />
          ) : (
            <button type="button" className="btn favs-new" data-new onClick={() => setPanel("new")}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /></svg>
              Nova pasta
            </button>
          )}
        </nav>

        <div className="favs-body">
          <div className="favs-head">
            <h2 className={`favs-title${folder ? "" : " sr"}`} tabIndex={-1}>{folder?.name ?? (view === NONE ? "Sem pasta" : "Todos os favoritos")}</h2>
            {folder && !panel && (
              <div className="prog-actions">
                <button type="button" className="btn btn-quiet" data-rename onClick={() => setPanel("rename")}>Renomear</button>
                <button type="button" className="btn btn-quiet" data-delete onClick={() => setPanel("delete")}>Excluir pasta</button>
              </div>
            )}
          </div>
          {folder && panel === "rename" && (
            <NameForm
              key={folder.id}
              initial={folder.name}
              action="Renomear"
              onCancel={() => close("[data-rename]")}
              onSubmit={async (name) => {
                await libraryApi.renameFolder(folder.id, name);
                close("[data-rename]");
              }}
            />
          )}
          {folder && panel === "delete" && (
            <div className="favs-confirm" role="group" aria-labelledby="favs-confirm" onKeyDown={(e) => e.key === "Escape" && close("[data-delete]")}>
              <p id="favs-confirm">Excluir a pasta “{folder.name}”? {countOf(folder.id) ? "Os favoritos dela continuam guardados, sem pasta." : "Ela está vazia."}</p>
              <div className="prog-actions">
                <button
                  type="button"
                  className="btn favs-danger"
                  onClick={() =>
                    run(async () => {
                      await libraryApi.deleteFolder(folder.id);
                      flushSync(() => show(ALL));
                      say("Pasta excluída.");
                      focus(".favs-title");
                    })
                  }
                >
                  Excluir pasta
                </button>
                <button type="button" className="btn btn-quiet" autoFocus onClick={() => close("[data-delete]")}>Cancelar</button>
              </div>
            </div>
          )}

          {!favorites.length ? (
            <div className="progs-empty">
              <p>Nada favoritado ainda. No explorador, use “Favoritar forma” abaixo do braço ou do teclado. Em Progressões, use “Favoritar” nas suas ou nas de outras pessoas.</p>
              <div className="prog-actions">
                <Link href="/" className="btn btn-primary">Explorar acordes</Link>
                <Link href="/progressoes" className="btn btn-quiet">Ver progressões</Link>
              </div>
            </div>
          ) : (
            !shown.length && (
              <div className="progs-empty">
                <p>{view === NONE ? "Todos os favoritos estão em alguma pasta." : "Pasta vazia. Em “Todos”, escolha esta pasta no seletor de um favorito."}</p>
              </div>
            )
          )}

          {chords.length > 0 && (
            <section aria-labelledby="favs-chords" className="favs-kind">
              <h2 id="favs-chords">Formas de acorde</h2>
              <ul className="progs-list">
                {chords.map((fav) => (
                  <li key={fav.id}>
                    <ChordRow fav={fav} prefs={prefs} folders={folders} onMove={(to) => void move(fav, to)} onRemove={() => void remove(fav)} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {progressions.length > 0 && (
            <section aria-labelledby="favs-progs" className="favs-kind">
              <div className="favs-head">
                <h2 id="favs-progs">Progressões</h2>
                <InstrumentToggle />
              </div>
              <ul className="progs-list">
                {progressions.map((fav) => (
                  <li key={fav.id}>
                    <ProgressionRow fav={fav} userId={userId} prefs={prefs} folders={folders} onMove={(to) => void move(fav, to)} onRemove={() => void remove(fav)} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <div className="toast-zone progs-toasts">
        <div role="status">{message && <div className="toast"><span>{message}</span></div>}</div>
        {removed && removed.owner === userId && (
          <div className="toast">
            <span id="fav-undo">Removido.</span>
            {(removed.fav.kind === "chord" || removed.fav.progression) && (
              <button key={removed.fav.id} type="button" className="btn btn-quiet" autoFocus aria-describedby="fav-undo" onClick={() => undo(removed.fav)}>Desfazer</button>
            )}
            <button type="button" className="btn btn-quiet" onClick={() => setRemoved(null)}>Fechar</button>
          </div>
        )}
      </div>
    </>
  );
}

export function Favoritos() {
  useCatalog();
  return (
    <main className="progs favs">
      <h1>Favoritos</h1>
      <Shelf />
    </main>
  );
}
