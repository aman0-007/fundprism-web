"use client";

import { useMemo, useState } from "react";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart, type Line } from "@/components/charts/LineChart";
import { Segmented } from "@/components/ui/Segmented";
import { growthOf, lastMonths } from "@/lib/calculations/returns";
import { day, rupees } from "@/lib/format";

const RANGES = [
  { id: "12", name: "1Y" },
  { id: "36", name: "3Y" },
  { id: "60", name: "5Y" },
  { id: "120", name: "10Y" },
] as const;
type Range = (typeof RANGES)[number]["id"];

export function CategoryGrowth({ lines }: { lines: Line[] }) {
  const [range, setRange] = useState<Range>("120");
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
  return (
    <ChartCard
      title="Growth of ₹10,000 in each category index"
      reading="Over ten years, small companies grew most and fell hardest. Bonds climbed slowly and steadily."
      controls={<Segmented label="Period" options={RANGES} value={range} onChange={setRange} />}
      legend={lines.map((l) => ({ name: l.name, color: l.color }))}
      table={table}
      note="Before costs and tax."
    >
      <LineChart lines={shown} format={rupees} label="Growth of ₹10,000 in four category indexes over time" height={380} />
    </ChartCard>
  );
}
