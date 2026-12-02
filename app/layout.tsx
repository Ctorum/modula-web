import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import { SwRegister } from "@/components/SwRegister";
import "./globals.css";

const ui = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-ui-next", display: "swap" });
const chord = Newsreader({ subsets: ["latin"], variable: "--font-chord-next", display: "swap", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Modula: para onde vai o próximo acorde",
  description: "Toque ou digite um acorde e veja os caminhos: resolução, empréstimo modal, dominantes secundários e modulação, com som e explicação.",
  appleWebApp: { capable: true, title: "Modula", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#1c1813" },
    { media: "(prefers-color-scheme: light)", color: "#f4efe6" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${ui.variable} ${chord.variable}`}>
      <body suppressHydrationWarning>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
