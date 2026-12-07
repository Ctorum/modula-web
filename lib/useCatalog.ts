"use client";
import { useSyncExternalStore } from "react";
import { request } from "./api.ts";
import { setCatalog, type CatalogEntry } from "./theory/catalog.ts";

const KEY = "modula:catalog";
const listeners = new Set<() => void>();
let version = 0;
let started = false;

function apply(entries: CatalogEntry[]) {
  setCatalog(entries);
  version++;
  listeners.forEach((f) => f());
}

export async function reloadCatalog() {
  const entries = await request<CatalogEntry[]>("/voicings");
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {}
  apply(entries);
}

function start() {
  started = true;
  try {
    const cached = localStorage.getItem(KEY);
    if (cached) apply(JSON.parse(cached));
  } catch {}
  void reloadCatalog().catch(() => {
    started = false;
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!started) start();
  return () => void listeners.delete(cb);
}

export const useCatalog = () => useSyncExternalStore(subscribe, () => version, () => 0);
