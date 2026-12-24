"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChartCard, type Table } from "@/components/charts/ChartCard";
import type { Line } from "@/components/charts/LineChart";
import { Facts } from "@/components/sections/fund/tabs/shared";

/** Id of the place above the choices where phones keep the result in view. */
export const ANSWER = "lab-answer";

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
      {createPortal(
        <dl className="card grid grid-cols-2 gap-4 px-4 py-2.5 shadow-md">
          {facts.slice(0, 2).map((f) => <div key={f.label} className="min-w-0"><dt className="truncate text-sm text-muted">{f.label}</dt><dd className="text-lg leading-tight font-semibold">{f.value}</dd></div>)}
        </dl>,
        document.getElementById(ANSWER)!,
      )}
      <Facts items={facts} />
      <ChartCard title={title} reading={reading} legend={legend} table={table} note={note}>{children}</ChartCard>
      <section className="card p-5">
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
  return <p className="card p-6">{children}</p>;
}
