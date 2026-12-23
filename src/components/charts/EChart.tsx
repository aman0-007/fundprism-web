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

/** One dial for the height of every chart on the site. */
const SIZE = 0.94;

interface Props {
  option: EChartsOption;
  /** What the chart shows, for people who cannot see it. */
  label: string;
  height?: number;
  onSelect?: (id: string) => void;
  /** Category axis. When set, a click anywhere in a category selects it and `onSelect` gets its index, so tiny bars are still easy to hit. */
  pick?: "x" | "y";
}

/**
 * Keeps every shape's own colour while the pointer is over it. ECharts would
 * brighten it, but our colours are CSS variables, which it cannot read, so the
 * shape would disappear.
 */
function steady(series: { color?: unknown }) {
  const same = { color: series.color };
  return { emphasis: { lineStyle: same, areaStyle: same, itemStyle: same }, ...series };
}

/** The only place that talks to ECharts. Every chart on the site goes through it. */
export function EChart({ option, label, height = 340, onSelect, pick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const axis = useRef(pick);
  axis.current = onSelect && pick;

  useEffect(() => {
    const c = echarts.init(box.current!, null, { renderer: "svg" });
    chart.current = c;
    c.on("click", (p) => {
      if (axis.current) return;
      const id = (p.data as { id?: string } | undefined)?.id;
      if (id) select.current?.(id);
    });
    const category = (e: { offsetX: number; offsetY: number }) => {
      const at = [e.offsetX, e.offsetY];
      return axis.current && c.containPixel({ gridIndex: 0 }, at) ? Math.round(c.convertFromPixel({ gridIndex: 0 }, at)[axis.current === "x" ? 0 : 1]) : null;
    };
    c.getZr().on("click", (e) => {
      const i = category(e);
      if (i !== null) select.current?.(String(i));
    });
    c.getZr().on("mousemove", (e) => category(e) !== null && c.getZr().setCursorStyle("pointer"));
    const watch = new ResizeObserver(() => c.resize());
    watch.observe(box.current!);
    return () => {
      watch.disconnect();
      c.dispose();
    };
  }, []);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    chart.current!.setOption({ animation: !still, animationDuration: 550, animationEasing: "cubicOut", ...option, series: [option.series ?? []].flat().map((x) => steady(x as { color?: unknown })) as never }, { notMerge: true });
  }, [option]);

  return <div ref={box} role="img" aria-label={label} style={{ height: Math.round(height * SIZE) }} className="w-full" />;
}
