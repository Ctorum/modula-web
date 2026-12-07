"use client";
import { useEffect, useState } from "react";
import { errorMessage } from "./api.ts";
import { useSession } from "./session.ts";
import { progressionsApi, type Saved } from "./storage.ts";

export function useProgressions() {
  const session = useSession();
  const userId = session === undefined ? undefined : (session?.user.id ?? "");
  const [items, setItems] = useState<Saved[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const refresh = () => setItems(progressionsApi.local());
  const retry = () => setAttempt((n) => n + 1);

  useEffect(() => {
    if (userId === undefined) return;
    let stale = false;
    const show = () => !stale && setItems(progressionsApi.local());
    void (async () => {
      await null;
      if (stale) return;
      show();
      setFetching(true);
      const failure = await progressionsApi.list().then(() => "", errorMessage);
      if (stale) return;
      show();
      setError(failure);
      setFetching(false);
      await progressionsApi.sync().catch(() => {});
      show();
    })();
    return () => {
      stale = true;
    };
  }, [userId, attempt]);

  useEffect(() => {
    addEventListener("online", retry);
    return () => removeEventListener("online", retry);
  }, []);

  return { userId, items, fetching, error, retry, refresh };
}
