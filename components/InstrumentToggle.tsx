"use client";
import { usePrefs } from "@/lib/storage";

export function InstrumentToggle() {
  const [prefs, setPrefs] = usePrefs();
  return (
    <div className="seg" role="group" aria-label="Instrumento">
      {(["piano", "guitar"] as const).map((ins) => (
        <button key={ins} type="button" aria-pressed={prefs.instrument === ins} onClick={() => setPrefs({ ...prefs, instrument: ins })}>{ins === "piano" ? "Piano" : "Violão"}</button>
      ))}
    </div>
  );
}
