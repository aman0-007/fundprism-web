import type { ReactNode } from "react";
import { EvidenceButton } from "@/components/evidence/EvidenceProvider";
import type { Evidence } from "@/lib/evidence";
import { pct } from "@/lib/format";

/** Two cards side by side on wide screens. Give a card `xl:col-span-2` to fill the row. */
export const TabGrid = ({ children }: { children: ReactNode }) => <div className="grid min-w-0 content-start gap-5 xl:grid-cols-2">{children}</div>;

/** Shown in place of a chart, with the reason. */
export const NotShown = ({ children }: { children: ReactNode }) => <p className="border-y border-line py-8">{children}</p>;

export const wide = "xl:col-span-2";
export const whole = (v: number) => pct(v, 0);
export const two = (v: number) => pct(v, 2);

export function Facts({ items }: { items: { label: string; value: string; note?: string; evidence?: () => Evidence | null }[] }) {
  return (
    <dl className={`grid grid-cols-2 gap-x-6 gap-y-4 xl:col-span-2 ${items.length === 5 ? "sm:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4"}`}>
      {items.map((s) => (
        <div key={s.label}>
          <dt className="text-sm text-muted">{s.label}</dt>
          <dd className="wide text-2xl font-semibold">{s.evidence ? <EvidenceButton evidence={s.evidence}>{s.value}</EvidenceButton> : s.value}</dd>
          {s.note && <dd className="text-sm text-muted">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
