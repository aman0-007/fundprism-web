"use client";

import { useGoToFund } from "@/components/search/FundSearch";
import { SearchIcon } from "@/components/search/SearchIcon";

export function HeroSearch({ count }: { count: number }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={useGoToFund()} className="flex min-h-12 sm:mt-8 sm:min-h-14 w-full max-w-[29rem] items-center gap-3 rounded-card border border-field bg-paper px-4 text-left text-muted sm:text-lg hover:border-brand">
      <SearchIcon />
      Search {count} funds by name
    </button>
  );
}
