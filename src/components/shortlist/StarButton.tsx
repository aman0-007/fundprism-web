"use client";

import { toggleShortlist, useShortlist } from "@/lib/shortlist";

/** Adds a fund to the shortlist, or takes it off. */
export function StarButton({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const on = useShortlist().includes(id);
  const label = on ? `Remove ${name} from your shortlist` : `Add ${name} to your shortlist`;
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={on ? "On your shortlist" : "Add to your shortlist"} onClick={() => toggleShortlist(id)} className={`grid size-11 shrink-0 place-items-center rounded-card hover:bg-mist ${on ? "text-amber" : "text-muted hover:text-ink"} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />
      </svg>
    </button>
  );
}
