"use client";

import type { EChartsOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { splitAtLevel } from "@/lib/calculations/peers";
import { day } from "@/lib/format";
import type { Series } from "@/types";
import { EChart } from "./EChart";
import { drawnDates, grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

interface Props {
  name: string;
  series: Series;
  median: number;
  format: (v: number) => string;
  axisFormat: (v: number) => string;
  label: string;
}

/** One line against its own median: blue and shaded above it, red and shaded below. */
export function MedianChart({ name, series: all, median, format, axisFormat, label }: Props) {
  const series = useMemo(() => {
    const keep = drawnDates([all]);
    if (!keep) return all;
    const at = all.dates.flatMap((d, i) => (keep.has(d) ? [i] : []));
    return { dates: at.map((i) => all.dates[i]), values: at.map((i) => all.values[i]) };
  }, [all]);
  const option = useMemo<EChartsOption>(() => {
    const { above, below } = splitAtLevel(series.dates, series.values, median);
    const part = (data: [number, number | null][], color: string) => ({
      type: "line" as const,
      data,
      showSymbol: false,
      silent: true,
      connectNulls: false,
      color,
      lineStyle: { width: 2.25, join: "round" as const, cap: "round" as const },
      areaStyle: { opacity: 0.12, origin: median },
      emphasis: { disabled: true },
    });
    return {
      grid: { ...grid, top: 24 },
      tooltip: {
        ...tooltip,
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: COLORS.guide, type: [3, 3] } },
        formatter: (raw: unknown) => {
          // Only the last series holds real dates; the coloured ones include added crossing points.
          const point = (raw as { seriesIndex: number; dataIndex: number }[]).find((r) => r.seriesIndex === 2);
          if (!point) return "";
          const v = series.values[point.dataIndex];
          const up = v >= median;
          return `<b>${day(series.dates[point.dataIndex])}</b>` + tipRow(up ? COLORS.fund : COLORS.below, name, format(v)) + tipRow(null, "Median", format(median)) + tipRow(null, "Position", up ? "Above" : "Below");
        },
      },
      xAxis: { type: "time", ...lineAxis },
      yAxis: { ...valueAxis, scale: true, axisLabel: { ...valueAxis.axisLabel, formatter: (v: number) => axisFormat(v) } },
      series: [
        part(above, COLORS.fund),
        part(below, COLORS.below),
        {
          type: "line",
          data: series.dates.map((d, i) => [Date.parse(d), series.values[i]]),
          showSymbol: false,
          symbol: "circle",
          itemStyle: { borderColor: COLORS.surface, borderWidth: 2 },
          symbolSize: 11,
          color: COLORS.ink,
          lineStyle: { width: 0 },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: COLORS.muted, type: [5, 4], width: 1.25 },
            label: { ...textStyle, color: COLORS.ink, fontWeight: 600, position: "insideStartTop", backgroundColor: COLORS.label, padding: [2, 4], formatter: `Median ${format(median)}` },
            data: [{ yAxis: median }],
          },
        },
      ],
    };
  }, [name, series, median, format, axisFormat]);
  return <EChart option={option} height={360} label={label} />;
}
