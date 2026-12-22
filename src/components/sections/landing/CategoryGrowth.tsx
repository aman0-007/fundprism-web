"use client";

import { useMemo, useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart, type Line } from "@/components/charts/LineChart";
import { Segmented } from "@/components/ui/Segmented";
import { growthOf, lastMonths } from "@/lib/calculations/returns";
import { drawdown } from "@/lib/calculations/risk";
import { day, pct, rupees } from "@/lib/format";

const RANGES = [
  { id: "12", name: "1Y" },
  { id: "36", name: "3Y" },
  { id: "60", name: "5Y" },
  { id: "84", name: "7Y" },
] as const;
type Range = (typeof RANGES)[number]["id"];

export function CategoryGrowth({ lines }: { lines: Line[] }) {
  const [range, setRange] = useState<Range>("84");
  const shown = useMemo(
    () => lines.map((l) => ({ ...l, series: growthOf(lastMonths(l.series, Number(range))) })),
    [lines, range],
  );
  const table = {
    head: ["Date", ...shown.map((l) => l.name)],
    rows: shown[0].series.dates
      .map((d, i) => [day(d), ...shown.map((l) => rupees(l.series.values[i]))])
      .filter((_, i, all) => (all.length - 1 - i) % 4 === 0)
      .reverse(),
  };
  const ends = shown.map((l) => ({ name: l.name, end: l.series.values.at(-1)!, fall: drawdown(l.series).max }));
  const best = ends.reduce((a, b) => (b.end > a.end ? b : a));
  const hardest = ends.reduce((a, b) => (b.fall < a.fall ? b : a));
  return (
    <ChartCard
      title="Growth of ₹10,000 in large, mid-sized and small companies"
      reading={`${best.name} grew most, to ${rupees(best.end)}. ${hardest.name} had the deepest fall on the way, ${pct(Math.abs(hardest.fall), 0)}.`}
      controls={<Segmented label="Period" options={RANGES} value={range} onChange={setRange} />}
      legend={lines.map((l) => ({ name: l.name, color: l.color }))}
      table={table}
      note="Measured with index funds, so a small cost is included. Before tax."
    >
      <LineChart lines={shown} format={rupees} label="Growth of ₹10,000 in three indexes over time" height={380} />
    </ChartCard>
  );
}
