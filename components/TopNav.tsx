"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountNav } from "./AccountNav";

const LINKS = [
  ["/aprender", "Aprender"],
  ["/progressoes", "Progressões"],
  ["/ajustes", "Ajustes"],
] as const;

export function TopNav({ className = "", onBrand }: { className?: string; onBrand?: () => void }) {
  const path = usePathname();
  return (
    <header className={`top ${className}`}>
      <Link href="/" className="brand" onClick={onBrand}>Modula</Link>
      <nav className="top-nav" aria-label="Principal">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
        <AccountNav />
      </nav>
    </header>
  );
}
