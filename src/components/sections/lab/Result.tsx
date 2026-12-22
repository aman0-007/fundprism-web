"use client";

import type { ReactNode } from "react";
import { ChartCard, type Table } from "@/components/charts/ChartCard";
import type { Line } from "@/components/charts/LineChart";
import { Facts } from "@/components/sections/fund/tabs/shared";

export interface Working {
  formula: string;
  /** The same formula with this result's numbers in it. */
  filled: string;
}

interface Props {
  title: string;
  reading: string;
  facts: { label: string; value: string; note?: string }[];
  working: Working[];
  legend?: Pick<Line, "name" | "color" | "dashed">[];
  table: Table;
  note?: string;
  children: ReactNode;
}

/** The answer, the chart behind it, then the arithmetic. */
export function Result({ title, reading, facts, working, legend, table, note, children }: Props) {
  return (
    <div className="space-y-6">
      <Facts items={facts} />
      <ChartCard title={title} reading={reading} legend={legend} table={table} note={note}>{children}</ChartCard>
      <section className="rounded-card bg-mist p-4 sm:p-5">
        <h3 className="text-lg">How it was worked out</h3>
        <dl className="mt-3 space-y-4">
          {working.map((w) => (
            <div key={w.formula}>
              <dt className="font-semibold">{w.formula}</dt>
              <dd className="mt-1 break-words text-muted">{w.filled}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

export function Unavailable({ children }: { children: ReactNode }) {
  return <p className="rounded-card border border-line p-6">{children}</p>;
}
