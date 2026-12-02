import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Modula",
    short_name: "Modula",
    description: "Para onde vai o próximo acorde: resolução, empréstimo, tonicalização e modulação.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#1c1813",
    theme_color: "#1c1813",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
