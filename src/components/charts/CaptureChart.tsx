"use client";

import type { EChartsOption } from "echarts";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { pct } from "@/lib/format";
import { EChart } from "./EChart";
import { grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

export interface CapturePoint {
  id: string;
  name: string;
  up: number;
  down: number;
  /** Set for the chosen funds; peers are drawn grey. */
  color?: string;
}

/** Up capture against down capture. Above the diagonal, a fund gained more of the rises than of the falls. */
export function CaptureChart({ points }: { points: CapturePoint[] }) {
  const router = useRouter();
  // A name goes to the left of its dot when another named fund sits just to the right.
  const crowded = (p: (typeof points)[number]) => points.some((o) => o.color && o.id !== p.id && o.down >= p.down && o.down - p.down < 0.3 && Math.abs(o.up - p.up) < 0.06);
  const option = useMemo<EChartsOption>(() => {
    const all = points.flatMap((p) => [p.up, p.down]);
    const lo = Math.floor(Math.min(...all, 0.95) * 20 - 0.5) / 20;
    const hi = Math.ceil(Math.max(...all, 1.05) * 20 + 0.5) / 20;
    const name = { nameTextStyle: textStyle, nameLocation: "middle" as const };
    const whole = (v: number) => pct(v, 0);
    const ordered = [...points].sort((a, b) => Number(!!a.color) - Number(!!b.color));
    return {
      grid: { ...grid, outerBoundsContain: "all", top: 24, right: 60 },
      tooltip: {
        ...tooltip,
        trigger: "item",
        formatter: (raw: unknown) => {
          const p = (raw as { data: { point?: CapturePoint } }).data.point;
          return p ? `<b>${p.name}</b>` + tipRow(null, "Share of rises", pct(p.up)) + tipRow(null, "Share of falls", pct(p.down)) : "";
        },
      },
      xAxis: { type: "value", ...lineAxis, min: lo, max: hi, name: "Share of falls taken (less is better)", nameGap: 30, ...name, axisLabel: { ...lineAxis.axisLabel, formatter: whole } },
      yAxis: { ...valueAxis, min: lo, max: hi, name: "Share of rises taken", nameGap: 44, ...name, axisLabel: { ...valueAxis.axisLabel, formatter: whole } },
      series: [
        { type: "line", silent: true, showSymbol: false, color: COLORS.muted, lineStyle: { width: 1.5, type: [6, 4] }, data: [[lo, lo], [hi, hi]] },
        {
          type: "scatter",
          emphasis: { disabled: true },
          data: ordered.map((p) => ({
            id: p.id,
            point: p,
            value: [p.down, p.up],
            symbolSize: p.color ? 18 : 11,
            itemStyle: { opacity: 1, color: p.color ?? COLORS.quiet, borderColor: COLORS.surface, borderWidth: 2 },
            label: { show: !!p.color, position: crowded(p) ? "left" : "right", formatter: p.name.split(" ")[0], ...textStyle, color: COLORS.ink, fontWeight: 600 },
          })),
        },
      ],
    };
  }, [points]);
  return (
    <>
      <EChart option={option} height={420} onSelect={(id) => router.push(`/funds/${id}/risk/`)} label={`Up and down capture for ${points.length} funds. The table under “View data” lists every value.`} />
      <p className="text-center text-sm text-muted">Above the dashed line, a fund took more of the rises than of the falls.</p>
    </>
  );
}
