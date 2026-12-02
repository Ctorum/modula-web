import type { Metadata } from "next";
import Link from "next/link";
import { Conceitos } from "@/components/Conceitos";

export const metadata: Metadata = { title: "Conceitos | Modula" };

export default function Page() {
  return (
    <>
      <header className="top">
        <Link href="/" className="brand">Modula</Link>
        <nav className="top-nav" aria-label="Principal">
          <Link href="/">Explorar acordes</Link>
        </nav>
      </header>
      <Conceitos />
    </>
  );
}
