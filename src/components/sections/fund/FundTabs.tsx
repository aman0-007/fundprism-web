"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { FUND_TABS, fundHref } from "@/config/navigation";

/** Sidebar on wide screens, a sideways-scrolling row on phones. */
export function FundTabs({ fund }: { fund: string }) {
  const current = usePathname().split("/")[3] || "overview";
  const row = useRef<HTMLElement>(null);

  // On phones, bring the open tab into view.
  useEffect(() => {
    const link = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (link && row.current) row.current.scrollLeft = link.offsetLeft - 16;
  }, [current]);

  return (
    <nav ref={row} aria-label="Fund sections" className="relative -mx-4 overflow-x-auto border-b border-line px-4 pb-2 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0">
      <ul className="flex gap-1 lg:sticky lg:top-24 lg:flex-col">
        {FUND_TABS.map((t) => (
          <li key={t.id} className="shrink-0">
            <Link
              href={fundHref(fund, t.id)}
              aria-current={t.id === current ? "page" : undefined}
              className={`block rounded-card px-3 py-2.5 whitespace-nowrap ${t.id === current ? "bg-ink font-semibold text-white" : "font-medium hover:bg-mist"}`}
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
