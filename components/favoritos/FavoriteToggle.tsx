"use client";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";
import { isSameFavorite, libraryApi, loadLibrary, useLibrary, type Folder, type NewFavorite } from "@/lib/library";
import "./favorite.css";

export const FAVORITE_ERRORS = {
  404: "Não está mais disponível no servidor.",
  409: "A lista mudou em outro lugar. Tente de novo.",
  422: "Você chegou ao limite de favoritos.",
};

export function FolderSelect({ folders, value, label, onChange }: { folders: Folder[]; value: string; label: string; onChange: (folder: string) => void }) {
  return (
    <label className="fav-folder">
      <span aria-hidden="true">Pasta</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Sem pasta</option>
        {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
    </label>
  );
}

type Props = { target: NewFavorite; what: string; idle?: string; done?: string; blocked?: string };

export function FavoriteToggle({ target, what, idle = "Favoritar", done = "Favoritada", blocked }: Props) {
  const { userId, data, error } = useLibrary();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<React.ReactNode>("");
  const lastFolder = useRef("");
  useLayoutEffect(() => () => setNote(""), []);

  const fav = data?.favorites.find((f) => isSameFavorite(f, target));
  const waiting = !!userId && !data && !error;
  const held = !!blocked && !fav;

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setNote("");
    try {
      await action();
    } catch (e) {
      setNote(errorMessage(e, FAVORITE_ERRORS));
    }
    setBusy(false);
  };

  const toggle = () => {
    if (held || waiting) return;
    if (!userId) return setNote(<><Link href="/entrar">Entre na sua conta</Link> para favoritar.</>);
    if (!data) {
      void loadLibrary();
      return setNote(`Não deu para carregar seus favoritos. ${error}`);
    }
    void run(async () => {
      if (fav) {
        lastFolder.current = fav.folder_id ?? "";
        return libraryApi.remove(fav.id);
      }
      const folder = data.folders.some((f) => f.id === lastFolder.current) ? lastFolder.current : "";
      await libraryApi.add({ ...target, folder_id: folder || undefined });
      setNote(<>Guardado em <Link href="/favoritos">Favoritos</Link>.</>);
    });
  };

  return (
    <div className="fav">
      <button type="button" className="btn fav-btn" aria-pressed={!!fav} aria-disabled={busy || held || waiting} onClick={toggle}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill={fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        {fav ? done : idle}
      </button>
      {fav && data!.folders.length > 0 && (
        <FolderSelect folders={data!.folders} value={fav.folder_id ?? ""} label={`Pasta de ${what}`} onChange={(folder) => void run(() => libraryApi.move(fav.id, folder))} />
      )}
      <p className="fav-note" role="status">{held ? blocked : note}</p>
    </div>
  );
}
