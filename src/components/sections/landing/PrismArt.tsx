"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { COLORS } from "@/config/theme";

export const ROW = 84;
const ROWS = 5;
const H = ROW * ROWS;
const CY = H / 2;

/** One colour for each answer beside the prism, top to bottom. */
export const RAYS = [COLORS.fund, COLORS.green, COLORS.below, COLORS.median, COLORS.violet];

type Point = [x: number, y: number];
const N = 4; // facets along each edge
/** How much blue each front facet holds, in percent. Uneven on purpose, like a cut stone. */
const FRONT = [40, 26, 58, 34, 66, 18, 48, 28, 74, 38, 56, 22, 82, 30, 46, 64];
/** How much shadow is mixed into each side facet, in percent. */
const SIDE = [10, 24, 16, 34, 22, 42, 30, 50];

const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const shape = (...points: Point[]) => `M${points.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join(" L")} Z`;
const curve = ([x0, y0]: Point, [x1, y1]: Point) => `M${x0} ${y0} C${(x0 + x1) / 2} ${y0}, ${(x0 + x1) / 2} ${y1}, ${x1} ${y1}`;

/** A cut-glass prism in 3D: one line goes in, five rays come out. It fits whatever width it is given. */
export function PrismArt() {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  useLayoutEffect(() => {
    const measure = () => setW(box.current!.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const half = Math.min(106, w * 0.25);
  const left = Math.min(44, w * 0.08);
  const top: Point = [left + half, CY - half * 0.86];
  const right: Point = [left + 2 * half, CY + half * 0.98];
  const start: Point = [left, right[1]];
  // The back edge sits up and to the right of the front one.
  const back = ([x, y]: Point): Point => [x + half * 0.4, y - half * 0.26];

  const at = (row: number, k: number): Point => (row ? between(between(top, start, row / N), between(top, right, row / N), k / row) : top);
  const front: string[] = [];
  const side: string[] = [];
  for (let row = 0; row < N; row++) {
    for (let k = 0; k <= row; k++) front.push(shape(at(row, k), at(row + 1, k), at(row + 1, k + 1)));
    for (let k = 0; k < row; k++) front.push(shape(at(row, k), at(row, k + 1), at(row + 1, k + 1)));
    const a = at(row, row);
    const b = at(row + 1, row + 1);
    side.push(shape(a, back(a), b), shape(back(a), back(b), b));
  }
  const entry = between(top, start, 0.58);
  const edge = { stroke: "var(--paper)", strokeWidth: 1.25 };

  return (
    <div ref={box} className="min-w-0 flex-1 overflow-hidden">
      <svg viewBox={`0 0 ${w} ${H}`} width={w} height={H} className="block" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx={left + half * 1.2} cy={right[1] + 9} rx={half * 1.12} ry={half * 0.07} fill="#0d1526" opacity="0.1" />
        {/* The rays start behind the side face, so they seem to leave its far edge. */}
        {RAYS.map((color, i) => {
          const from = back(between(top, right, 0.3 + i * 0.13));
          return <path key={color} d={curve([from[0] - 4, from[1]], [w, ROW * (i + 0.5)])} fill="none" stroke={color} strokeWidth={w < 220 ? 3 : 4} />;
        })}
        <path d={`M2 ${entry[1] + 12} L${entry[0]} ${entry[1]}`} stroke="var(--ink)" strokeWidth="3" />
        {side.map((d, i) => <path key={d} d={d} fill={`color-mix(in srgb, #0d1f4d ${SIDE[i]}%, var(--q1))`} {...edge} />)}
        {front.map((d, i) => <path key={d} d={d} fill={`color-mix(in srgb, var(--c-fund) ${FRONT[i]}%, var(--facet))`} {...edge} />)}
      </svg>
    </div>
  );
}
