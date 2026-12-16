"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Collection", end: true },
  { href: "/forge", label: "Forge it" },
  { href: "/batch", label: "Batch" },
  { href: "/gallery", label: "Gallery" },
  { href: "/mine", label: "My rack" },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand">
          <svg className="mark" viewBox="0 0 48 48" aria-hidden="true">
            <path d="M7 34h34v6H7z" fill="#23282f" stroke="#ff6a1a" strokeWidth="1.4" />
            <path d="M11 34V23h7l6-8 6 8h7v11" fill="#3c434c" stroke="#e4ddd2" strokeWidth="1.4" />
            <path d="M24 7c2.2 4 2.2 6.2 0 10-2.2-3.8-2.2-6 0-10z" fill="#ff6a1a" />
            <path d="M24 5.5c1.2 2.6 1.2 4 0 6.4-1.2-2.4-1.2-3.8 0-6.4z" fill="#ffe0b8" />
          </svg>
          <span>
            <span className="brand-name">Forge</span>
            <span className="brand-kicker">Quote foundry</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Primary">
          {LINKS.map((link) => {
            const on = link.end ? path === link.href : path === link.href || path.startsWith(`${link.href}/`);
            return (
              <Link key={link.href} href={link.href} className="nav-link" aria-current={on ? "page" : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="heat-seam" aria-hidden="true" />
    </header>
  );
}
