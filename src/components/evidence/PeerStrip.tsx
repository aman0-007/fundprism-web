import { COLORS, QUARTILE } from "@/config/theme";
import { spread } from "@/lib/calculations/spread";
import type { Evidence } from "@/lib/evidence";

const HEIGHT = 96;
/** Bolder than the quartile tints used behind text, so thin columns stay readable in both themes. */
const FILL = {
  1: QUARTILE[1].fill,
  2: `color-mix(in srgb, ${QUARTILE[1].fill} 52%, ${COLORS.surface})`,
  3: `color-mix(in srgb, ${QUARTILE[4].fill} 48%, ${COLORS.surface})`,
  4: QUARTILE[4].fill,
} as const;

/** How the compared values are spread, lowest on the left, with the chosen one pointed out. */
export function PeerStrip({ strip }: { strip: NonNullable<Evidence["strip"]> }) {
  const { points, index, format, one, many = `${one}s` } = strip;
  const { from, to, columns } = spread(points, 16, index?.value);
  const values = points.map((p) => p.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const own = points.find((p) => p.own);
  const ranked = points.some((p) => p.quartile !== undefined);
  const signed = !ranked && low < 0;
  const most = Math.max(...columns.map((c) => c.count));
  const at = (v: number) => ((v - from) / (to - from)) * 100;
  const range = (c: (typeof columns)[number]) => `${format(c.from)} to ${format(c.to)}: ${c.count} ${c.count === 1 ? one : many}`;
  // The label stays inside the chart when the value is near an edge.
  const mark = own ? at(own.value) : 0;
  const shift = mark < 18 ? "-0.5rem" : mark > 82 ? "calc(-100% + 0.5rem)" : "-50%";
  const keys = ranked
    ? ([1, 2, 3, 4] as const).map((q) => ({ name: `${QUARTILE[q].label}, ${QUARTILE[q].name.toLowerCase()}`, color: FILL[q] }))
    : signed ? [{ name: "Above zero", color: COLORS.fund }, { name: "Below zero", color: COLORS.below }] : [];
  return (
    <div>
      <div role="img" aria-label={`${own ? `This ${one} is at ${format(own.value)}. ` : ""}${points.length} ${many}, from ${format(low)} to ${format(high)}${index ? `. ${index.name} is at ${format(index.value)}` : ""}.`}>
        <div className="relative h-11 text-sm">
          {own && (
            <>
              <span className="absolute top-1 font-semibold whitespace-nowrap" style={{ left: `${mark}%`, transform: `translateX(${shift})` }}>This {one}, {format(own.value)}</span>
              <span className="absolute bottom-1 size-0 -translate-x-1/2 border-x-[6px] border-t-[8px] border-x-transparent border-t-ink" style={{ left: `${mark}%` }} />
            </>
          )}
        </div>
        <div className="relative flex items-end gap-[2px] border-b border-[var(--c-axis)]" style={{ height: HEIGHT }}>
          {columns.map((c) => (
            <span key={c.from} title={c.count ? range(c) : undefined} className={`flex h-full min-w-0 flex-1 flex-col justify-end ${own && !ranked && !c.own ? "opacity-70" : ""}`}>
              {c.count > 0 && (
                <span className="flex flex-col overflow-hidden rounded-t-[3px]" style={{ height: `${Math.max(5, (c.count / most) * 100)}%` }}>
                  {c.quartiles.length ? c.quartiles.map((q) => <span key={q.quartile} style={{ flex: q.count, background: FILL[q.quartile] }} />) : <span className="flex-1" style={{ background: signed && c.from < 0 ? COLORS.below : COLORS.fund }} />}
                </span>
              )}
            </span>
          ))}
          {own && <span className="absolute inset-y-0 -translate-x-1/2 border-l-2 border-ink" style={{ left: `${mark}%` }} />}
          {index && <span className="absolute inset-y-0 border-l-2 border-dashed border-[var(--c-median)]" style={{ left: `${at(index.value)}%` }} />}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-sm text-muted">
        <span>Lowest {format(low)}</span>
        <span>Highest {format(high)}</span>
      </div>
      {(keys.length > 0 || index) && (
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {keys.map((k) => <li key={k.name} className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[2px]" style={{ background: k.color }} />{k.name}</li>)}
          {index && <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 border-l-2 border-dashed border-[var(--c-median)]" />{index.name}, {format(index.value)}</li>}
        </ul>
      )}
    </div>
  );
}
