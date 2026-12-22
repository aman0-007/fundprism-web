import type { ReactNode } from "react";

/** A small table: names on the left, figures on the right. */
export function PlainTable({ head, rows, label, wide = false }: { head: string[]; rows: ReactNode[][]; label: string; wide?: boolean }) {
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      <table className={`w-full text-sm ${wide ? "min-w-[36rem] sm:min-w-[44rem]" : head.length > 3 ? "min-w-[32rem]" : ""}`}>
        <thead>
          <tr className="text-muted">{head.map((h, i) => <th key={h} scope="col" className={`py-2 font-normal ${i ? "pl-4 text-right" : "text-left"}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={k} className="border-t border-line">
              {r.map((v, i) => (i ? <td key={i} className="py-2 pl-4 text-right">{v}</td> : <th key={i} scope="row" className={`py-2 text-left font-medium ${wide ? "max-sm:max-w-36" : ""}`}>{v}</th>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
