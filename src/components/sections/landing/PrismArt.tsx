"use client";

import { useEffect, useLayoutEffect, useRef, useState, type SVGAttributes } from "react";
import { isFaded, place, RAYS } from "./prism";
import motion from "./prism.module.css";

type Point = [x: number, y: number];
const N = 4; // facets along each edge
/** How much blue each front facet holds, in percent. Uneven on purpose, like a cut stone. */
const FRONT = [40, 26, 58, 34, 66, 18, 48, 28, 74, 38, 56, 22, 82, 30, 46, 64];
/** How much shadow is mixed into each side facet, in percent. */
const SIDE = [10, 24, 16, 34, 22, 42, 30, 50];

const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const shape = (...points: Point[]) => `M${points.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join(" L")} Z`;
const lit = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, #ffffff)`;
const shaded = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, #0d1f4d)`;

/** Splits a beam along its middle into a top and an underside, so it can be lit like a solid bar. */
function beam([x0, y0]: Point, [x1, y1]: Point, thin: number, thick: number) {
  const steps = 28;
  const top: Point[] = [];
  const middle: Point[] = [];
  const under: Point[] = [];
  // An S-curve that leaves and arrives level.
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const mx = (x0 + x1) / 2;
    const at: Point = [u ** 3 * x0 + 3 * u * u * t * mx + 3 * u * t * t * mx + t ** 3 * x1, (u ** 3 + 3 * u * u * t) * y0 + (3 * u * t * t + t ** 3) * y1];
    const dx = 3 * u * u * (mx - x0) + 3 * t * t * (x1 - mx);
    const dy = 6 * u * t * (y1 - y0);
    const long = Math.hypot(dx, dy) || 1;
    const half = (thin + (thick - thin) * t) / 2;
    const nx = (-dy / long) * half;
    const ny = (dx / long) * half;
    top.push([at[0] - nx, at[1] - ny]);
    middle.push([at[0] - nx * 0.1, at[1] - ny * 0.1]);
    under.push([at[0] + nx, at[1] + ny]);
  }
  return {
    top: shape(...top, ...[...middle].reverse()),
    under: shape(...middle, ...[...under].reverse()),
    all: shape(...top, ...[...under].reverse()),
    /** The same curve as a single line, for the pulse of light. */
    line: `M${x0} ${y0} C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`,
  };
}

type Pointing = Pick<SVGAttributes<Element>, "onPointerEnter" | "onPointerLeave">;
type RayProps = { index: number; from: Point; to: Point; color: string; thin: number; thick: number; gem: number; faded?: boolean; pointing: Pointing };

function Ray({ index, from, to, color, thin, thick, gem, faded, pointing }: RayProps) {
  const end: Point = [to[0] - gem - 1, to[1]];
  const b = beam(from, end, thin, thick);
  const [x, y] = end;
  const corner: Point[] = [[x, y - gem], [x + gem, y], [x, y + gem], [x - gem, y]];
  const eye: Point = [x - gem * 0.18, y - gem * 0.2];
  const light = [lit(color, 78), shaded(color, 86), shaded(color, 62), lit(color, 48)];
  return (
    <g className={motion.spoke} data-faded={faded} style={place("--i", index)} {...pointing}>
      {/* Unseen, and wider than the ray, so it is easy to point at. */}
      <path d={b.line} fill="none" stroke="transparent" strokeWidth="16" />
      <g className={motion.ray}>
        <path d={b.all} fill="#0d1526" opacity="0.16" transform="translate(2 6)" style={{ filter: "blur(3px)" }} />
        <path d={b.top} fill={lit(color, 68)} />
        <path d={b.under} fill={shaded(color, 82)} />
      </g>
      <path className={motion.pulse} d={b.line} pathLength={1} fill="none" stroke="#ffffff" strokeWidth={thick * 0.45} />
      <g className={motion.gem}>
        {corner.map((c, i) => <path key={i} d={shape(c, corner[(i + 1) % 4], eye)} fill={light[i]} stroke="var(--paper)" strokeWidth="1" />)}
      </g>
    </g>
  );
}

