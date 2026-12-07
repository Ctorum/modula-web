import type { Metadata } from "next";
import { Favoritos } from "@/components/favoritos/Favoritos";
import { TopNav } from "@/components/TopNav";

export const metadata: Metadata = { title: "Favoritos | Modula" };

export default function Page() {
  return (
    <>
      <TopNav />
      <Favoritos />
    </>
  );
}
