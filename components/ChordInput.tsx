"use client";
import { useId, useMemo, useState } from "react";
import { chordText, parseChord, chordPcs, type Chord } from "@/lib/theory/chord";
import { noteName, type Prefs } from "@/lib/theory/names";

export function ChordInput({ prefs, onSubmit, inputRef }: { prefs: Prefs; onSubmit: (c: Chord) => void; inputRef?: React.Ref<HTMLInputElement> }) {
  const id = useId();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const parsed = useMemo(() => (text.trim() ? parseChord(text) : null), [text]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = parseChord(text);
    if (!r.ok) return setErr(r.error);
    onSubmit(r.chord);
    setText("");
    setErr("");
  };

  return (
    <form className="entry" onSubmit={submit} noValidate>
      <label htmlFor={id} className="label">Digite a cifra</label>
      <div className="field">
        <input
          id={id}
          ref={inputRef}
          value={text}
          onChange={(e) => { setText(e.target.value); setErr(""); }}
          onBlur={() => parsed && !parsed.ok && setErr(parsed.error)}
          placeholder="Cm, F♯7, B♭maj7, Dm7♭5"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={!!err}
          aria-describedby={`${id}-hint`}
        />
        <button type="submit" className="btn btn-primary">Ir</button>
      </div>
      <p id={`${id}-hint`} className={err ? "hint hint-err" : "hint"} role={err ? "alert" : undefined}>
        {err ||
          (parsed?.ok
            ? `${chordText(parsed.chord, prefs)}: ${chordPcs(parsed.chord).map((p) => noteName(p, prefs)).join(" ")}`
            : "Aceita C, Cm, 7, maj7, m7♭5, dim, sus4, C/E, Dó, Sol7...")}
      </p>
    </form>
  );
}
