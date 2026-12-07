import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/AccountNav";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Entrar | Modula" };

export default function SignIn() {
  return (
    <>
      <header className="top">
        <Link href="/" className="brand">Modula</Link>
        <nav className="top-nav" aria-label="Principal">
          <Link href="/">Explorar acordes</Link>
          <AccountNav />
        </nav>
      </header>
      <main className="sheet">
        <h1>Sua conta</h1>
        <p className="doc-lead">Com uma conta, suas progressões ficam salvas em qualquer aparelho e você pode cadastrar formas de acorde.</p>
        <AuthForm />
      </main>
    </>
  );
}
