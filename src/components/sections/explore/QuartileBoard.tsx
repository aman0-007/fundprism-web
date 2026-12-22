"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { QUARTILE } from "@/config/theme";
import { PERIODS, type PeriodId } from "@/lib/calculations/returns";
import type { BoardCell, CategoryView } from "@/lib/data/views";
import { day, pct, points } from "@/lib/format";

const MODES = [
  { id: "return", name: "Return" },
  { id: "rank", name: "Rank" },
  { id: "gap", name: "Gap to median" },
] as const;
type Mode = (typeof MODES)[number]["id"];

const show = (c: BoardCell, mode: Mode) =>
  mode === "return" ? pct(c.value) : mode === "rank" ? `${c.rank} of ${c.count}` : points(c.gapToMedian);

export function QuartileBoard({ view }: { view: CategoryView }) {
  const [mode, setMode] = useState<Mode>("return");
  const [sort, setSort] = useState<PeriodId>("3Y");
  const [open, setOpen] = useState<{ fund: string; period: PeriodId } | null>(null);

  const rows = useMemo(
    () => [...view.rows].sort((a, b) => (a.cells[sort]?.rank ?? 99) - (b.cells[sort]?.rank ?? 99)),
    [view, sort],
  );

  return (
    <section className="mt-6 rounded-card border border-line p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-xl">Quartile board</h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Select a period to sort by it. Select any cell to see how it was ranked. Periods over one year are yearly averages (CAGR).
          </p>
        </div>
        <Segmented label="Show" options={MODES} value={mode} onChange={setMode} />
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {Object.values(QUARTILE).map((q) => (
          <li key={q.label} className="flex items-center gap-2">
            <span className="rounded-[3px] px-1.5 py-0.5 text-xs font-bold" style={{ background: q.fill, color: q.text }}>{q.label}</span>
            {q.name}
          </li>
        ))}
      </ul>

      <div className="relative mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Quartile board, scrolls sideways">
        <table className="w-full min-w-[44rem] table-fixed border-separate border-spacing-0.5 text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 bg-paper pr-3 text-left font-semibold sm:w-56">Fund</th>
              {PERIODS.map((p) => (
                <th key={p.id} scope="col" aria-sort={sort === p.id ? "descending" : undefined}>
                  <button
                    type="button"
                    onClick={() => setSort(p.id)}
                    className={`min-h-9 w-full rounded-[3px] font-semibold ${sort === p.id ? "bg-ink text-white" : "hover:bg-mist"}`}
                  >
                    {p.id}{sort === p.id && <span aria-hidden="true"> ↓</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ fund, cells }) => (
              <tr key={fund.id}>
                <th scope="row" className="sticky left-0 z-10 bg-paper pr-3 text-left font-medium">
                  <Link href={`/funds/${fund.id}/`} className="block underline underline-offset-4 hover:text-brand sm:whitespace-nowrap">
                    {fund.name}
                  </Link>
                </th>
                {PERIODS.map((p) => {
                  const c = cells[p.id];
                  if (!c)
                    return (
                      <td key={p.id} className="bg-mist text-center text-xs text-muted" title={`Launched ${day(fund.launchDate)}`}>
                        Too new
                      </td>
                    );
                  const q = QUARTILE[c.quartile];
                  const selected = open?.fund === fund.id && open.period === p.id;
                  return (
                    <td key={p.id} className="p-0">
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-label={`${fund.name}, ${p.id}: ${show(c, mode)}, ${q.name.toLowerCase()}`}
                        onClick={() => setOpen(selected ? null : { fund: fund.id, period: p.id })}
                        style={{ background: q.fill, color: q.text }}
                        className={`flex min-h-11 w-full flex-col items-center justify-center rounded-[3px] leading-tight whitespace-nowrap ${selected ? "outline-3 outline-offset-1 outline-ink" : ""}`}
                      >
                        <span className="font-semibold">{show(c, mode)}</span>
                        <span className="text-xs">{q.label}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && <Evidence view={view} fundId={open.fund} period={open.period} onClose={() => setOpen(null)} />}
      <p className="mt-4 text-sm text-muted">Sample data. Quartile = rank ÷ number of funds × 4, rounded up.</p>
    </section>
  );
}

/** How one cell was ranked: every eligible peer in order, with the dates used. */
function Evidence({ view, fundId, period, onClose }: { view: CategoryView; fundId: string; period: PeriodId; onClose: () => void }) {
  const row = view.rows.find((r) => r.fund.id === fundId)!;
  const cell = row.cells[period]!;
  const peers = view.rows
    .flatMap((r) => (r.cells[period] ? [{ fund: r.fund, cell: r.cells[period]! }] : []))
    .sort((a, b) => a.cell.rank - b.cell.rank);
  const max = Math.max(...peers.map((p) => Math.abs(p.cell.value)));
  const dates = view.periods[period];

  return (
    <div className="mt-5 border-t-2 border-ink pt-4" role="region" aria-label="How this figure was ranked" aria-live="polite">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-lg">{row.fund.name} over {period}: {pct(cell.value, 2)}</h3>
        <button type="button" onClick={onClose} className="min-h-9 font-medium text-brand underline underline-offset-4">Close</button>
      </div>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Ranked {cell.rank} of {cell.count}, so {cell.rank} ÷ {cell.count} × 4 = {((cell.rank / cell.count) * 4).toFixed(2)}, which rounds up to Q{cell.quartile}.
        That is {points(cell.gapToMedian, 2)} against the category median. NAV dates: {day(dates.from)} to {day(dates.to)}.
      </p>
      <ol className="mt-4 grid gap-1 text-sm">
        {peers.map((p) => (
          <li key={p.fund.id} className={`grid grid-cols-[1.5rem_minmax(0,11rem)_1fr_3.5rem] items-center gap-2 ${p.fund.id === fundId ? "font-bold" : ""}`}>
            <span className="text-right text-muted">{p.cell.rank}</span>
            <span className="truncate">{p.fund.name}</span>
            <span aria-hidden="true" className="h-3 rounded-r-[3px]" style={{ width: `${(Math.abs(p.cell.value) / max) * 100}%`, background: QUARTILE[p.cell.quartile].fill }} />
            <span className="text-right">{pct(p.cell.value)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
