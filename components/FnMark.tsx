import type { Fn } from "@/lib/theory/key";

// Forma + cor: a função nunca depende só da cor.
const SHAPE: Record<Fn, React.ReactNode> = {
  T: <circle cx="6" cy="6" r="4.5" fill="currentColor" />,
  S: <path d="M6 1 11 6 6 11 1 6Z" fill="currentColor" />,
  D: <path d="M6 1.2 11 10.6H1Z" fill="currentColor" />,
  B: <path d="M6 1.4 10.6 6 6 10.6 1.4 6Z" fill="none" stroke="currentColor" strokeWidth="1.6" />,
  X: <circle cx="6" cy="6" r="3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 1.6" />,
  M: <path d="M1.5 6h8M6.5 2.2 10.3 6 6.5 9.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
};

export function FnMark({ fn }: { fn: Fn }) {
  return (
    <svg className={`fn fn-${fn}`} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      {SHAPE[fn]}
    </svg>
  );
}
