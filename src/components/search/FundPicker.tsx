"use client";

import { useId } from "react";
import { SearchIcon } from "./SearchIcon";
import { useFundSearch, type SearchRequest } from "./FundSearch";

interface Props extends Omit<SearchRequest, "title"> {
  label: string;
  /** Name of what is chosen now. */
  name: string | null;
  placeholder?: string;
}

/** Looks like a form field and opens the fund search. */
export function FundPicker({ label, name, placeholder = "Choose a fund", ...request }: Props) {
  const open = useFundSearch();
  const id = useId();
  return (
    <div>
      <p id={`${id}-label`} className="text-sm font-medium">{label}</p>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-name`}
        onClick={() => open({ title: label, ...request })}
        className="mt-1 flex min-h-11 w-full items-center justify-between gap-3 rounded-card border border-field bg-paper px-3 text-left text-base hover:border-brand"
      >
        <span id={`${id}-name`} className={`truncate ${name ? "" : "text-muted"}`} title={name ?? undefined}>{name ?? placeholder}</span>
        <SearchIcon className="size-[1.125rem] text-muted" />
      </button>
    </div>
  );
}
