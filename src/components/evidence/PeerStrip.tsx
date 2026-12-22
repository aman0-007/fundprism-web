import { QUARTILE, COLORS } from "@/config/theme";
import { quartileBands, type Quartile } from "@/lib/calculations/peers";
import type { Evidence } from "@/lib/evidence";

/** Every compared value on one scale, lowest on the left, with the chosen one marked. */
export function PeerStrip({ strip }: { strip: NonNullable<Evidence["strip"]> }) {
  const { points, index, format } = strip;
  const all = [...points.map((p) => p.value), ...(index ? [index.value] : [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const at = (v: number) => (hi === lo ? 50 : 3 + ((v - lo) / (hi - lo)) * 94);
  const ranked = points.filter((p): p is typeof p & { quartile: Quartile } => p.quartile !== undefined);
  const bands = quartileBands(ranked);
  const own = points.find((p) => p.own);
  const low = Math.min(...points.map((p) => p.value));
  const high = Math.max(...points.map((p) => p.value));
  return (
    <div>
      <div className="relative h-5 text-xs text-muted">
        {index && <span className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.min(92, Math.max(8, at(index.value)))}%` }}>Index</span>}
      </div>
      <div className="relative mt-3 h-9 rounded-[6px] bg-mist" role="img" aria-label={`${own ? `This figure is ${format(own.value)}. ` : ""}Lowest ${format(low)}, highest ${format(high)}${index ? `, index ${format(index.value)}` : ""}.`}>
        {bands.map((b, i) => (
          <span
            key={b.quartile}
            className="absolute inset-y-0 flex items-end justify-center overflow-hidden first:rounded-l-[6px] text-[0.65rem] leading-none font-bold"
            style={{ left: `${i === 0 ? 0 : at(b.from)}%`, right: `${i === bands.length - 1 ? 0 : 100 - at(b.to)}%`, background: QUARTILE[b.quartile].fill, color: QUARTILE[b.quartile].text }}
          />
        ))}
        {index && <span className="absolute -top-2.5 size-0 -translate-x-1/2 border-x-[6px] border-t-[9px] border-x-transparent border-t-ink" style={{ left: `${at(index.value)}%` }} />}
        {points.filter((p) => !p.own).map((p) => (
          <span key={p.name} title={`${p.name}: ${format(p.value)}`} className="absolute top-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-white" style={{ left: `${at(p.value)}%`, background: COLORS.muted }} />
        ))}
        {own && <span title={`${own.name}: ${format(own.value)}`} className="absolute top-1/2 size-5 -translate-1/2 rounded-full border-[3px] border-white bg-ink" style={{ left: `${at(own.value)}%` }} />}
      </div>
      <div className="mt-1.5 flex justify-between text-sm text-muted">
        <span>Lowest {format(low)}</span>
        <span>Highest {format(high)}</span>
      </div>
      {bands.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-hidden="true">
          {([1, 2, 3, 4] as const).map((q) => <li key={q} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px]" style={{ background: QUARTILE[q].fill }} />Q{q}</li>)}
        </ul>
      )}
    </div>
  );
}
