"use client";

import { useShowCurrent } from "@/lib/useShowCurrent";

interface Props<T extends string> {
  label: string;
  options: readonly { id: T; name: string; disabled?: boolean }[];
  value: T;
  onChange: (id: T) => void;
}

/** A row of choices where exactly one is on. */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  const row = useShowCurrent<HTMLDivElement>(value, "[aria-pressed=true]");
  return (
    <div ref={row} role="group" aria-label={label} className="relative inline-flex max-w-full overflow-x-auto rounded-card border border-line bg-canvas p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          disabled={o.disabled}
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={`min-h-9 rounded-[6px] px-3 text-sm font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
            o.id === value ? "bg-paper text-brand shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"
          }`}
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}
