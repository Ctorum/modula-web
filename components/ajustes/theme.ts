export function applyTheme() {
  let theme;
  try {
    theme = JSON.parse(localStorage.getItem("modula:prefs") ?? "{}").theme;
  } catch {}
  const light = theme === "light" || (theme !== "dark" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = light ? "#f4efe6" : "#1c1813";
}
