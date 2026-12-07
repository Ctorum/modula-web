"use client";
import { useEffect, useSyncExternalStore } from "react";
import { ApiError, errorMessage, request } from "./api.ts";
import { getSession, useSession } from "./session.ts";
import type { Forms, Positions } from "./theory/forms.ts";
import { samePositions } from "./theory/forms.ts";
import type { Key } from "./theory/names.ts";

export type Folder = { id: string; name: string; created_at: string; updated_at: string };
export type FavoriteProgression = { id: string; name: string; chords: string[]; forms?: (Forms | null)[]; key: Key | null; capo?: number; created_at: string; public?: boolean; author: string };
export type Favorite = {
  id: string;
  folder_id: string | null;
  capo: number;
  mine: boolean;
  created_at: string;
} & (
  | { kind: "chord"; chord_id: string; instrument: "piano" | "guitar"; positions: Positions }
  | { kind: "progression"; progression_id: string; progression?: FavoriteProgression }
);
export type NewFavorite = { folder_id?: string } & (
  | { kind: "chord"; chord_id: string; instrument: "piano" | "guitar"; positions: Positions; capo: number }
  | { kind: "progression"; progression_id: string }
);
type Library = { folders: Folder[]; favorites: Favorite[] };
type State = { owner: string; data: Library | null; error: string };

const EMPTY: State = { owner: "", data: null, error: "" };
let state = EMPTY;
let version = 0;
let loadedAt = 0;
let pending: { owner: string; done: Promise<void> } | null = null;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => (listeners.add(cb), () => void listeners.delete(cb));
const set = (next: State) => {
  state = next;
  listeners.forEach((f) => f());
};

async function fetchLibrary(owner: string): Promise<void> {
  const seen = version;
  try {
    const data = await request<Library>("/library");
    if (getSession()?.user.id !== owner) return;
    if (seen !== version) return fetchLibrary(owner);
    loadedAt = Date.now();
    set({ owner, data, error: "" });
  } catch (e) {
    if (getSession()?.user.id === owner) set({ ...state, error: errorMessage(e) });
  }
}

export function loadLibrary(): Promise<void> {
  const owner = getSession()?.user.id;
  if (!owner) return Promise.resolve();
  if (state.owner !== owner) set({ owner, data: null, error: "" });
  if (pending?.owner === owner) return pending.done;
  const done = fetchLibrary(owner).finally(() => {
    if (pending?.done === done) pending = null;
  });
  pending = { owner, done };
  return done;
}

export function useLibrary() {
  const session = useSession();
  const userId = session === undefined ? undefined : (session?.user.id ?? "");
  const current = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    if (!userId) return;
    const load = () => void loadLibrary();
    if (state.owner !== userId || !state.data || Date.now() - loadedAt > 10_000) load();
    addEventListener("online", load);
    return () => removeEventListener("online", load);
  }, [userId]);
  const own = !!userId && current.owner === userId;
  return { userId, data: own ? current.data : null, error: own ? current.error : "" };
}

async function mutate<T>(path: string, method: string, body: unknown, apply: (library: Library, result: T) => Library) {
  const owner = state.owner;
  let result: T;
  try {
    result = await request<T>(path, { method, body });
  } catch (e) {
    const status = e instanceof ApiError ? e.status : -1;
    if (status === 404 || status === 409) void loadLibrary();
    if (status !== 404 || method !== "DELETE") throw e;
    result = undefined as T;
  }
  version++;
  if (state.data && state.owner === owner) set({ ...state, data: apply(state.data, result) });
  return result;
}

const byName = (folders: Folder[]) => [...folders].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
const patch = (l: Library, id: string, folder_id: string | null) => ({ ...l, favorites: l.favorites.map((f) => (f.id === id ? { ...f, folder_id } : f)) });

export const libraryApi = {
  add: (body: NewFavorite) =>
    mutate<Favorite>("/favorites", "POST", body, (l, made) => ({ ...l, favorites: [made, ...l.favorites.filter((f) => f.id !== made.id)] })),
  move: (id: string, folder: string) => mutate(`/favorites/${id}`, "PATCH", { folder_id: folder }, (l) => patch(l, id, folder || null)),
  remove: (id: string) => mutate(`/favorites/${id}`, "DELETE", undefined, (l) => ({ ...l, favorites: l.favorites.filter((f) => f.id !== id) })),
  createFolder: (name: string) => mutate<Folder>("/folders", "POST", { name }, (l, made) => ({ ...l, folders: byName([...l.folders, made]) })),
  renameFolder: (id: string, name: string) =>
    mutate(`/folders/${id}`, "PATCH", { name }, (l) => ({ ...l, folders: byName(l.folders.map((f) => (f.id === id ? { ...f, name } : f))) })),
  deleteFolder: (id: string) =>
    mutate(`/folders/${id}`, "DELETE", undefined, (l) => ({
      folders: l.folders.filter((f) => f.id !== id),
      favorites: l.favorites.map((f) => (f.folder_id === id ? { ...f, folder_id: null } : f)),
    })),
};

export const isSameFavorite = (f: Favorite, x: NewFavorite) =>
  f.kind === "chord"
    ? x.kind === "chord" && f.chord_id === x.chord_id && f.instrument === x.instrument && f.capo === x.capo && samePositions(f.positions, x.positions)
    : x.kind === "progression" && f.progression_id === x.progression_id;
