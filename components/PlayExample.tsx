"use client";
import { playSequence } from "@/lib/audio";
import { parseChord } from "@/lib/theory/chord";

export function PlayExample({ chords }: { chords: string[] }) {
  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={() => playSequence(chords.map(parseChord).flatMap((r) => (r.ok ? [r.chord] : [])))}
    >
      Ouvir {chords.join(" ")}
    </button>
  );
}
