"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

export interface Table {
  head: string[];
  rows: (string | number)[][];
}

interface Props {
  title: string;
  /** One line on how to read it. */
  reading: ReactNode;
  controls?: ReactNode;
  legend?: { name: string; color: string; dashed?: boolean }[];
  /** Rows shown by the “View data” button. */
  table?: Table;
  note?: ReactNode;
  /** Id of the measure on the Methods page that explains this chart. */
  method?: string;
  className?: string;
  children: ReactNode;
}

/** The frame around every chart: title, controls, legend, data table and label. */
export function ChartCard({ title, reading, controls, legend, table, note, method, className = "", children }: Props) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section className={`flex min-w-0 flex-col rounded-card border border-line bg-paper p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="text-lg leading-snug">{title}</h3>
          <p className="mt-1 max-w-prose text-sm text-muted">{reading}</p>
        </div>
        {controls}
      </div>
      {legend && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {legend.map((l) => (
            <li key={l.name} className="flex items-center gap-2">
              <span aria-hidden="true" className="w-5" style={{ borderTop: `3px ${l.dashed ? "dashed" : "solid"} ${l.color}` }} />
              {l.name}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex-1">
        {showTable && table ? <DataTable table={table} title={title} /> : children}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted">
        <p>Sample data. {note} {method && <Link href={`/methods/#${method}`} className="whitespace-nowrap underline underline-offset-4 hover:text-ink">How this is calculated</Link>}</p>
        {table && (
          <button type="button" onClick={() => setShowTable(!showTable)} className="min-h-9 font-medium text-brand underline underline-offset-4 hover:text-brand-dark">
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
