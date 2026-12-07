"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChordName } from "@/components/ChordName";
import { useSession } from "@/lib/session";
import type { Saved } from "@/lib/storage";
import { chordFromId, chordText } from "@/lib/theory/chord";
import type { Prefs } from "@/lib/theory/names";
import { nameFor } from "./Entry";

const ICONS = { earlier: "M10 3L5 8l5 5", later: "M6 3l5 5-5 5", remove: "M4 4l8 8M12 4l-8 8" };

const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[name]} /></svg>
);

type Props = { item: Saved; prefs: Prefs; onSave: (next: Saved) => Promise<void>; onCancel: () => void };

export function Editor({ item, prefs, onSave, onCancel }: Props) {
  const user = useSession()?.user;
  const [name, setName] = useState(item.name);
  const [parts, setParts] = useState(() => item.chords.map((id, k) => ({ k, id, form: item.forms?.[k] ?? null })));
  const [shared, setShared] = useState(item.public === true);
  const [busy, setBusy] = useState(false);
  const [announce, setAnnounce] = useState("");
  const list = useRef<HTMLOListElement>(null);

  const label = (id: string) => {
    const chord = chordFromId(id);
    return chord ? chordText(chord, prefs) : "acorde desconhecido";
  };
  const focus = (k: number, action: string) => list.current?.querySelector<HTMLElement>(`[data-k="${k}"][data-a="${action}"]`)?.focus();

  const move = (i: number, by: -1 | 1, action: string) => {
    const to = i + by;
    if (to < 0 || to >= parts.length) return;
    const next = [...parts];
    [next[i], next[to]] = [next[to], next[i]];
    flushSync(() => {
      setParts(next);
      setAnnounce(`${label(parts[i].id)} agora é o ${to + 1}º de ${parts.length}.`);
    });
    focus(parts[i].k, action);
  };

  const remove = (i: number) => {
    if (parts.length < 2) return;
    const next = parts.filter((_, j) => j !== i);
    flushSync(() => {
      setParts(next);
      setAnnounce(`${label(parts[i].id)} removido.`);
    });
    focus(next[Math.min(i, next.length - 1)].k, "remove");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const chords = parts.map((p) => p.id);
    await onSave({
      ...item,
      name: nameFor(item, name, chords, prefs),
      chords,
      forms: item.forms && parts.map((p) => p.form),
      public: user ? shared : item.public,
    });
    setBusy(false);
  };

  return (
    <form className="prog prog-edit form" aria-label="Editar progressão" onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <label>
        <span className="label">Nome</span>
        <input type="text" value={name} maxLength={1000} autoFocus onChange={(e) => setName(e.target.value)} />
      </label>
      <fieldset className="prog-chords">
        <legend className="label">Acordes</legend>
        <ol ref={list}>
          {parts.map((p, i) => {
            const chord = chordFromId(p.id);
            const who = `${label(p.id)}, posição ${i + 1}`;
            return (
              <li key={p.k}>
                {chord ? <ChordName chord={chord} prefs={prefs} /> : <span className="chord">?</span>}
                <span className="prog-tools">
                  <button type="button" className="icon-btn" data-k={p.k} data-a="earlier" aria-label={`Mover para antes: ${who}`} aria-disabled={i === 0} onClick={() => move(i, -1, "earlier")}><Icon name="earlier" /></button>
                  <button type="button" className="icon-btn" data-k={p.k} data-a="later" aria-label={`Mover para depois: ${who}`} aria-disabled={i === parts.length - 1} onClick={() => move(i, 1, "later")}><Icon name="later" /></button>
                  <button type="button" className="icon-btn" data-k={p.k} data-a="remove" aria-label={`Remover: ${who}`} aria-disabled={parts.length === 1} onClick={() => remove(i)}><Icon name="remove" /></button>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="hint">Pelo menos um acorde. Para trocar acordes, tom ou capo, use “Abrir no explorador”.</p>
        <p className="sr" role="status">{announce}</p>
      </fieldset>
      {user ? (
        <fieldset className="radio" aria-describedby={`v-${item.id}`}>
          <legend>Quem pode ver</legend>
          <label>
            <input type="radio" name={`vis-${item.id}`} checked={!shared} onChange={() => setShared(false)} />
            <span>Privada, só você</span>
          </label>
          <label>
            <input type="radio" name={`vis-${item.id}`} checked={shared} onChange={() => setShared(true)} />
            <span>Pública</span>
          </label>
          <p id={`v-${item.id}`} className="prog-explain" role="status">
            {!shared ? (
              "Ninguém além de você vê esta progressão."
            ) : user.name ? (
              <>Ao salvar, qualquer pessoa com conta no Modula poderá ver esta progressão com o seu nome: <strong>{user.name}</strong>.</>
            ) : (
              <>Ao salvar, qualquer pessoa com conta no Modula poderá ver esta progressão, assinada como “Sem nome”. Você pode definir um nome em <Link href="/conta">Conta</Link>.</>
            )}
          </p>
        </fieldset>
      ) : null}
      <div className="prog-actions">
        <button type="submit" className="btn btn-primary" aria-disabled={busy}>{busy ? "Salvando…" : user && shared && !item.public ? "Salvar e publicar" : "Salvar alterações"}</button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
