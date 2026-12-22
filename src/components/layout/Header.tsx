"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PAGES } from "@/config/navigation";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const section = (path: string) => path.split("/")[1];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = PAGES.map((p) => {
    const current = section(path) === section(p.href);
    return (
      <Link
        key={p.href}
        href={p.href}
        onClick={() => setOpen(false)}
        aria-current={current ? "page" : undefined}
        className={`block py-3 font-medium lg:rounded-card lg:px-3 lg:py-2 lg:text-[0.9375rem] ${current ? "text-brand lg:bg-mist" : "text-muted hover:text-ink"}`}
      >
        {p.name}
      </Link>
    );
  });

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="FundPrism home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-auto hidden gap-1 lg:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-3">
        <ThemeToggle />
        <button
          type="button"
          className="rounded-card border border-line px-3 py-2 font-medium lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-line px-4 py-2 sm:px-6 lg:hidden">
          {links}
        </nav>
      )}
    </header>
  );
}
