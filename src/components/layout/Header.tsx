"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useGoToFund } from "@/components/search/FundSearch";
import { SearchIcon } from "@/components/search/SearchIcon";
import { PAGES } from "@/config/navigation";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const section = (path: string) => path.split("/")[1];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const search = useGoToFund();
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
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 max-[350px]:pr-2 sm:px-6">
        <Link href="/" aria-label="FundPrism home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-auto hidden gap-1 lg:flex">{links}</nav>
        <div className="ml-auto flex items-center sm:gap-2 lg:ml-3">
        <button
          type="button"
          onClick={search}
          aria-label="Search funds"
          aria-haspopup="dialog"
          aria-keyshortcuts="/ Control+K Meta+K"
          title="Search funds"
          className="flex h-10 min-w-10 items-center justify-center gap-2 rounded-card text-muted hover:bg-mist hover:text-ink xl:w-52 xl:justify-start xl:border xl:border-field xl:px-3 xl:hover:border-brand xl:hover:bg-transparent"
        >
          <SearchIcon />
          <span className="hidden flex-1 text-left text-[0.9375rem] xl:block">Search funds</span>
          <kbd className="hidden rounded-[4px] border border-line px-1.5 font-sans text-sm leading-5 xl:block">/</kbd>
        </button>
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
