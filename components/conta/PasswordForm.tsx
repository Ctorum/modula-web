"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ApiError, errorMessage } from "@/lib/api";
import { changePassword } from "@/lib/session";

type Field = "current" | "next" | "confirm";

const RULE = "A nova senha tem de 8 a 72 caracteres; acentos e emojis contam mais de um.";
const CLEAN = { text: "", field: null as Field | null, failed: false };

export function PasswordForm({ email }: { email: string }) {
  const [notice, setNotice] = useState(CLEAN);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    const el = form.current;
    return () => {
      el?.reset();
      setNotice(CLEAN);
    };
  }, []);

  const fail = (text: string, field: Field | null) => {
    flushSync(() => setNotice({ text, field, failed: true }));
    if (field) (form.current?.elements.namedItem(field) as HTMLInputElement | null)?.focus();
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const [current, next, confirm] = ["current", "next", "confirm"].map((k) => String(data.get(k)));
    const bytes = new TextEncoder().encode(next).length;
    if (bytes < 8 || bytes > 72) return fail(RULE, "next");
    if (next !== confirm) return fail("A confirmação está diferente da nova senha.", "confirm");
    setBusy(true);
    setNotice(CLEAN);
    try {
      await changePassword(current, next);
      form.current?.reset();
      setNotice({ text: "Senha trocada. Os outros aparelhos saíram da conta.", field: null, failed: false });
    } catch (err) {
      const status = err instanceof ApiError ? err.status : -1;
      fail(
        errorMessage(err, { 400: RULE, 403: "Senha atual incorreta.", 429: "Muitas tentativas. Espere um pouco e tente de novo." }),
        status === 403 ? "current" : status === 400 ? "next" : null,
      );
    } finally {
      setBusy(false);
    }
  };

  const field = (name: Field, label: string, autoComplete: string, described = "") => (
    <div>
      <label className="label" htmlFor={`conta-${name}`}>{label}</label>
      <input
        id={`conta-${name}`}
        name={name}
        type="password"
        required
        autoComplete={autoComplete}
        aria-invalid={notice.field === name}
        aria-describedby={[described, notice.field === name && "conta-senha-aviso"].filter(Boolean).join(" ") || undefined}
      />
      {described && <p id={described} className="hint">{RULE}</p>}
    </div>
  );

  return (
    <form ref={form} className="form" method="post" onSubmit={submit} onInput={() => notice.text && setNotice(CLEAN)}>
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      {field("current", "Senha atual", "current-password")}
      {field("next", "Nova senha", "new-password", "conta-senha-regra")}
      {field("confirm", "Repita a nova senha", "new-password")}
      <p className="conta-note">Ao trocar a senha, os outros aparelhos saem da conta.</p>
      <div className="conta-actions">
        <button type="submit" className="btn conta-btn" aria-disabled={busy}>{busy ? "Trocando…" : "Trocar senha"}</button>
        <p id="conta-senha-aviso" className={notice.failed ? "conta-note hint-err" : "conta-note"} role="status">{notice.text}</p>
      </div>
    </form>
  );
}
