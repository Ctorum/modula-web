import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/AccountNav";
import { VoicingForm } from "@/components/VoicingForm";

export const metadata: Metadata = { title: "Cadastrar forma | Modula" };

export default function RegisterVoicing() {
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
        <h1>Cadastrar forma</h1>
        <p className="doc-lead">Escolha o acorde, marque como você toca e envie. A forma aparece para todos depois de aprovada. No violão, as casas contam sem capotraste.</p>
        <VoicingForm />
      </main>
    </>
  );
}
