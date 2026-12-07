import type { Metadata } from "next";
import { TopNav } from "@/components/TopNav";
import { ReviewQueue } from "@/components/review/ReviewQueue";
import "./review.css";

export const metadata: Metadata = { title: "Revisão de formas | Modula" };

export default function Review() {
  return (
    <>
      <TopNav className="rv-top" />
      <ReviewQueue />
    </>
  );
}
