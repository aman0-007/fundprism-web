"use client";

import type { EChartsOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { day } from "@/lib/format";
import type { Series } from "@/types";
import { EChart } from "./EChart";
import { grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

export interface Line {
  name: string;
  series: Series;
  color: string;
  dashed?: boolean;
  area?: boolean;
  /** Lines sharing a stack name are drawn on top of each other. */
  stack?: string;
  width?: number;
}

interface Props {
  lines: Line[];
  format: (v: number) => string;
  /** Shorter version for the axis. */
  axisFormat?: (v: number) => string;
  label: string;
  height?: number;
  zeroLine?: boolean;
  /** Shades a stretch of time, such as a fall and its recovery. */
  highlight?: { from: string; to: string };
  max?: number;
  min?: number;
  /** Turns the axis upside down, for ranks where 0 is best. */
  inverse?: boolean;
  /** Named horizontal stripes behind the lines. */
  bands?: { from: number; to: number; name: string; color: string }[];
  /** A dashed reference line. */
  reference?: { value: number; name: string };
  step?: boolean;
}

export function LineChart({ lines, format, axisFormat = format, label, height, zeroLine, highlight, max, min, inverse, bands, reference, step }: Props) {
  const option = useMemo<EChartsOption>(
    () => ({
      grid,
      tooltip: {
        ...tooltip,
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: COLORS.muted, type: "solid" } },
        formatter: (raw: unknown) => {
          const rows = raw as { seriesName: string; color: string; value: [string, number] }[];
          return `<b>${day(rows[0].value[0])}</b>` + rows.map((r) => tipRow(r.color, r.seriesName, format(r.value[1]))).join("");
        },
      },
      xAxis: { type: "time", ...lineAxis },
      yAxis: { ...valueAxis, scale: true, interval: bands ? 0.25 : undefined, splitLine: { ...valueAxis.splitLine, show: !bands }, max, min, inverse, axisLabel: { ...valueAxis.axisLabel, formatter: (v: number) => axisFormat(v) } },
      series: lines.map((l, i) => ({
        type: "line",
        name: l.name,
        data: l.series.dates.map((d, k) => [d, l.series.values[k]]),
        showSymbol: false,
        symbolSize: 9,
        sampling: "lttb",
        step: step ? ("end" as const) : false,
        color: l.color,
        lineStyle: { width: l.width ?? 2, type: l.dashed ? [6, 4] : "solid", join: "round" },
        stack: l.stack,
        areaStyle: l.stack ? { opacity: 0.85 } : l.area ? { opacity: 0.12 } : undefined,
        z: 10 - i,
        markLine:
          i === 0 && (zeroLine || reference)
            ? {
                silent: true,
                symbol: "none",
                data: [
                  ...(zeroLine ? [{ yAxis: 0, label: { show: false }, lineStyle: { color: COLORS.ink, type: "solid" as const, width: 1 } }] : []),
                  ...(reference
                    ? [{ yAxis: reference.value, label: { ...textStyle, position: "insideStartTop" as const, formatter: reference.name }, lineStyle: { color: COLORS.muted, type: "dashed" as const, width: 1.5 } }]
                    : []),
                ],
              }
            : undefined,
        markArea:
          i === 0 && (highlight || bands)
            ? {
                silent: true,
                data: [
                  ...(highlight ? [[{ xAxis: highlight.from, itemStyle: { color: COLORS.median, opacity: 0.1 } }, { xAxis: highlight.to }]] : []),
                  ...(bands ?? []).map((b) => [
                    { yAxis: b.from, name: b.name, itemStyle: { color: b.color, opacity: 0.22 }, label: { ...textStyle, color: COLORS.ink, position: "insideLeft" as const } },
                    { yAxis: b.to },
                  ]),
                ] as never,
              }
            : undefined,
      })),
    }),
    [lines, format, axisFormat, zeroLine, highlight, max, min, inverse, bands, reference, step],
  );
  return <EChart option={option} label={label} height={height} />;
}
