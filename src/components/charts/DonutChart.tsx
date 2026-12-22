"use client";

import type { EChartsOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { pct } from "@/lib/format";
import { EChart } from "./EChart";
import { tipRow, tooltip } from "./base";

export interface Slice {
  name: string;
  value: number;
  color: string;
}

/** Parts of a whole, with the names and values listed beside it. */
export function DonutChart({ slices, label }: { slices: Slice[]; label: string }) {
  const option = useMemo<EChartsOption>(
    () => ({
      tooltip: {
        ...tooltip,
        trigger: "item",
        formatter: (raw: unknown) => {
          const s = slices[(raw as { dataIndex: number }).dataIndex];
          return tipRow(s.color, s.name, pct(s.value));
        },
      },
      series: [
        {
          type: "pie",
          emphasis: { disabled: true },
          radius: ["66%", "92%"],
          label: { show: false },
          data: slices.map((s) => ({ name: s.name, value: s.value, itemStyle: { color: s.color, borderColor: COLORS.surface, borderWidth: 3, borderRadius: 4 } })),
        },
      ],
    }),
    [slices],
  );
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[13rem_1fr]">
      <EChart option={option} label={label} height={210} />
      <ul className="space-y-3">
        {slices.map((s) => (
          <li key={s.name} className="flex items-center gap-3">
            <span aria-hidden="true" className="size-3.5 rounded-[3px]" style={{ background: s.color }} />
            <span className="flex-1">{s.name}</span>
            <span className="font-semibold">{pct(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
