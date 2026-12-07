"use client";
import { useMemo, useSyncExternalStore } from "react";
import { request } from "./api.ts";

export type User = { id: string; email: string; name: string; role: "user" | "reviewer"; created_at: string };
export type Session = { token: string; user: User };

const KEY = "modula:session";
const EXPIRED = "modula:session-expired";
export const VOICING_DRAFT = "modula:voicing-draft";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  addEventListener("storage", cb);
  return () => (listeners.delete(cb), removeEventListener("storage", cb));
};

const parse = (raw: string | null): Session | null => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getSession = () => parse(localStorage.getItem(KEY));

export function setSession(session: Session | null, expired = false) {
  if (expired) localStorage.setItem(EXPIRED, "1");
  else localStorage.removeItem(EXPIRED);
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  listeners.forEach((f) => f());
}

export function useSession(): Session | null | undefined {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => undefined);
  return useMemo(() => (raw === undefined ? undefined : parse(raw)), [raw]);
}

export const useExpired = () => useSyncExternalStore(subscribe, () => localStorage.getItem(EXPIRED) !== null, () => false);

export async function authenticate(mode: "login" | "register", email: string, password: string) {
  setSession(await request<Session>(`/auth/${mode}`, { method: "POST", body: { email, password } }));
}

export async function refreshSession() {
  const session = getSession();
  if (!session) return;
  const user = await request<User>("/auth/me");
  if (getSession()?.token === session.token) setSession({ token: session.token, user });
}

export async function updateName(name: string) {
  const user = await request<User>("/auth/me", { method: "PATCH", body: { name } });
  const session = getSession();
  if (session?.user.id === user.id) setSession({ token: session.token, user });
}

export async function changePassword(current: string, next: string) {
  setSession(await request<Session>("/auth/password", { method: "PUT", body: { current_password: current, new_password: next } }));
}

export function signOut() {
  sessionStorage.removeItem(VOICING_DRAFT);
  setSession(null);
}
