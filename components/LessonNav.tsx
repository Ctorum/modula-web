"use client";
import { useEffect } from "react";

/** Mesmo corte do CSS: acima dele há índice lateral e só a lição aberta aparece. */
const WIDE = "(min-width: 1024px)";

/** Abre a lição apontada pelo link (/aprender#pivo), marca a atual no índice e, na tela larga, não deixa fechá-la. */
export function LessonNav() {
  useEffect(() => {
    const mark = () => {
      const id = document.querySelector("details.lesson[open]")?.id;
      document.querySelectorAll(".toc a").forEach((a) => {
        if (a.getAttribute("href") === `#${id}`) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    const open = (hash: string) => {
      const el = document.getElementById(hash.slice(1));
      if (!(el instanceof HTMLDetailsElement)) return;
      el.open = true;
      el.scrollIntoView();
    };
    const onHash = () => open(location.hash);
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest(".lesson[open] > summary") && matchMedia(WIDE).matches) return e.preventDefault();
      // clicar de novo no mesmo link não dispara hashchange
      const a = t.closest('a[href^="#"]');
      if (a && a.getAttribute("href") === location.hash) open(location.hash);
    };
    // na tela larga sempre há uma lição aberta, mesmo vindo do celular com todas fechadas
    const ensure = () => {
      const first = document.querySelector<HTMLDetailsElement>("details.lesson");
      if (matchMedia(WIDE).matches && !document.querySelector("details.lesson[open]") && first) first.open = true;
    };
    const media = matchMedia(WIDE);
    onHash();
    ensure();
    mark();
    addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    document.addEventListener("toggle", mark, true);
    media.addEventListener("change", ensure);
    return () => {
      removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
      document.removeEventListener("toggle", mark, true);
      media.removeEventListener("change", ensure);
    };
  }, []);
  return null;
}
