"use client";

import type { EChartsOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { EChart } from "./EChart";
import { grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

export interface Bars {
  name: string;
  values: (number | null)[];
  color: string;
  /** Used instead of `color` for values below zero. */
  negativeColor?: string;
}

interface Props {
  categories: string[];
  series: Bars[];
  format: (v: number) => string;
  axisFormat?: (v: number) => string;
  label: string;
  height?: number;
  /** Bars run left to right; use for long names. */
  horizontal?: boolean;
  stacked?: boolean;
  /** Writes the value at the end of every bar. */
  showValues?: boolean;
  /** Tooltip heading, when it should say more than the axis label. */
  heading?: (index: number) => string;
  /** Called with the category index when a bar is selected. */
  onSelect?: (index: number) => void;
}

export function BarChart({ categories, series, format, axisFormat = format, label, height = 320, horizontal, stacked, showValues, heading, onSelect }: Props) {
  const option = useMemo<EChartsOption>(() => {
    const names = { type: "category" as const, data: categories, ...lineAxis, inverse: horizontal, axisLabel: { ...lineAxis.axisLabel, color: COLORS.ink, interval: horizontal ? 0 : ("auto" as const) }, axisLine: { ...lineAxis.axisLine, onZero: false, show: !horizontal } };
    // Values always sit to the right, across the zero line for bars that run left, so they never cover the names.
    const bothWays = horizontal && showValues && series.some((s) => s.values.some((v) => v !== null && v < 0));
    const values = { ...valueAxis, splitNumber: horizontal ? 4 : 5, boundaryGap: bothWays ? (["3%", "18%"] as [string, string]) : undefined, axisLabel: { ...valueAxis.axisLabel, hideOverlap: true, formatter: (v: number) => axisFormat(v) } };
    return {
      grid: { ...grid, right: horizontal && showValues ? 52 : 16, left: horizontal && showValues ? 12 : 8, top: 20 },
      tooltip: {
        ...tooltip,
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: COLORS.hover } },
        formatter: (raw: unknown) => {
          const rows = raw as { dataIndex: number; name: string; seriesIndex: number; value: number | null }[];
          const at = rows[0].dataIndex;
          return `<b>${heading ? heading(at) : rows[0].name}</b>` + rows.map((r) => {
            const s = series[r.seriesIndex];
            const v = s.values[at];
            return v === null ? "" : tipRow(v < 0 ? (s.negativeColor ?? s.color) : s.color, s.name, format(v));
          }).join("");
        },
      },
      xAxis: horizontal ? values : names,
      yAxis: horizontal ? names : values,
      series: series.map((s, k) => ({
        type: "bar",
        emphasis: { disabled: true },
        name: s.name,
        stack: stacked ? "all" : undefined,
        // Bars grow one after another, and all are done in about the time a line takes.
        animationDuration: 650,
        animationDelay: (i: number) => (i / Math.max(1, categories.length - 1)) * 550,
        barMaxWidth: horizontal ? 14 : 22,
        barGap: "18%",
        barCategoryGap: "28%",
        color: s.color,
        markLine: k === 0 ? { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: COLORS.guide, type: "solid" as const, width: 1 }, data: [horizontal ? { xAxis: 0 } : { yAxis: 0 }] } : undefined,
        cursor: onSelect ? "pointer" : "default",
        data: s.values.map((v) => {
          const down = v !== null && v < 0;
          const round = stacked ? 0 : 4;
          return {
            value: v,
            itemStyle: {
              color: down ? (s.negativeColor ?? s.color) : s.color,
              borderRadius: horizontal ? (down ? [round, 0, 0, round] : [0, round, round, 0]) : down ? [0, 0, round, round] : [round, round, 0, 0],
              ...(stacked ? { borderColor: COLORS.surface, borderWidth: 1 } : {}),
            },
            label: showValues && v !== null
              ? { show: true, ...textStyle, color: COLORS.ink, position: horizontal ? "right" as const : (down ? "bottom" as const : "top" as const), formatter: () => format(v) }
              : undefined,
          };
        }),
      })),
    };
  }, [categories, series, format, axisFormat, horizontal, stacked, showValues, heading, !!onSelect]);
  return <EChart option={option} label={label} height={height} pick={horizontal ? "y" : "x"} onSelect={onSelect && ((id) => onSelect(Number(id)))} />;
}
