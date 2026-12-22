"use client";

import { useEvidence } from "@/components/evidence/EvidenceProvider";
import { QUARTILE } from "@/config/theme";
import type { PeriodId } from "@/lib/calculations/returns";
import type { PeerReturns } from "@/lib/data/views";
import { returnEvidence } from "@/lib/evidence";
import { pct } from "@/lib/format";

const PERIODS: PeriodId[] = ["1Y", "3Y", "5Y", "10Y"];

/** A small working piece of the quartile board. Every cell opens its evidence. */
export function TryIt({ peers, shown }: { peers: PeerReturns; shown: string[] }) {
  const show = useEvidence();
  const rows = shown.map((id) => peers.funds.find((f) => f.id === id)!);
  return (
    <div className="card p-5 sm:p-6">
      <p className="font-semibold">Flexi cap funds, return a year</p>
      <p className="text-sm text-muted">Live sample. Select any number.</p>
      <table className="mt-4 w-full table-fixed border-separate border-spacing-[3px] text-sm">
        <thead>
          <tr className="text-muted">
            <th scope="col" className="w-[30%] pb-1 text-left font-medium">Fund</th>
            {PERIODS.map((p) => <th key={p} scope="col" className="pb-1 font-medium">{p}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.id}>
              <th scope="row" className="truncate pr-2 text-left font-medium">{f.name.split(" ")[0]}</th>
              {PERIODS.map((p) => {
                const c = f.cells[p];
                if (!c) return <td key={p} className="rounded-[5px] bg-mist text-center text-xs text-muted">Too new</td>;
                const q = QUARTILE[c.quartile];
                return (
                  <td key={p} className="p-0">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`${f.name}, ${p}: ${pct(c.value)}, ${q.name.toLowerCase()}`}
                      onClick={() => show(returnEvidence(peers, f.id, p))}
                      style={{ background: q.fill, color: q.text }}
                      className="h-11 w-full rounded-[5px] font-semibold hover:outline-2 hover:outline-ink"
                    >
                      {pct(c.value)}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {Object.values(QUARTILE).map((q) => <li key={q.label} className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-[3px]" style={{ background: q.fill }} />{q.name}</li>)}
      </ul>
    </div>
  );
}
