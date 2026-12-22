"use client";

import { useGoToFund } from "@/components/search/FundSearch";
import { SearchIcon } from "@/components/search/SearchIcon";

export function HeroSearch({ count }: { count: number }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={useGoToFund()} className="mt-8 flex min-h-14 w-full max-w-[29rem] items-center gap-3 rounded-card border border-field bg-paper px-4 text-left text-lg text-muted hover:border-brand">
      <SearchIcon />
      Search {count} funds by name
    </button>
  );
}
