"use client";
import { useState } from "react";
import { CapoControl } from "@/components/CapoControl";
import { playChord, resetVoicing } from "@/lib/audio";
import { usePrefs } from "@/lib/storage";
import { DEFAULT_PREFS, type Prefs } from "@/lib/theory/names";

export function Settings() {
  const [prefs, setPrefs] = usePrefs();
  const [before, setBefore] = useState<Prefs | null>(null);
  const set = (change: Partial<Prefs>) => (setPrefs({ ...prefs, ...change }), setBefore(null));
  const isDefault = (Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]).every((k) => prefs[k] === DEFAULT_PREFS[k]);
  const restore = () => {
    if (before) {
      setPrefs(before);
      setBefore(null);
    } else if (!isDefault) {
      setBefore(prefs);
      setPrefs(DEFAULT_PREFS);
    }
  };

  return (
    <>
      <section aria-labelledby="aparencia">
        <h2 id="aparencia">Aparência</h2>
        <Choice label="Tema" hint="Em “Sistema”, segue o modo claro ou escuro do aparelho." value={prefs.theme} onChange={(theme) => set({ theme })} options={[["system", "Sistema"], ["light", "Claro"], ["dark", "Escuro"]]} />
      </section>

      <section aria-labelledby="instrumento">
        <h2 id="instrumento">Instrumento e som</h2>
        <Choice label="Instrumento ao abrir" hint="Com qual instrumento o Modula começa. Você ainda troca quando quiser." value={prefs.startInstrument} onChange={(v) => set(v === "last" ? { startInstrument: v } : { startInstrument: v, instrument: v })} options={[["last", "Último usado"], ["piano", "Piano"], ["guitar", "Violão"]]} />
        <div className="set">
          <div>
            <p className="set-label">Capotraste no violão</p>
            <p className="set-hint">É o mesmo capo do explorador: ele abre nesta casa.</p>
          </div>
          <CapoControl chords={[]} prefs={prefs} onCapo={(capo) => set({ capo })} />
        </div>
        <div className="set">
          <div>
            <label className="set-label" htmlFor="volume">Volume</label>
            <p className="set-hint">Vale para todos os sons do Modula, somado ao volume do aparelho.</p>
          </div>
          <div className="set-volume">
            <input id="volume" type="range" min={0} max={100} step={5} value={prefs.volume} aria-valuetext={`${prefs.volume}%`} onChange={(e) => set({ volume: Number(e.target.value) })} />
            <output htmlFor="volume">{prefs.volume}%</output>
            <button type="button" className="btn btn-quiet" onClick={() => (resetVoicing(), playChord({ root: 0, q: "maj" }))}>Ouvir</button>
          </div>
        </div>
      </section>

      <section aria-labelledby="nomes">
        <h2 id="nomes">Nomes e sugestões</h2>
        <Choice label="Acidentes" value={prefs.accidental} onChange={(accidental) => set({ accidental })} options={[["sharp", "Sustenido ♯"], ["flat", "Bemol ♭"]]} />
        <Choice label="Nomes de tons e notas" value={prefs.solfege ? "s" : "l"} onChange={(v) => set({ solfege: v === "s" })} options={[["l", "Letras (C D E)"], ["s", "Solfejo (Dó Ré Mi)"]]} />
        <Choice label="Acordes sugeridos" hint="Em “Como o atual”, a sugestão tem sétima quando o acorde atual tem." value={prefs.sevenths} onChange={(sevenths) => set({ sevenths })} options={[["auto", "Como o atual"], ["triads", "Tríades"], ["sevenths", "Com sétima"]]} />
      </section>

      <div className="set-restore">
        <button type="button" className="btn btn-quiet" aria-disabled={!before && isDefault} onClick={restore}>{before ? "Desfazer" : "Restaurar padrões"}</button>
        <p role="status" className="set-hint">{before ? "Padrões restaurados." : ""}</p>
      </div>
    </>
  );
}

function Choice<T extends string>({ label, hint, value, onChange, options }: { label: string; hint?: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="set">
      <div>
        <p className="set-label">{label}</p>
        {hint && <p className="set-hint">{hint}</p>}
      </div>
      <div className="seg" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  );
}
