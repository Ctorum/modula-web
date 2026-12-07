import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { TopNav } from "@/components/TopNav";

export const metadata: Metadata = { title: "Entrar | Modula" };

export default function SignIn() {
  return (
    <>
      <TopNav />
      <main className="sheet">
        <h1>Sua conta</h1>
        <p className="doc-lead">Com uma conta, suas progressões ficam salvas em qualquer aparelho e você pode cadastrar formas de acorde.</p>
        <AuthForm />
      </main>
    </>
  );
}
