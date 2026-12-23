import { COLORS, QUARTILE, sequentialColor } from "@/config/theme";
import type { Quartile } from "@/lib/calculations/peers";
import { pct } from "@/lib/format";

/** Small still pictures for the landing page, drawn from the site's own data. */

const W = 320;
const H = 150;
const PAD = 14;

const Frame = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>{children}</svg>
);
const Gridlines = () => <>{[0.25, 0.5, 0.75].map((t) => <path key={t} d={`M${PAD} ${H * t} H${W - PAD}`} stroke={COLORS.grid} strokeDasharray="3 4" />)}</>;

/** Maps several lines onto one shared scale. */
function paths(lines: number[][]) {
  const all = lines.flat();
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const x = (i: number, n: number) => PAD + (i / (n - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - ((v - lo) / (hi - lo)) * (H - 2 * PAD);
  return { y, d: lines.map((l) => l.map((v, i) => `${i ? "L" : "M"}${x(i, l.length).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")) };
}

export function BoardPreview({ rows }: { rows: (Quartile | null)[][] }) {
  const w = (W - 2 * PAD) / rows[0].length;
  const h = (H - 2 * PAD) / rows.length;
  return (
    <Frame label="Coloured grid of fund rankings">
      {rows.map((r, i) => r.map((q, k) => <rect key={`${i}-${k}`} x={PAD + k * w + 1.5} y={PAD + i * h + 1.5} width={w - 3} height={h - 3} rx="4" fill={q ? QUARTILE[q].fill : COLORS.mist} />))}
    </Frame>
  );
}

/** A main line, with an optional quieter one behind it. */
export function LinePreview({ main, other, label }: { main: number[]; other?: number[]; label: string }) {
  const p = paths(other ? [main, other] : [main]);
  return (
    <Frame label={label}>
      <Gridlines />
      {p.d[1] && <path d={p.d[1]} fill="none" stroke={COLORS.benchmark} strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />}
      <path d={p.d[0]} fill="none" stroke={COLORS.fund} strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round" />
    </Frame>
  );
}

export function FallPreview({ values }: { values: number[] }) {
  const p = paths([values]);
  return (
    <Frame label="A fund's falls from its highest point">
      <Gridlines />
      <path d={`${p.d[0]} L${W - PAD} ${p.y(0)} L${PAD} ${p.y(0)} Z`} fill={COLORS.below} opacity="0.12" />
      <path d={p.d[0]} fill="none" stroke={COLORS.below} strokeWidth="2.25" strokeLinejoin="round" />
    </Frame>
  );
}

export function BridgePreview({ index, parts, fund }: { index: number; parts: number[]; fund: number }) {
  const steps: { from: number; to: number; color: string }[] = [{ from: 0, to: index, color: COLORS.ink }];
  let level = index;
  for (const v of parts) {
    steps.push({ from: level, to: level + v, color: v < 0 ? COLORS.below : COLORS.fund });
    level += v;
  }
  steps.push({ from: 0, to: fund, color: COLORS.ink });
  const levels = steps.flatMap((s) => [s.from, s.to]);
  const [lo, hi] = [Math.min(...levels), Math.max(...levels)];
  const y = (v: number) => H - PAD - ((v - lo) / (hi - lo)) * (H - 2 * PAD);
  const w = (W - 2 * PAD) / steps.length;
  return (
    <Frame label="Steps from the index return to the fund return">
      <Gridlines />
      {steps.map((s, i) => <rect key={i} x={PAD + i * w + w * 0.22} width={w * 0.56} y={y(Math.max(s.from, s.to))} height={Math.max(3, Math.abs(y(s.from) - y(s.to)))} rx="3" fill={s.color} />)}
    </Frame>
  );
}

export function OverlapPreview({ values }: { values: number[][] }) {
  const n = values.length;
  const w = (W - 2 * PAD) / n;
  const h = (H - 2 * PAD) / n;
  return (
    <Frame label="Grid showing how much funds hold in common">
      {values.map((r, i) => r.map((v, k) => {
        const c = sequentialColor(v / 0.8);
        return (
          <g key={`${i}-${k}`}>
            <rect x={PAD + k * w + 1.5} y={PAD + i * h + 1.5} width={w - 3} height={h - 3} rx="5" fill={i === k ? "var(--canvas)" : c.fill} />
            {i !== k && <text x={PAD + (k + 0.5) * w} y={PAD + (i + 0.5) * h + 4.5} textAnchor="middle" fontSize="13" fontWeight="600" className="max-sm:hidden" fill={c.text}>{pct(v, 0)}</text>}
          </g>
        );
      }))}
    </Frame>
  );
}
