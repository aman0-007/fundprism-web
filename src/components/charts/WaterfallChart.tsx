"use client";

import type { CustomSeriesRenderItemAPI, CustomSeriesRenderItemParams, EChartsOption } from "echarts";
import { useMemo } from "react";
import { COLORS } from "@/config/theme";
import { EChart } from "./EChart";
import { grid, lineAxis, textStyle, tipRow, tooltip, valueAxis } from "./base";

export interface Step {
  name: string;
  value: number;
  /** Totals stand on zero; other steps float from where the last one ended. */
  total?: boolean;
}

interface Props {
  steps: Step[];
  format: (v: number) => string;
  /** For the steps between totals. */
  stepFormat: (v: number) => string;
  axisFormat: (v: number) => string;
  label: string;
  height?: number;
  /** Called with the step index when a step is selected. */
  onSelect?: (index: number) => void;
}

/** Walks from one total to another through the parts in between. */
export function WaterfallChart({ steps, format, stepFormat, axisFormat, label, height = 360, onSelect }: Props) {
  const option = useMemo<EChartsOption>(() => {
    let level = 0;
    const bars = steps.map((s) => {
      const from = s.total ? 0 : level;
      level = s.total ? s.value : level + s.value;
      return { from, to: level };
    });
    const colorOf = (s: Step) => (s.total ? COLORS.ink : s.value < 0 ? COLORS.below : COLORS.fund);
    return {
      grid: { ...grid, top: 28 },
      tooltip: {
        ...tooltip,
        trigger: "item",
        formatter: (raw: unknown) => {
          const s = steps[(raw as { dataIndex: number }).dataIndex];
          return tipRow(colorOf(s), s.name, (s.total ? format : stepFormat)(s.value));
        },
      },
      xAxis: { type: "category", data: steps.map((s) => s.name), ...lineAxis, axisLine: { show: false }, axisLabel: { ...textStyle, color: COLORS.ink, interval: 0, width: 82, overflow: "break" } },
      yAxis: { ...valueAxis, axisLabel: { ...valueAxis.axisLabel, formatter: (v: number) => axisFormat(v) } },
      series: [
        {
          type: "custom",
          encode: { x: 0, y: [1, 2] },
          // Each step grows from where the one before it ended.
          animationDuration: 450,
          animationDelay: (i: number) => i * 280,
          data: bars.map((b, i) => [i, b.from, b.to]),
          markLine: { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: COLORS.guide, type: "solid", width: 1 }, data: [{ yAxis: 0 }] },
          renderItem: (params: CustomSeriesRenderItemParams, api: CustomSeriesRenderItemAPI) => {
            const i = params.dataIndex;
            const step = steps[i];
            const [x, y0] = api.coord([i, bars[i].from]);
            const [, y1] = api.coord([i, bars[i].to]);
            const slot = (api.size!([1, 0]) as number[])[0];
            const w = Math.min(60, slot * 0.52);
            const top = Math.min(y0, y1);
            const h = Math.max(2, Math.abs(y1 - y0));
            return {
              type: "group",
              // ECharts would brighten a bar under the pointer. It cannot read our CSS colours, so the bar would vanish.
              emphasisDisabled: true,
              children: [
                { type: "rect", shape: { x: x - w / 2, y: top, width: w, height: h, r: 4 }, style: { fill: colorOf(step) }, enterFrom: { shape: { y: y0, height: 0 } } },
                {
                  type: "text",
                  enterFrom: { style: { opacity: 0 } },
                  style: {
                    text: (step.total ? format : stepFormat)(step.value), x, y: step.value < 0 ? top + h + 6 : top - 6,
                    align: "center", verticalAlign: step.value < 0 ? "top" : "bottom",
                    fill: COLORS.ink, fontFamily: textStyle.fontFamily, fontSize: 13, fontWeight: 600,
                  },
                },
                ...(i < bars.length - 1
                  ? [{ type: "line" as const, shape: { x1: x + w / 2, y1, x2: x + slot - w / 2, y2: y1 }, style: { stroke: COLORS.muted, lineWidth: 1, lineDash: [3, 3] }, enterFrom: { shape: { x2: x + w / 2 } } }]
                  : []),
              ],
            };
          },
        },
      ],
    };
  }, [steps, format, stepFormat, axisFormat]);
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Chart, scrolls sideways on small screens">
      <div className="min-w-[38rem]">
        <EChart option={option} label={label} height={height} pick="x" onSelect={onSelect && ((i) => onSelect(Number(i)))} />
      </div>
    </div>
  );
}
