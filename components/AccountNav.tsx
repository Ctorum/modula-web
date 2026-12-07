"use client";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { refreshSession, setSession, useExpired, useSession, VOICING_DRAFT } from "@/lib/session";
import "./account.css";

let focusPending = false;

export const focusAccountAfterLogin = () => {
  focusPending = true;
};

const takeFocus = (button: HTMLButtonElement | null) => {
  if (!button || !focusPending || location.pathname === "/entrar") return;
  focusPending = false;
  button.focus();
};

export function AccountNav() {
  const session = useSession();
  const expired = useExpired();
  const id = useId();
  const signIn = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    void refreshSession().catch(() => {});
  }, []);

  if (session === undefined) return null;

  const leave = () => {
    sessionStorage.removeItem(VOICING_DRAFT);
    flushSync(() => setSession(null));
    signIn.current?.focus();
  };

  return (
    <>
      <span className="sr" role="status">{expired && !session ? "Sua sessão expirou. Entre de novo." : ""}</span>
      {session ? (
        <>
          <button ref={takeFocus} type="button" className="btn btn-quiet" popoverTarget={id}>Conta</button>
          <div id={id} popover="auto" className="pop" aria-label="Conta">
            <h2>Conta</h2>
            <p className="hint account-email">{session.user.email}</p>
            <ul className="account-links">
              <li><Link href="/cadastrar">Cadastrar forma de acorde</Link></li>
              {session.user.role === "reviewer" && <li><Link href="/revisao">Revisar formas</Link></li>}
            </ul>
            <button type="button" className="btn btn-quiet" onClick={leave}>Sair</button>
          </div>
        </>
      ) : (
        <Link ref={signIn} href="/entrar">{expired ? "Sessão expirada" : "Entrar"}</Link>
      )}
    </>
  );
}
