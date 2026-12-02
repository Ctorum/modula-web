import type { Metadata } from "next";
import Link from "next/link";
import { PlayExample } from "@/components/PlayExample";
import { CONCEPTS } from "@/lib/theory/concepts";

export const metadata: Metadata = { title: "Conceitos | Modula" };

export default function Conceitos() {
  return (
    <>
      <header className="top">
        <Link href="/" className="brand">Modula</Link>
        <nav className="top-nav" aria-label="Principal">
          <Link href="/">Explorar acordes</Link>
        </nav>
      </header>
      <main className="doc">
        <h1>Conceitos</h1>
        <p className="doc-lead">Cada um com um exemplo para ouvir. Os exemplos estão em C maior.</p>
        {Object.entries(CONCEPTS).map(([id, c]) => (
          <article key={id} id={id} className="concept-doc">
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            <p className="hint">{c.example.note}</p>
            <PlayExample chords={c.example.chords} />
          </article>
        ))}
      </main>
    </>
  );
}
