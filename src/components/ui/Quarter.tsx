import type { ReactNode } from "react";
import { QUARTILE } from "@/config/theme";
import type { Quartile } from "@/lib/calculations/peers";

/** A coloured label for the quarter of its category a fund is in. Says the quarter unless given something better, such as the rank. */
export function QuarterTag({ quarter, children }: { quarter: Quartile; children?: ReactNode }) {
  const q = QUARTILE[quarter];
  return (
    <span className="rounded-[4px] px-1.5 py-0.5 text-sm font-semibold whitespace-nowrap" title={q.name} style={{ background: q.fill, color: q.text }}>
      {children ?? q.name}
      {children && <span className="sr-only">, {q.name.toLowerCase()}</span>}
    </span>
  );
}

/** The four colours and what they mean. */
export function QuarterKey({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 text-sm ${className}`}>
      {Object.values(QUARTILE).map((q) => <li key={q.name} className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-[3px]" style={{ background: q.fill }} />{q.name}</li>)}
    </ul>
  );
}
