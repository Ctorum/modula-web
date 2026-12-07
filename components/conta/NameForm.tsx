"use client";
import { useLayoutEffect, useState } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { updateName, type User } from "@/lib/session";

const CLEAN = { text: "", failed: false, invalid: false };

export function NameForm({ user }: { user: User }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState(CLEAN);
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => () => setNotice(CLEAN), []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const name = (draft ?? user.name).trim();
    setBusy(true);
    setNotice(CLEAN);
    try {
      await updateName(name);
      setDraft(null);
      setNotice({ ...CLEAN, text: name ? "Nome salvo." : "Nome removido." });
    } catch (err) {
      setNotice({ text: errorMessage(err, { 400: "Use um nome de até 60 caracteres." }), failed: true, invalid: err instanceof ApiError && err.status === 400 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" method="post" onSubmit={submit}>
      <div>
        <label className="label" htmlFor="conta-nome">Nome</label>
        <input
          id="conta-nome"
          name="name"
          type="text"
          maxLength={60}
          autoComplete="nickname"
          value={draft ?? user.name}
          onChange={(e) => (setDraft(e.target.value), setNotice(CLEAN))}
          aria-invalid={notice.invalid}
          aria-describedby="conta-nome-regra conta-nome-aviso"
        />
        <p id="conta-nome-regra" className="hint">Aparece como autor nas progressões que você compartilha. Pode ficar em branco.</p>
      </div>
      <dl>
        <dt className="label">E-mail</dt>
        <dd className="account-email">{user.email}</dd>
        <dd className="hint">Não é mostrado a outras pessoas.</dd>
      </dl>
      <div className="conta-actions">
        <button type="submit" className="btn conta-btn" aria-disabled={busy}>{busy ? "Salvando…" : "Salvar nome"}</button>
        <p id="conta-nome-aviso" className={notice.failed ? "conta-note hint-err" : "conta-note"} role="status">{notice.text}</p>
      </div>
    </form>
  );
}
