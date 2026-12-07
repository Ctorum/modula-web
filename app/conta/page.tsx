import type { Metadata } from "next";
import { Account } from "@/components/conta/Account";
import { TopNav } from "@/components/TopNav";

export const metadata: Metadata = { title: "Conta | Modula" };

export default function AccountPage() {
  return (
    <>
      <TopNav />
      <main className="sheet conta">
        <h1>Conta</h1>
        <Account />
      </main>
    </>
  );
}
