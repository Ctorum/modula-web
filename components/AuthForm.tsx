"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ApiError, errorMessage } from "@/lib/api";
import { authenticate, useExpired, useSession, VOICING_DRAFT } from "@/lib/session";
import { focusAccountAfterLogin } from "./AccountNav";
import "./account.css";

const MODES = { login: "Entrar", register: "Criar conta" } as const;
const BUSY = { login: "Entrando…", register: "Criando conta…" } as const;

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<keyof typeof MODES>("login");
  const session = useSession();
  const expired = useExpired();
  const [error, setError] = useState({ text: "", status: 0 });
  const [busy, setBusy] = useState(false);
  const email = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);

  const clearError = () => setError({ text: "", status: 0 });

  const fail = (status: number, text: string) => {
    flushSync(() => setError({ text, status }));
    if (status === 401) password.current?.focus();
    if (status === 400 || status === 409) email.current?.focus();
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const secret = String(data.get("password"));
    const bytes = new TextEncoder().encode(secret).length;
    const rule = "Informe um e-mail válido e uma senha de 8 a 72 caracteres (acentos e emojis contam mais de um).";
    if (mode === "register" && (bytes < 8 || bytes > 72)) return fail(400, rule);
    const next = expired && sessionStorage.getItem(VOICING_DRAFT) ? "/cadastrar" : "/";
    setBusy(true);
    clearError();
    try {
      await authenticate(mode, String(data.get("email")), secret);
      focusAccountAfterLogin();
      router.push(next);
    } catch (err) {
      fail(err instanceof ApiError ? err.status : -1, errorMessage(err, {
        400: rule,
        401: "E-mail ou senha incorretos.",
        409: "Esse e-mail já tem conta. Use “Entrar”.",
        429: "Muitas tentativas. Espere um pouco e tente de novo.",
      }));
    } finally {
      setBusy(false);
    }
  };

  if (session) {
    return (
      <p className="account-email">
        Você já entrou como {session.user.email}. <Link href="/">Explorar acordes</Link> ou <Link href="/cadastrar">cadastrar uma forma</Link>.
      </p>
    );
  }

  const badEmail = [400, 401, 409].includes(error.status);
  const badPassword = [400, 401].includes(error.status);

  return (
    <>
      {expired && <p>Sua sessão expirou. Entre de novo para continuar.</p>}
      <div className="seg" role="group" aria-label="Acesso">
        {(Object.keys(MODES) as (keyof typeof MODES)[]).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => (setMode(m), clearError())}>{MODES[m]}</button>
        ))}
      </div>
      <form className="form" method="post" onSubmit={submit}>
        <label>
          <span className="label">E-mail</span>
          <input ref={email} name="email" type="email" required autoComplete="email" aria-invalid={badEmail} aria-describedby={badEmail ? "auth-error" : undefined} />
        </label>
        <label>
          <span className="label">Senha</span>
          <input ref={password} aria-invalid={badPassword} aria-describedby={badPassword ? "password-rule auth-error" : "password-rule"} name="password" type="password" required minLength={mode === "register" ? 8 : undefined} autoComplete={mode === "register" ? "new-password" : "current-password"} />
        </label>
        <p id="password-rule" className="hint">A senha tem de 8 a 72 caracteres; acentos e emojis contam mais de um.</p>
        <p id="auth-error" className="hint hint-err" role="alert">{error.text}</p>
        <button type="submit" className="btn btn-primary" aria-disabled={busy}>{busy ? BUSY[mode] : MODES[mode]}</button>
      </form>
    </>
  );
}
