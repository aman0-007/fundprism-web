import type { ReactNode } from "react";
import { EvidenceButton } from "@/components/evidence/EvidenceProvider";
import type { Evidence } from "@/lib/evidence";
import { day, pct } from "@/lib/format";
import type { Series } from "@/types";

/** Two cards side by side on wide screens. Give a card `xl:col-span-2` to fill the row. */
export const TabGrid = ({ children }: { children: ReactNode }) => <div className="arrive-cards grid min-w-0 content-start gap-5 xl:grid-cols-2">{children}</div>;

/** Shown in place of a chart, with the reason. */
export const NotShown = ({ children }: { children: ReactNode }) => <p className="border-y border-line py-8">{children}</p>;

/** Looks up a series by date; undefined on days it does not cover. */
export const valueOn = (s: Series) => {
  const byDate = new Map(s.dates.map((d, i) => [d, s.values[i]]));
  return (date: string) => byDate.get(date);
};
/** Added to a note when the index line begins after the fund's. */
export const lateIndex = (name: string, index: Series, start: string) =>
  !index.dates.length ? ` There are no ${name} prices for this period.` : index.dates[0] > start ? ` ${name} prices begin on ${day(index.dates[0])}.` : "";

export const wide = "xl:col-span-2";
export const whole = (v: number) => pct(v, 0);
export const two = (v: number) => pct(v, 2);

export function Facts({ items }: { items: { label: string; value: string; note?: string; evidence?: () => Evidence | null }[] }) {
  return (
    <dl className={`grid grid-cols-2 gap-3 xl:col-span-2 ${items.length === 5 ? "sm:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4"}`}>
      {items.map((s) => (
        <div key={s.label} className="card px-3.5 py-3.5 sm:px-4">
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd className={`display mt-0.5 leading-tight font-semibold ${s.value.length > 11 ? "whitespace-nowrap text-[1.0625rem] sm:text-2xl" : "text-2xl"}`}>{s.evidence ? <EvidenceButton evidence={s.evidence}>{s.value}</EvidenceButton> : s.value}</dd>
          {s.note && <dd className="mt-1 text-sm text-muted">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
