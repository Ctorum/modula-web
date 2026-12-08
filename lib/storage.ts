"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ApiError, request } from "./api.ts";
import { getSession } from "./session.ts";
import type { Forms } from "./theory/forms.ts";
import { DEFAULT_PREFS, type Key, type Prefs } from "./theory/names.ts";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  addEventListener("storage", cb);
  return () => (listeners.delete(cb), removeEventListener("storage", cb));
};

/** Estado persistido em localStorage. No servidor e na hidratação usa o padrão. */
export function useStored<T extends object>(name: string, initial: T) {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(name), () => null);
  const value = useMemo<T>(() => {
    try {
      return raw ? { ...initial, ...JSON.parse(raw) } : initial;
    } catch {
      return initial;
    }
  }, [raw, initial]);
  const set = useCallback(
    (n: T) => {
      try {
        localStorage.setItem(name, JSON.stringify(n));
      } catch {}
      listeners.forEach((f) => f());
    },
    [name],
  );
  return [value, set] as const;
}

export const usePrefs = () => useStored<Prefs>("modula:prefs", DEFAULT_PREFS);

export function readPrefs(): Prefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem("modula:prefs") ?? "{}") };
  } catch {
    return DEFAULT_PREFS;
  }
}

export type Saved = { id: string; name: string; chords: string[]; forms?: (Forms | null)[]; key: Key | null; at: number; capo?: number; owner?: string; rejected?: boolean | "limit"; pending?: boolean; public?: boolean; instrument?: "piano" | "guitar" };
type Draft = Pick<Saved, "name" | "chords" | "forms" | "key" | "capo" | "public">;
export type PublicProgression = Saved & { author: string };
type Remote = Draft & { id: string; created_at: string };
export type Outcome = "saved" | "pending" | "rejected" | "full" | "expired";

const KEY = "modula:saved";
const cacheKey = (owner: string) => `modula:account:${owner}`;
const read = (key = KEY): Saved[] => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
};
const write = (l: Saved[]) => localStorage.setItem(KEY, JSON.stringify(l));
const writeCache = (owner: string, l: Saved[]) => {
  try {
    localStorage.setItem(cacheKey(owner), JSON.stringify(l));
  } catch {}
};

const fromRemote = <T extends Remote>({ created_at, ...r }: T) => ({ ...r, at: Date.parse(created_at) });
const toRemote = ({ name, chords, forms, key, capo, at, public: shared }: Saved) => ({ public: shared, name: name.slice(0, 1000), chords, forms, key, capo: capo ?? 0, created_at: new Date(at).toISOString() });
const newId = () => "prog_0" + Array.from(crypto.getRandomValues(new Uint8Array(25)), (b) => "0123456789abcdefghjkmnpqrstvwxyz"[b % 32]).join("");
const status = (e: unknown) => (e instanceof ApiError ? e.status : -1);
const userId = () => getSession()?.user.id;

const removed = new Set<string>();

function local(): Saved[] {
  const owner = userId();
  let stored = read();
  if (owner && stored.some((x) => !x.owner)) {
    stored = stored.map((x) => (x.owner ? x : { ...x, owner, id: newId() }));
    write(stored);
  }
  const mine = stored.filter((x) => x.owner === owner).map((x) => (owner ? { ...x, pending: true } : x));
  const ids = new Set(mine.map((x) => x.id));
  const account = owner ? read(cacheKey(owner)).filter((x) => !ids.has(x.id)).map((x) => ({ ...x, owner })) : [];
  return [...mine, ...account].sort((a, b) => b.at - a.at);
}

async function push(item: Saved) {
  const { id, owner } = item;
  if (!owner || userId() !== owner) return;
  try {
    const sent = fromRemote(await request<Remote>(`/progressions/${id}`, { method: "PUT", body: toRemote(item) }));
    if (removed.has(id)) {
      if (userId() === owner) await request(`/progressions/${id}`, { method: "DELETE" });
      return;
    }
    writeCache(owner, [sent, ...read(cacheKey(owner)).filter((x) => x.id !== id)]);
    write(read().filter((x) => x.id !== id));
  } catch (e) {
    if (![400, 409, 422].includes(status(e))) throw e;
    const rejected = status(e) === 422 ? "limit" : true;
    write(read().map((x) => (x.id === id ? { ...x, rejected } : x)));
  }
}

async function keep(item: Saved): Promise<Outcome> {
  removed.delete(item.id);
  write([{ ...item, pending: undefined }, ...read().filter((x) => x.id !== item.id)]);
  if (!item.owner) return "saved";
  try {
    if (!item.rejected) await push(item);
  } catch (e) {
    return status(e) === 401 ? "expired" : "pending";
  }
  const left = read().find((x) => x.id === item.id);
  return !left ? "saved" : left.rejected === "limit" ? "full" : left.rejected ? "rejected" : "pending";
}

export const progressionsApi = {
  local,
  async list() {
    const owner = userId();
    if (owner) writeCache(owner, (await request<Remote[]>("/progressions")).map(fromRemote));
  },
  async sync() {
    for (const item of local().filter((x) => x.pending && !x.rejected)) {
      if (read().some((x) => x.id === item.id)) await push(item);
    }
  },
  save: (s: Draft) => keep({ ...s, id: newId(), at: Date.now(), owner: userId() }),
  async remove(id: string) {
    const owner = userId();
    removed.add(id);
    if (owner) {
      const onlyHere = read().some((x) => x.id === id) && !read(cacheKey(owner)).some((x) => x.id === id);
      try {
        await request(`/progressions/${id}`, { method: "DELETE" });
      } catch (e) {
        if (!onlyHere && status(e) !== 404) {
          removed.delete(id);
          throw e;
        }
      }
      writeCache(owner, read(cacheKey(owner)).filter((x) => x.id !== id));
    }
    write(read().filter((x) => x.id !== id));
  },
  restore: keep,
  update: (item: Saved) => keep({ ...item, rejected: undefined }),
  async listPublic(offset = 0): Promise<{ items: PublicProgression[]; total: number }> {
    const page = await request<{ items: (Remote & { author: string })[]; total: number }>(`/progressions/public?offset=${offset}`);
    return { total: page.total, items: page.items.map((x) => fromRemote(x) as PublicProgression) };
  },
};

const OPEN = "modula:open";

export const openInExplorer = (item: Saved) => sessionStorage.setItem(OPEN, JSON.stringify(item));

export function takeOpened(): Saved | null {
  try {
    const raw = sessionStorage.getItem(OPEN);
    sessionStorage.removeItem(OPEN);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
