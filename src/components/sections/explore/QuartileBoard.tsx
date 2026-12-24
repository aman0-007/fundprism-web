"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useEvidence } from "@/components/evidence/EvidenceProvider";
import { QuarterKey } from "@/components/ui/Quarter";
import { Segmented } from "@/components/ui/Segmented";
import { QUARTILE } from "@/config/theme";
import { returnEvidence } from "@/lib/evidence";
import { PERIODS, type PeriodId } from "@/lib/calculations/returns";
import type { BoardCell, CategoryView } from "@/lib/data/views";
import { day, pct, points } from "@/lib/format";
import { nameInCategory } from "@/lib/names";
import { useShowCurrent } from "@/lib/useShowCurrent";

const MODES = [
  { id: "return", name: "Return" },
  { id: "rank", name: "Rank" },
  { id: "gap", name: "Gap to median" },
] as const;
/** Funds shown on phones before the reader asks for all. Wide screens show every fund. */
const FIRST = 15;
type Mode = (typeof MODES)[number]["id"];

const text = (c: BoardCell, mode: Mode) =>
  mode === "return" ? pct(c.value) : mode === "rank" ? `${c.rank} of ${c.count}` : points(c.gapToMedian);

export function QuartileBoard({ view }: { view: CategoryView }) {
  const [mode, setMode] = useState<Mode>("return");
  const [sort, setSort] = useState<PeriodId>("3Y");
  const [all, setAll] = useState(false);
  const show = useEvidence();
  // On phones the period sorted by comes first, beside the names.
  const board = useShowCurrent<HTMLDivElement>(sort, "[aria-sort]", (row) => row.querySelector("th")!.offsetWidth + 3);

  const rows = useMemo(
    () => [...view.rows].sort((a, b) => (a.cells[sort]?.rank ?? 999) - (b.cells[sort]?.rank ?? 999)),
    [view, sort],
  );

  return (
    <section className="mt-6 card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-xl">Rankings by period</h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Select a period to sort by it. Select any cell to see where it came from. Periods over one year are yearly averages (CAGR).
          </p>
        </div>
        <Segmented label="Show" options={MODES} value={mode} onChange={setMode} />
      </div>

      <QuarterKey className="mt-4" />

      <div ref={board} className="relative mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Rankings by period, scrolls sideways">
        <table className="w-full min-w-[44rem] table-fixed border-separate border-spacing-[3px] text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 bg-paper pr-3 text-left font-semibold sm:w-56">Fund</th>
              {PERIODS.map((p) => (
                <th key={p.id} scope="col" aria-sort={sort === p.id ? "descending" : undefined}>
                  <button
                    type="button"
                    onClick={() => setSort(p.id)}
                    className={`min-h-9 w-full rounded-[3px] font-semibold ${sort === p.id ? "bg-mist text-brand" : "text-muted hover:bg-mist hover:text-ink"}`}
                  >
                    {p.id}{sort === p.id && <span aria-hidden="true"> ↓</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ fund, cells }, i) => (
              <tr key={fund.id} className={!all && i >= FIRST ? "max-sm:hidden" : undefined}>
                <th scope="row" className="sticky left-0 z-10 bg-paper pr-3 text-left font-medium">
                  <Link href={`/funds/${fund.id}/`} prefetch={false} className="flex min-h-11 items-center hover:text-brand hover:underline hover:underline-offset-4 sm:whitespace-nowrap">
                    {nameInCategory(fund.name)}
                  </Link>
                </th>
                {PERIODS.map((p) => {
                  const c = cells[p.id];
                  if (!c)
                    return (
                      <td key={p.id} className="bg-mist text-center text-xs text-muted" title={`Prices since ${day(fund.since)}`}>
                        Too new
                      </td>
                    );
                  const q = QUARTILE[c.quartile];
                  return (
                    <td key={p.id} className="p-0">
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={`${fund.name}, ${p.id}: ${text(c, mode)}, ${q.name.toLowerCase()}`}
                        onClick={() => show(returnEvidence(view, fund.id, p.id))}
                        style={{ background: q.fill, color: q.text }}
                        className={`flex min-h-11 w-full flex-col items-center justify-center rounded-[5px] leading-tight whitespace-nowrap hover:outline-2 hover:outline-ink`}
                      >
                        <span className="font-semibold">{text(c, mode)}</span>
                        <span className="text-xs">{text(c, mode === "rank" ? "return" : "rank")}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!all && rows.length > FIRST && <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-11 w-full rounded-card border border-field font-semibold sm:hidden">Show all {rows.length} funds</button>}
      <p className="mt-4 text-sm text-muted">The colour is the quarter of the category the fund falls in: rank ÷ number of funds × 4, rounded up.</p>
    </section>
  );
}
