import type { Metadata } from "next";
import { Progressoes } from "@/components/progressoes/Progressoes";
import { TopNav } from "@/components/TopNav";

export const metadata: Metadata = { title: "Progressões | Modula" };

export default function Page() {
  return (
    <>
      <TopNav />
      <Progressoes />
    </>
  );
}
