"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { FUND_TABS, fundHref } from "@/config/navigation";

/** Sidebar on wide screens, a sideways-scrolling row on phones. Both stay in view while the page scrolls. */
export function FundTabs({ fund }: { fund: string }) {
  const current = usePathname().split("/")[3] || "overview";
  const row = useRef<HTMLElement>(null);

  // On phones, bring the open tab into view.
  useEffect(() => {
    const link = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (link && row.current) row.current.scrollLeft = link.offsetLeft - 16;
  }, [current]);

  return (
    <nav ref={row} aria-label="Fund sections" data-fund-tabs className="sticky top-16 z-20 -mx-4 overflow-x-auto border-b border-line bg-canvas px-4 py-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:overflow-visible lg:border-0 lg:p-0">
      <ul className="flex gap-1 lg:sticky lg:top-24 lg:flex-col">
        {FUND_TABS.map((t) => (
          <li key={t.id} className="shrink-0">
            <Link
              href={fundHref(fund, t.id)}
              aria-current={t.id === current ? "page" : undefined}
              className={`block rounded-card px-3 py-2.5 whitespace-nowrap ${t.id === current ? "bg-paper font-semibold text-brand shadow-sm ring-1 ring-line" : "font-medium text-muted hover:text-ink"}`}
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
