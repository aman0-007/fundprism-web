"use client";

import type { EChartsOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import type { DebtView } from "@/lib/data/tabs/portfolio";
import { num, pct } from "@/lib/format";
import { EChart } from "./EChart";
import { useRoomy } from "./useRoomy";
import { grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

/** Bonds by duration and yield, over the government bond curve. */
export function YieldCurveChart({ points, curve }: { points: DebtView["curve"]; curve: [number, number][] }) {
  const roomy = useRoomy();
  const option = useMemo<EChartsOption>(() => {
    const top = Math.max(...points.map((p) => p.weight));
    const name = { nameTextStyle: textStyle, nameLocation: "middle" as const };
    const yields = [...points.map((p) => p.yield), ...curve.map((c) => c[1])];
    return {
      grid: { ...grid, outerBoundsContain: "all", right: 24 },
      tooltip: {
        ...tooltip,
        trigger: "item",
        formatter: (raw: unknown) => {
          const p = (raw as { data: { point?: DebtView["curve"][number] } }).data.point;
          return p ? `<b>${p.name}</b>` + tipRow(null, "Rating", p.rating === "Sovereign" ? "Government" : p.rating) + tipRow(null, "Duration", `${num(p.duration, 1)} years`) + tipRow(null, "Yield", pct(p.yield, 2)) + tipRow(null, "Weight", pct(p.weight)) : "";
        },
      },
      xAxis: { type: "value", ...lineAxis, min: 0, name: "Duration, years", nameGap: 30, ...name },
      yAxis: { ...valueAxis, min: Math.floor(Math.min(...yields) * 200) / 200, max: Math.ceil(Math.max(...yields) * 200) / 200, name: "Yield to maturity", nameGap: 46, ...name, axisLabel: { ...valueAxis.axisLabel, formatter: (v: number) => pct(v) } },
      series: [
        { type: "line", data: curve, showSymbol: false, smooth: true, silent: true, color: COLORS.benchmark, lineStyle: { width: 2, type: [6, 4] } },
        {
          type: "scatter",
          emphasis: { disabled: true },
          data: points.map((p) => ({
            point: p,
            value: [p.duration, p.yield],
            symbolSize: 8 + 24 * Math.sqrt(p.weight / top),
            itemStyle: { opacity: 1, color: p.rating === "Sovereign" ? COLORS.green : p.rating === "AA" ? COLORS.median : COLORS.fund, borderColor: COLORS.surface, borderWidth: 2 },
            label: { show: roomy && p.weight > top * 0.55, position: "top", formatter: p.name.replace(/ Bonds$/, "").replace("Government Bond", "Govt"), ...textStyle, color: COLORS.ink },
          })),
          labelLayout: { hideOverlap: true },
        },
      ],
    };
  }, [points, curve, roomy]);
  return (
    <>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {[["Government", COLORS.green], ["AAA and AA+", COLORS.fund], ["AA", COLORS.median]].map(([n, c]) => (
          <li key={n} className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-full" style={{ background: c }} />{n}</li>
        ))}
      </ul>
      <EChart option={option} height={380} label="Bonds held, plotted by duration and yield against the government bond curve" />
    </>
  );
}
