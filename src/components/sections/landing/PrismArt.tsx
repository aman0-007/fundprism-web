"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { COLORS } from "@/config/theme";

export type PrismStyle = "charts" | "glass" | "layers" | "facets" | "line";

export const ROW = 84;
const ROWS = 5;
const H = ROW * ROWS;
const CY = H / 2;

/** One colour for each answer beside the prism, top to bottom. */
export const RAYS = [COLORS.fund, COLORS.green, COLORS.below, COLORS.median, COLORS.violet];

interface Shape {
  w: number;
  half: number;
  left: number;
  top: number;
  base: number;
}
const rowY = (i: number) => ROW * (i + 0.5);
const curve = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0} C${(x0 + x1) / 2} ${y0}, ${(x0 + x1) / 2} ${y1}, ${x1} ${y1}`;
/** Points on the right side of the triangle where the five rays leave. */
const exits = (s: Shape) => RAYS.map((_, i) => {
  const t = 0.3 + i * 0.13;
  return [s.left + s.half + s.half * t, s.top + (s.base - s.top) * t] as const;
});

/** A picture that fits whatever width it is given, so it is never cut off. */
export function PrismArt({ style = "charts" }: { style?: PrismStyle }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  useLayoutEffect(() => {
    const measure = () => setW(box.current!.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const half = Math.min(112, w * (style === "glass" ? 0.25 : 0.27));
  const s: Shape = { w, half, left: Math.min(48, w * 0.08), top: CY - half * 0.95, base: CY + half * 0.85 };
  const Drawing = DRAWINGS[style];
  return (
    <div ref={box} className="min-w-0 flex-1 overflow-hidden">
      <svg viewBox={`0 0 ${w} ${H}`} width={w} height={H} className="block" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
        <Drawing {...s} />
      </svg>
    </div>
  );
}

const triangle = (s: Shape) => `M${s.left + s.half} ${s.top} L${s.left + 2 * s.half} ${s.base} H${s.left} Z`;
/** Where the incoming line meets the left side. */
const entry = (s: Shape) => ({ x: s.left + s.half * 0.42, y: s.top + (s.base - s.top) * 0.58 });
const LineIn = (s: Shape) => {
  const e = entry(s);
  return <path d={`M2 ${e.y + 12} L${e.x} ${e.y}`} stroke="var(--ink)" strokeWidth="3" />;
};

function Line(s: Shape) {
  return (
    <>
      {exits(s).map(([x, y], i) => (
        <g key={i}>
          <path d={curve(x, y, s.w - 6, rowY(i))} fill="none" stroke={RAYS[i]} strokeWidth="2.5" />
          <circle cx={s.w - 6} cy={rowY(i)} r="5" fill={RAYS[i]} />
        </g>
      ))}
      <LineIn {...s} />
      <path d={triangle(s)} fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" />
    </>
  );
}

function Glass(s: Shape) {
  const dx = s.half * 0.42;
  const dy = -s.half * 0.24;
  const apex = [s.left + s.half, s.top];
  const right = [s.left + 2 * s.half, s.base];
  const e = entry(s);
  return (
    <>
      <defs>
        <linearGradient id="prism-front" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--c-fund)" stopOpacity="0.1" />
          <stop offset="0.55" stopColor="var(--c-fund)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--c-violet)" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id="prism-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--c-fund)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--c-fund)" stopOpacity="0.62" />
        </linearGradient>
      </defs>
      <path d={`M${apex[0]} ${apex[1]} l${dx} ${dy} L${right[0] + dx} ${right[1] + dy} L${right[0]} ${right[1]} Z`} fill="var(--paper)" />
      <path d={triangle(s)} fill="var(--paper)" />
      {/* Light inside the glass, then the five rays leaving the side face. */}
      {exits(s).map(([x, y], i) => (
        <g key={i} fill="none" stroke={RAYS[i]}>
          <path d={`M${e.x} ${e.y} L${x} ${y} l${dx / 2} ${dy / 2}`} strokeWidth="1.5" opacity="0.55" />
          <path d={curve(x + dx / 2, y + dy / 2, s.w, rowY(i))} strokeWidth={s.w < 220 ? 3.5 : 5.5} />
        </g>
      ))}
      <path d={`M${apex[0]} ${apex[1]} l${dx} ${dy} L${right[0] + dx} ${right[1] + dy} L${right[0]} ${right[1]} Z`} fill="url(#prism-side)" stroke="var(--c-fund)" strokeOpacity="0.55" strokeWidth="1.5" />
      <path d={triangle(s)} fill="url(#prism-front)" stroke="var(--c-fund)" strokeWidth="1.75" />
      <path d={`M${apex[0] - s.half * 0.1} ${s.top + s.half * 0.42} L${s.left + s.half * 0.32} ${s.base - s.half * 0.2}`} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="4" />
      <LineIn {...s} />
    </>
  );
}

function Layers(s: Shape) {
  const h = s.base - s.top;
  const gap = 5;
  const step = (h + gap) / ROWS;
  const cx = s.left + s.half;
  return (
    <>
      {RAYS.map((color, i) => {
        const y0 = i * step;
        const y1 = y0 + step - gap;
        const x = (y: number) => (y / h) * s.half;
        const mid = (y0 + y1) / 2;
        return (
          <g key={i}>
            <path d={curve(cx + x(mid) + 8, s.top + mid, s.w - 4, rowY(i))} fill="none" stroke={color} strokeWidth="1.75" strokeDasharray="1 6" />
            <path d={`M${cx - x(y0)} ${s.top + y0} H${cx + x(y0)} L${cx + x(y1)} ${s.top + y1} H${cx - x(y1)} Z`} fill={color} stroke={color} strokeWidth="3" />
          </g>
        );
      })}
    </>
  );
}

function Facets(s: Shape) {
  const n = 4;
  const at = (row: number, k: number) => `${s.left + s.half + ((k - row / 2) * 2 * s.half) / n} ${s.top + ((s.base - s.top) * row) / n}`;
  const shades = [55, 30, 78, 42, 92, 24, 66, 36, 84, 50, 70, 28, 96, 44, 60, 34];
  let c = 0;
  const cells = [];
  for (let row = 0; row < n; row++) {
    for (let k = 0; k <= row; k++) cells.push(`M${at(row, k)} L${at(row + 1, k)} L${at(row + 1, k + 1)} Z`);
    for (let k = 0; k < row; k++) cells.push(`M${at(row, k)} L${at(row, k + 1)} L${at(row + 1, k + 1)} Z`);
  }
  return (
    <>
      {exits(s).map(([x, y], i) => <path key={i} d={curve(x, y, s.w, rowY(i))} fill="none" stroke={RAYS[i]} strokeWidth="3.5" />)}
      <LineIn {...s} />
      {cells.map((d) => <path key={d} d={d} fill={`color-mix(in srgb, var(--c-fund) ${shades[c++]}%, var(--paper))`} stroke="var(--paper)" strokeWidth="1.5" />)}
    </>
  );
}

/** Tiny charts, 24 units square: rank, steadiness, falls, steps and cost. */
const ICONS = [
  <path key="0" d="M5 19V13M12 19V5M19 19V10" strokeWidth="4" />,
  <path key="1" d="M3 14c3-5 5-5 8-2s6 2 10-4" />,
  <path key="2" d="M3 6l4 2 4 11 4-8 6-4" />,
  <path key="3" d="M4 19v-5h5v-4h5V6h6" />,
  <path key="4" d="M12 3a9 9 0 1 0 9 9h-9Z" />,
];

function Charts(s: Shape) {
  const size = s.w < 220 ? 30 : 46;
  const x1 = s.w - size;
  return (
    <>
      {exits(s).map(([x, y], i) => (
        <g key={i}>
          <path d={curve(x, y, x1, rowY(i))} fill="none" stroke={RAYS[i]} strokeWidth="3" />
          <rect x={x1} y={rowY(i) - size / 2} width={size} height={size} rx={size * 0.26} fill={`color-mix(in srgb, ${RAYS[i]} 16%, var(--paper))`} />
          <g transform={`translate(${x1 + size * 0.22} ${rowY(i) - size * 0.28}) scale(${(size * 0.56) / 24})`} fill="none" stroke={RAYS[i]} strokeWidth="2.6">{ICONS[i]}</g>
        </g>
      ))}
      <LineIn {...s} />
      <path d={triangle(s)} fill="color-mix(in srgb, var(--c-fund) 9%, var(--paper))" stroke="var(--ink)" strokeWidth="3" />
    </>
  );
}

const DRAWINGS: Record<PrismStyle, (s: Shape) => React.ReactNode> = { charts: Charts, glass: Glass, layers: Layers, facets: Facets, line: Line };
