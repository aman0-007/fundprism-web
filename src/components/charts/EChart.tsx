"use client";

import { BarChart, CustomChart, LineChart, PieChart, ScatterChart } from "echarts/charts";
import { GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { LabelLayout } from "echarts/features";
import * as echarts from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";
import { useEffect, useRef } from "react";

echarts.use([
  BarChart, CustomChart, LineChart, PieChart, ScatterChart,
  GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent,
  LabelLayout, SVGRenderer,
]);

interface Props {
  option: EChartsOption;
  /** What the chart shows, for people who cannot see it. */
  label: string;
  height?: number;
  onSelect?: (id: string) => void;
}

/** The only place that talks to ECharts. Every chart on the site goes through it. */
export function EChart({ option, label, height = 340, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const c = echarts.init(box.current!, null, { renderer: "svg" });
    chart.current = c;
    c.on("click", (p) => {
      const id = (p.data as { id?: string } | undefined)?.id;
      if (id) select.current?.(id);
    });
    const watch = new ResizeObserver(() => c.resize());
    watch.observe(box.current!);
    return () => {
      watch.disconnect();
      c.dispose();
    };
  }, []);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    chart.current!.setOption({ animation: !still, animationDuration: 350, ...option }, { notMerge: true });
  }, [option]);

  return <div ref={box} role="img" aria-label={label} style={{ height }} className="w-full" />;
}
