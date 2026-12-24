"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { chartAnchor } from "@/config/charts";
import { ReviewButton } from "./ReviewButton";

export interface Table {
  head: string[];
  rows: (string | number)[][];
}

interface Props {
  title: string;
  /** Name for links to this chart, when the title changes. */
  anchor?: string;
  /** One line on how to read it. */
  reading: ReactNode;
  controls?: ReactNode;
  legend?: { name: string; color: string; dashed?: boolean; value?: string }[];
  /** Rows shown by the “View data” button. */
  table?: Table;
  note?: ReactNode;
  /** Sentences of the “Prism review”. Written only when the reader opens it. */
  review?: () => string[];
  /** Id of the measure on the Methods page that explains this chart. */
  method?: string;
  className?: string;
  children: ReactNode;
}

/** The frame around every chart: title, controls, legend, data table and label. */
export function ChartCard({ title, anchor = title, reading, controls, legend, table, note, review, method, className = "", children }: Props) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section id={chartAnchor(anchor)} className={`flex min-w-0 scroll-mt-24 flex-col card p-5 sm:p-6 ${className}`}>
      {/* The review stays in the corner; on phones the controls take the full width below. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="contents sm:flex sm:flex-wrap sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <h3 className="text-[1.1875rem] leading-snug">{title}</h3>
            <p className="mt-1 max-w-prose text-sm text-muted">{reading}</p>
          </div>
          {controls && <div className="order-last col-span-2 min-w-0 max-w-full">{controls}</div>}
        </div>
        {review && <ReviewButton title={title} review={review} />}
      </div>
      {legend && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          {legend.map((l) => (
            <li key={l.name} className="flex items-center gap-2">
              <span aria-hidden="true" className="w-5" style={{ borderTop: `3px ${l.dashed ? "dashed" : "solid"} ${l.color}` }} />
              {l.name}{l.value && <span className="font-semibold text-ink">{l.value}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-1 flex-col justify-center has-[>ol:only-child]:justify-start has-[>ul:only-child]:justify-start">
        {showTable && table ? <DataTable table={table} title={title} /> : children}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line pt-3 text-sm text-muted">
        <p className="min-w-0 flex-1 basis-56">{note} {method && <Link href={`/methods/#${method}`} className="tap whitespace-nowrap underline underline-offset-4 hover:text-ink">How this is calculated</Link>}</p>
        {table && (
          <button type="button" onClick={() => setShowTable(!showTable)} className="min-h-9 shrink-0 rounded-card border border-line px-3 font-medium text-ink hover:border-brand hover:text-brand">
            {showTable ? "View chart" : "View data"}
          </button>
        )}
      </div>
    </section>
  );
}

function DataTable({ table, title }: { table: Table; title: string }) {
  return (
    <div className="relative max-h-96 overflow-auto border-y border-line" tabIndex={0} role="region" aria-label={`Data for ${title}`}>
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-mist">
          <tr>
            {table.head.map((h, i) => (
              <th key={h} scope="col" className={`px-3 py-2 font-semibold ${i ? "text-right" : "text-left"}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, k) => (
            <tr key={k} className="border-t border-line">
              {r.map((c, i) => (
                <td key={i} className={`px-3 py-1.5 whitespace-nowrap ${i ? "text-right" : "text-left"}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
