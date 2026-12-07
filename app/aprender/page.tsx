import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/AccountNav";
import { InstrumentToggle } from "@/components/InstrumentToggle";
import { LessonExample } from "@/components/LessonExample";
import { LessonNav } from "@/components/LessonNav";
import { CONCEPTS } from "@/lib/theory/concepts";
import { GLOSSARY, LESSONS } from "@/lib/theory/lessons";

export const metadata: Metadata = { title: "Aprender | Modula" };

const rich = (s: string) => s.split("**").map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t));

const concepts = Object.entries(CONCEPTS);
const PARTS = [
  { id: "formam", title: "Como os acordes se formam", items: LESSONS.map((l) => ({ id: l.id, title: l.title })) },
  { id: "movem", title: "Como os acordes se movem", items: concepts.map(([id, c]) => ({ id, title: c.title })) },
];
const ALL = PARTS.flatMap((p) => p.items);

function Next({ id }: { id: string }) {
  const next = ALL[ALL.findIndex((x) => x.id === id) + 1];
  return next ? <a href={`#${next.id}`} className="btn btn-primary">Próxima: {next.title}</a> : null;
}

export default function Aprender() {
  return (
    <>
      <header className="top">
        <Link href="/" className="brand">Modula</Link>
        <nav className="top-nav" aria-label="Principal">
          <Link href="/">Explorar acordes</Link>
          <AccountNav />
        </nav>
      </header>
      <main className="learn">
        <div className="learn-side">
          <h1>Aprender</h1>
          <p className="doc-lead">Primeiro, como um acorde é montado. Depois, como um acorde leva a outro. Siga na ordem se está começando, ou abra direto o que procura. Tudo tem algo para ouvir e ver.</p>
          <InstrumentToggle />
          <nav className="toc" aria-label="Lições">
            {PARTS.map((part) => (
              <div key={part.id}>
                <p className="toc-h">{part.title}</p>
                <ol>
                  {part.items.map((x) => (
                    <li key={x.id}><a href={`#${x.id}`}><span>{ALL.indexOf(x) + 1}</span>{x.title}</a></li>
                  ))}
                </ol>
              </div>
            ))}
            <a href="#glossario">Glossário</a>
          </nav>
        </div>
        <LessonNav />
        <div className="learn-body">
          <section className="part" aria-labelledby="formam">
            <h2 id="formam">{PARTS[0].title}</h2>
            <div>
              {LESSONS.map((l, n) => (
                <details key={l.id} id={l.id} name="licao" className="lesson" open={n === 0}>
                  <summary><span>{n + 1}</span>{l.title}</summary>
                  <div className="lesson-in">
                    <div className="lesson-text">
                      {l.blocks.map((b, i) =>
                        typeof b === "string" ? (
                          <p key={i}>{rich(b)}</p>
                        ) : (
                          <div key={i} className="table-wrap">
                            <table>
                              <thead><tr>{b.table[0].map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
                              <tbody>{b.table.slice(1).map((r, k) => <tr key={k}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody>
                            </table>
                          </div>
                        ),
                      )}
                      <p className="ex-notes">Fórmula, em semitons: {l.formula}</p>
                    </div>
                    <div className="lesson-ex">
                      {l.examples.map((e, i) => <LessonExample key={i} example={e} />)}
                    </div>
                    <div className="lesson-after">
                      <details className="check">
                        <summary>Confira: {l.check.q}</summary>
                        <p>{l.check.a}</p>
                      </details>
                      <details className="sources">
                        <summary>Fontes</summary>
                        <ul>{l.sources.map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a></li>)}</ul>
                      </details>
                      <Next id={l.id} />
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </section>
          <section className="part" aria-labelledby="movem">
            <h2 id="movem">{PARTS[1].title}</h2>
            <p className="doc-lead">Pressupõe a lição {LESSONS.length}, sobre campo harmônico. Os exemplos partem de C maior.</p>
            <div>
              {concepts.map(([id, c], n) => (
                <details key={id} id={id} name="licao" className="lesson">
                  <summary><span>{LESSONS.length + n + 1}</span>{c.title}</summary>
                  <div className="lesson-in">
                    <div className="lesson-text"><p>{c.text}</p></div>
                    <div className="lesson-ex">
                      <LessonExample degrees example={{ steps: c.example.chords, hear: c.example.note, sharp: c.example.sharp, led: true }} />
                    </div>
                    <div className="lesson-after"><Next id={id} /></div>
                  </div>
                </details>
              ))}
            </div>
          </section>
          <h2 id="glossario">Glossário</h2>
          <dl className="gloss">
            {GLOSSARY.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
          </dl>
        </div>
      </main>
    </>
  );
}
