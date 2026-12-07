import type { Metadata } from "next";
import { VoicingForm } from "@/components/VoicingForm";
import { TopNav } from "@/components/TopNav";

export const metadata: Metadata = { title: "Cadastrar forma | Modula" };

export default function RegisterVoicing() {
  return (
    <>
      <TopNav />
      <main className="sheet">
        <h1>Cadastrar forma</h1>
        <p className="doc-lead">Escolha o acorde, marque como você toca e envie. A forma aparece para todos depois de aprovada. No violão, as casas contam sem capotraste.</p>
        <VoicingForm />
      </main>
    </>
  );
}