/** A cut-glass prism in 3D: one line goes in, five rays come out. It fits the width it is given and the height of the answers beside it. */
export function PrismArt({ active, pointAt }: { active: number | null; pointAt: (i: number) => Pointing }) {
  const box = useRef<HTMLDivElement>(null);
  const [[w, h], setSize] = useState([360, 420]);
  useLayoutEffect(() => {
    const measure = () => setSize([box.current!.clientWidth, box.current!.clientHeight]);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  // The movement runs only while the prism is in view.
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setWaiting(!entry.isIntersecting), { threshold: 0.3 });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  // Each ray ends at the middle of its answer.
  const row = h / RAYS.length;
  const half = Math.min(106, w * 0.25, h * 0.26);
  const left = Math.min(44, w * 0.08);
  const top: Point = [left + half, h / 2 - half * 0.86];
  const right: Point = [left + 2 * half, h / 2 + half * 0.98];
  const start: Point = [left, right[1]];
  // The back edge sits up and to the right of the front one.
  const back = ([x, y]: Point): Point => [x + half * 0.4, y - half * 0.26];

  const at = (row: number, k: number): Point => (row ? between(between(top, start, row / N), between(top, right, row / N), k / row) : top);
  /** One flat piece of glass, and how far right it sits, which sets when it appears. */
  const facet = (...points: [Point, Point, Point]) => {
    const middle = (points[0][0] + points[1][0] + points[2][0]) / 3;
    return { d: shape(...points), at: Number(((middle - left) / (2.4 * half)).toFixed(2)) };
  };
  const front: ReturnType<typeof facet>[] = [];
  const side: ReturnType<typeof facet>[] = [];
  for (let row = 0; row < N; row++) {
    for (let k = 0; k <= row; k++) front.push(facet(at(row, k), at(row + 1, k), at(row + 1, k + 1)));
    for (let k = 0; k < row; k++) front.push(facet(at(row, k), at(row, k + 1), at(row + 1, k + 1)));
    const a = at(row, row);
    const b = at(row + 1, row + 1);
    side.push(facet(a, back(a), b), facet(back(a), back(b), b));
  }
  const entry = between(top, start, 0.58);
  const small = w < 220;
  // The incoming line is straight: a wedge that narrows towards the glass.
  const wide = small ? 2.5 : 4;
  const tip: Point = [entry[0] + 4, entry[1]];
  const incoming = { top: shape([0, entry[1] + 12 - wide], tip, [0, entry[1] + 12]), under: shape([0, entry[1] + 12], tip, [0, entry[1] + 12 + wide]) };
  const edge = { stroke: "var(--paper)", strokeWidth: 1.25 };

  return (
    <div ref={box} data-waiting={waiting || undefined} className={`${motion.art} relative min-w-0 flex-1 overflow-hidden`}>
      <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 size-full" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
        <ellipse className={motion.shade} cx={left + half * 1.2} cy={right[1] + 9} rx={half * 1.12} ry={half * 0.07} fill="#0d1526" opacity="0.2" style={{ filter: "blur(4px)" }} />
        {/* The rays start behind the side face, so they seem to leave its far edge. */}
        {RAYS.map((color, i) => {
          const from = back(between(top, right, 0.3 + i * 0.13));
          return <Ray key={color} index={i} faded={isFaded(active, i)} pointing={pointAt(i)} from={[from[0] - 4, from[1]]} to={[w, row * (i + 0.5)]} color={color} thin={small ? 2 : 3} thick={small ? 6 : 9} gem={small ? 9 : 15} />;
        })}
        <g className={motion.light}>
          <path d={incoming.top} fill="color-mix(in srgb, var(--ink) 62%, #ffffff)" />
          <path d={incoming.under} fill={shaded("var(--ink)", 68)} />
        </g>
        {/* Keyed by position, not by shape, so resizing the window does not replay the movement. */}
        {side.map((f, i) => <path key={i} className={motion.facet} style={place("--at", f.at)} d={f.d} fill={`color-mix(in srgb, #0d1f4d ${SIDE[i]}%, var(--q1))`} {...edge} />)}
        {front.map((f, i) => <path key={i} className={motion.facet} style={place("--at", f.at)} d={f.d} fill={`color-mix(in srgb, var(--c-fund) ${FRONT[i]}%, var(--facet))`} {...edge} />)}
      </svg>
    </div>
  );
}
