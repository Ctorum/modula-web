"use client";
import { useLayoutEffect } from "react";
import { usePrefs } from "@/lib/storage";
import { applyTheme } from "./theme";

export function ThemeSync() {
  const [{ theme }] = usePrefs();
  useLayoutEffect(() => {
    applyTheme();
    const os = matchMedia("(prefers-color-scheme: light)");
    os.addEventListener("change", applyTheme);
    return () => os.removeEventListener("change", applyTheme);
  }, [theme]);
  return null;
}
