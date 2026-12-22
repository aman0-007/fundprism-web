"use client";

import type { EChartsOption } from "echarts";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { COLORS, QUARTILE } from "@/config/theme";
import { crore, num, pct } from "@/lib/format";
import { median } from "@/lib/calculations/peers";
import type { RiskPoint } from "@/lib/data/views";
import { EChart } from "./EChart";
import { useRoomy } from "./useRoomy";
import { grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

interface Props {
  points: RiskPoint[];
  highlightId?: string;
  height?: number;
  /** Names every dot, not only the highlighted one. */
  labelAll?: boolean;
}

/** Return against volatility. Top left is best: more return for less risk. */
export function RiskReturnChart({ points, highlightId, height = 380, labelAll = !highlightId }: Props) {
  const router = useRouter();
  const roomy = useRoomy();
  const option = useMemo<EChartsOption>(() => {
    const largest = Math.max(...points.map((p) => p.aum));
    const mark = { type: [6, 4], color: COLORS.muted, width: 1 };
    const pad = (x: number[]) => {
      const lo = Math.min(...x);
      const hi = Math.max(...x);
      const room = (hi - lo) * 0.14 || 0.005;
      return { min: lo - room, max: hi + room };
    };
    const axisName = { nameTextStyle: textStyle, nameLocation: "middle" as const };
    // Bond funds sit so close together that one decimal would repeat axis labels.
    const spread = (x: number[]) => Math.max(...x) - Math.min(...x);
    const percent = (x: number[]) => (v: number) => pct(v, spread(x) < 0.01 ? 2 : 1);
    const rets = points.map((p) => p.ret);
    const vols = points.map((p) => p.vol);
    // Drawn last, so the chosen fund is never hidden behind a peer.
    const ordered = [...points].sort((a, b) => Number(a.id === highlightId) - Number(b.id === highlightId));
    return {
      grid: { ...grid, top: 24, right: labelAll ? 56 : 28, outerBoundsContain: "all" },
      tooltip: {
        ...tooltip,
        trigger: "item",
        formatter: (raw: unknown) => {
          const p = (raw as { data: { point: RiskPoint } }).data.point;
          return `<b>${p.name}</b>` + tipRow(null, "3Y return a year", pct(p.ret)) + tipRow(null, "Volatility", pct(p.vol)) +
            tipRow(null, "Sharpe ratio", num(p.sharpe)) + tipRow(null, "Assets", crore(p.aum)) + tipRow(null, "3Y return quartile", `Q${p.quartile}`);
        },
      },
      xAxis: { type: "value", ...lineAxis, ...pad(points.map((p) => p.vol)), name: "Volatility (more risk to the right)", nameGap: 30, ...axisName, axisLabel: { ...lineAxis.axisLabel, formatter: percent(vols), showMinLabel: false, showMaxLabel: false } },
      yAxis: { ...valueAxis, ...pad(points.map((p) => p.ret)), name: "3Y return a year", nameGap: 50, ...axisName, axisLabel: { ...valueAxis.axisLabel, formatter: percent(rets), showMinLabel: false, showMaxLabel: false } },
      series: [
        {
          type: "scatter",
          emphasis: { disabled: true },
          data: ordered.map((p) => ({
            id: p.id,
            point: p,
            value: [p.vol, p.ret],
            symbolSize: 13 + 25 * Math.sqrt(p.aum / largest),
            itemStyle: {
              opacity: 1,
              color: QUARTILE[p.quartile].fill,
              // The outline keeps the two paler quarters visible on both backgrounds.
              borderColor: p.id === highlightId ? COLORS.ink : p.quartile <= 2 ? COLORS.fund : COLORS.below,
              borderWidth: p.id === highlightId ? 2.5 : 1.5,
            },
            label: {
              show: (labelAll && roomy) || p.id === highlightId,
              position: "right",
              formatter: p.name.split(" ")[0],
              ...textStyle,
              color: COLORS.ink,
              fontWeight: p.id === highlightId ? 700 : 400,
            },
          })),
          // The chosen fund is always named; other names give way when they collide.
          labelLayout: (item) => ({ hideOverlap: ordered[item.dataIndex ?? 0]?.id !== highlightId }),
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: mark as never,
            label: { show: false },
            data: [
              { yAxis: median(points.map((p) => p.ret)) },
              { xAxis: median(points.map((p) => p.vol)) },
            ],
          },
        },
      ],
    };
  }, [points, highlightId, labelAll, roomy]);
  return (
    <>
      <EChart
        option={option}
        height={height}
        onSelect={(id) => router.push(`/funds/${id}/`)}
        label={`Three-year return against volatility for ${points.length} funds. The table under “View data” lists every value.`}
      />
      <p className="text-center text-sm text-muted">Dashed lines mark the category medians.</p>
    </>
  );
}
