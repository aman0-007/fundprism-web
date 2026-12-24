"use client";

import type { EChartsOption, LineSeriesOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { day } from "@/lib/format";
import type { Series } from "@/types";
import { EChart } from "./EChart";
import { drawnDates, grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

export interface Line {
  name: string;
  series: Series;
  color: string;
  dashed?: boolean;
  area?: boolean;
  /** Written beside the name in the legend, such as the latest value. */
  value?: string;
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
    () => {
      const keep = step ? null : drawnDates(lines.map((l) => l.series));
      // The latest value is written at the end of each line with a dot in its colour, so nobody has to trace it back.
      const ends = !bands && lines.every((l) => !l.stack) && lines.length <= 4;
      const longest = Math.max(...lines.map((l) => format(l.series.values.at(-1) ?? 0).length));
      const stacked = lines.some((l) => l.stack);
      return {
      grid: { ...grid, right: bands ? 100 : ends ? 26 + longest * 7.5 : 16 },
      tooltip: {
        ...tooltip,
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: COLORS.guide, type: [3, 3] } },
        formatter: (raw: unknown) => {
          const rows = raw as { seriesName: string; color: string; value: [string, number] }[];
          if (!stacked) rows.reverse();
          return `<b>${day(rows[0].value[0])}</b>` + rows.map((r) => tipRow(r.color, r.seriesName, format(r.value[1]))).join("");
        },
      },
      xAxis: { type: "time", ...lineAxis },
      yAxis: { ...valueAxis, scale: true, interval: bands ? 0.25 : undefined, splitLine: { ...valueAxis.splitLine, show: !bands }, max, min, inverse, axisLabel: { ...valueAxis.axisLabel, formatter: (v: number) => axisFormat(v) } },
      series: lines.map((l, i): LineSeriesOption => ({
        type: "line",
        name: l.name,
        data: l.series.dates.flatMap((d, k) => (!keep || keep.has(d) ? [[d, l.series.values[k]]] : [])),
        // Ranks jump from place to place, so their line is never curved.
        smooth: step || bands ? false : 0.3,
        smoothMonotone: "x",
        endLabel: ends ? { show: true, ...textStyle, color: COLORS.ink, fontWeight: i === 0 ? 700 : 500, distance: 6, padding: [2, 0], valueAnimation: true, rich: { dot: { color: l.color, fontSize: 15 } }, formatter: (p) => `{dot|●} ${format(Array.isArray(p.value) ? Number(p.value[1]) : l.series.values.at(-1)!)}` } : undefined,
        labelLayout: ends ? { moveOverlap: "shiftY" } : undefined,
        showSymbol: false,
        symbol: "circle",
        itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
        symbolSize: 11,
        step: step ? ("end" as const) : false,
        color: l.color,
        lineStyle: { width: l.width ?? 2, type: l.dashed ? [5, 4] : "solid", join: "round", cap: "round" },
        stack: l.stack,
        areaStyle: l.stack ? { opacity: 0.7 } : l.area ? { opacity: 0.1 } : undefined,
        // One level for all, so the dots under the pointer sit above every line and the lines are not moved around them.
        z: 10,
        markLine:
          i === 0 && (zeroLine || reference)
            ? {
                silent: true,
                symbol: "none",
                data: [
                  ...(zeroLine ? [{ yAxis: 0, label: { show: false }, lineStyle: { color: COLORS.guide, type: "solid" as const, width: 1 } }] : []),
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
                  ...(highlight ? [[{ xAxis: highlight.from, itemStyle: { color: COLORS.below, opacity: 0.07 } }, { xAxis: highlight.to }]] : []),
                  ...(bands ?? []).map((b) => [
                    { yAxis: b.from, name: b.name, itemStyle: { color: b.color, opacity: 0.16 }, label: { ...textStyle, color: COLORS.ink, position: "right" as const, distance: 8 } },
                    { yAxis: b.to },
                  ]),
                ] as never,
              }
            : undefined,
      // The first line is the most important, so it is drawn last, on top.
      }))[stacked ? "slice" : "reverse"](),
      };
    },
    [lines, format, axisFormat, zeroLine, highlight, max, min, inverse, bands, reference, step],
  );
  return <EChart option={option} label={label} height={height} />;
}
