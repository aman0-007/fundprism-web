"use client";

import { BarChart, CustomChart, LineChart, PieChart, ScatterChart } from "echarts/charts";
import { GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { LabelLayout } from "echarts/features";
import * as echarts from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";
import { useEffect, useRef, useState } from "react";
import { PrismLoader } from "@/components/layout/Logo";

echarts.use([
  BarChart, CustomChart, LineChart, PieChart, ScatterChart,
  GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent,
  LabelLayout, SVGRenderer,
]);

/** One dial for the height of every chart on the site. */
const SIZE = 0.94;

/** How long the loader shows once a chart is on the screen, before the chart draws itself. */
const LOADER_MS = 500;
/** How long a chart takes to draw itself. */
const DRAW_MS = 1200;
/** Charts already drawn on this visit. Going back to one, or closing its data table, skips the loader. */
const drawnBefore = new Set<string>();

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

/**
 * Lines are drawn from behind a mask, which ECharts then leaves on them. While
 * it is there, every pointer move takes the lines out of the page and puts them
 * back, and Firefox can miss a piece when it repaints. Without it they stay put.
 */
function unmask(c: echarts.ECharts) {
  for (const shape of c.getZr().storage.getDisplayList(true)) {
    for (let el = shape as { parent?: unknown; getClipPath?: () => unknown; removeClipPath?: () => void } | undefined; el; el = el.parent as typeof el) if (el.getClipPath?.()) el.removeClipPath!();
  }
}

/** The only place that talks to ECharts. Every chart on the site goes through it. */
export function EChart({ option, label, height = 340, onSelect, pick }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  const settle = useRef(false);
  const chart = useRef<echarts.ECharts | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const axis = useRef(pick);
  axis.current = onSelect && pick;

  // A chart waits until it is on the screen, so people see it being drawn.
  useEffect(() => {
    const key = window.location.pathname + label;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || drawnBefore.has(key)) return setDrawn(true);
    let timer: ReturnType<typeof setTimeout>;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      timer = setTimeout(() => {
        drawnBefore.add(key);
        setDrawn(true);
      }, LOADER_MS);
    }, { threshold: 0.15 });
    seen.observe(frame.current!);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival, not when the label changes
  }, []);

  useEffect(() => {
    if (!drawn) return;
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
    // End labels move while lines are drawn. Laying the chart out once more afterwards moves apart any that ended up touching.
    c.on("finished", () => {
      if (settle.current) {
        settle.current = false;
        c.resize();
      }
      unmask(c);
    });
    c.getZr().on("click", (e) => {
      const i = category(e);
      if (i !== null) select.current?.(String(i));
    });
    c.getZr().on("mousemove", (e) => category(e) !== null && c.getZr().setCursorStyle("pointer"));
    // An observer also reports once at the start. Resizing then would cancel the drawing animation.
    const watch = new ResizeObserver(([{ contentRect: r }]) => {
      if (Math.round(r.width) !== Math.round(c.getWidth()) || Math.round(r.height) !== Math.round(c.getHeight())) c.resize();
    });
    watch.observe(box.current!);
    return () => {
      watch.disconnect();
      c.dispose();
      chart.current = null;
    };
  }, [drawn]);

  useEffect(() => {
    if (!drawn) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    settle.current = !still;
    chart.current!.setOption({ animation: !still, animationDuration: DRAW_MS, animationEasing: "cubicInOut", ...option, series: [option.series ?? []].flat().map((x) => steady(x as { color?: unknown })) as never }, { notMerge: true });
  }, [option, drawn]);

  return (
    <div ref={frame} role="img" aria-label={label} style={{ height: Math.round(height * SIZE) }} className="relative w-full">
      {!drawn && <div className="absolute inset-0 grid place-items-center"><PrismLoader /></div>}
      <div ref={box} className="absolute inset-0" />
    </div>
  );
}
