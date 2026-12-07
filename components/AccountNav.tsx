"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { refreshSession, useExpired, useSession } from "@/lib/session";
import "./account.css";

let focusPending = false;

export const focusAccountAfterLogin = () => {
  focusPending = true;
};

const takeFocus = (link: HTMLAnchorElement | null) => {
  if (!link || !focusPending || location.pathname === "/entrar") return;
  focusPending = false;
  link.focus();
};

export function AccountNav() {
  const session = useSession();
  const expired = useExpired();
  const path = usePathname();

  useEffect(() => {
    void refreshSession().catch(() => {});
  }, []);

  if (session === undefined) return null;

  return (
    <>
      <span className="sr" role="status">{expired && !session ? "Sua sessão expirou. Entre de novo." : ""}</span>
      {session ? (
        <Link ref={takeFocus} className="top-account" href="/conta" aria-current={path === "/conta" ? "page" : undefined}>Conta</Link>
      ) : (
        <Link className="top-account" href="/entrar" aria-current={path === "/entrar" ? "page" : undefined}>{expired ? "Sessão expirada" : "Entrar"}</Link>
      )}
    </>
  );
}
