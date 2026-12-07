"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { signOut, useExpired, useSession } from "@/lib/session";
import { NameForm } from "./NameForm";
import { PasswordForm } from "./PasswordForm";
import "../account.css";
import "./conta.css";

const subscribe = (cb: () => void) => {
  addEventListener("online", cb);
  addEventListener("offline", cb);
  return () => (removeEventListener("online", cb), removeEventListener("offline", cb));
};

const focusOnMount = (el: HTMLElement | null) => el?.focus();

export function Account() {
  const session = useSession();
  const expired = useExpired();
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const [left, setLeft] = useState(false);

  if (session === undefined) {
    return (
      <div className="conta-loading" role="status">
        <span className="sr">Carregando sua conta…</span>
        <i /><i /><i />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="conta-out">
        <p ref={left || expired ? focusOnMount : undefined} tabIndex={-1}>
          {expired ? "Sua sessão expirou. Entre de novo para ver e mudar sua conta." : left ? "Você saiu da conta neste aparelho." : "Você não entrou em uma conta."}
        </p>
        {!expired && <p className="doc-lead">Com uma conta, suas progressões ficam salvas em qualquer aparelho e você pode cadastrar formas de acorde.</p>}
        <Link href="/entrar" className="btn btn-primary">{expired ? "Entrar de novo" : "Entrar ou criar conta"}</Link>
      </div>
    );
  }

  const { user } = session;

  return (
    <div>
      <p className="conta-offline" role="status">{online ? "" : "Sem conexão. Para salvar o nome ou trocar a senha, conecte-se à internet."}</p>
      <section className="conta-sec" aria-labelledby="conta-perfil">
        <h2 id="conta-perfil">Perfil</h2>
        <NameForm key={user.id} user={user} />
      </section>
      <section className="conta-sec" aria-labelledby="conta-senha">
        <h2 id="conta-senha">Senha</h2>
        <PasswordForm key={user.id} email={user.email} />
      </section>
      <section className="conta-sec" aria-labelledby="conta-formas">
        <h2 id="conta-formas">Formas de acorde</h2>
        <ul className="conta-links">
          <li><Link href="/cadastrar">Cadastrar forma de acorde</Link></li>
          {user.role === "reviewer" && <li><Link href="/revisao">Revisar formas</Link></li>}
        </ul>
      </section>
      <section className="conta-sec" aria-labelledby="conta-sessao">
        <h2 id="conta-sessao">Sessão</h2>
        <div className="conta-exit">
          <p className="conta-note">Encerra o acesso só neste aparelho.</p>
          <button type="button" className="btn conta-btn" onClick={() => (setLeft(true), signOut())}>Sair</button>
        </div>
      </section>
    </div>
  );
}
