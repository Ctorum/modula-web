"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";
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

// ---- progressões salvas: API mockada em localStorage; trocar por fetch quando houver backend ----
export type Saved = { id: string; name: string; chords: string[]; key: Key | null; at: number; capo?: number };
const KEY = "modula:saved";
const read = (): Saved[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};
const write = (l: Saved[]) => localStorage.setItem(KEY, JSON.stringify(l));

export const progressionsApi = {
  async list(): Promise<Saved[]> {
    return read().sort((a, b) => b.at - a.at);
  },
  async save(s: Omit<Saved, "id" | "at">): Promise<Saved> {
    const item = { ...s, id: (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`), at: Date.now() };
    write([item, ...read()]);
    return item;
  },
  async remove(id: string) {
    write(read().filter((x) => x.id !== id));
  },
  async restore(s: Saved) {
    write([s, ...read().filter((x) => x.id !== s.id)]);
  },
};
