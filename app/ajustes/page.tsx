import type { Metadata } from "next";
import { Settings } from "@/components/ajustes/Settings";
import { TopNav } from "@/components/TopNav";
import "./ajustes.css";

export const metadata: Metadata = { title: "Ajustes | Modula" };

export default function Ajustes() {
  return (
    <>
      <TopNav />
      <main className="settings">
        <div>
          <h1>Ajustes</h1>
          <p className="doc-lead">Salvos na hora e só neste aparelho. Não precisa de conta.</p>
        </div>
        <Settings />
      </main>
    </>
  );
}
