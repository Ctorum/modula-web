import type { Metadata } from "next";
import Link from "next/link";
import { AccountNav } from "@/components/AccountNav";
import { ReviewQueue } from "@/components/review/ReviewQueue";
import "./review.css";

export const metadata: Metadata = { title: "Revisão de formas | Modula" };

export default function Review() {
  return (
    <>
      <header className="top rv-top">
        <Link href="/" className="brand">Modula</Link>
        <nav className="top-nav" aria-label="Principal">
          <Link href="/">Explorar acordes</Link>
          <AccountNav />
        </nav>
      </header>
      <ReviewQueue />
    </>
  );
}
