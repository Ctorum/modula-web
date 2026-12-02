import { chordParts, chordText, type Chord } from "@/lib/theory/chord";
import type { Prefs } from "@/lib/theory/names";

export function ChordName({ chord, prefs }: { chord: Chord; prefs: Prefs }) {
  const x = chordParts(chord, prefs);
  const m = /^(m)(?!aj)(.*)$/.exec(x.sym);
  return (
    <span className="chord">
      <span className="sr">{chordText(chord, prefs)}</span>
      <span aria-hidden="true">
        <span className="chord-root">{x.letter}</span>
        {x.acc && <span className="chord-acc">{x.acc}</span>}
        {m ? (
          <>
            <span className="chord-m">m</span>
            {m[2] && <sup className="chord-q">{m[2]}</sup>}
          </>
        ) : (
          x.sym && <sup className="chord-q">{x.sym}</sup>
        )}
        {x.bass && <span className="chord-bass">/{x.bass}</span>}
      </span>
    </span>
  );
}
