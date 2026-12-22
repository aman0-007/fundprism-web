import { pct } from "@/lib/format";

export interface ShareRow {
  name: string;
  parts: { name: string; value: number; color: string; text: string }[];
}

/** One full-width bar per row, cut into shares. Compares two or three mixes. */
export function ShareBars({ rows }: { rows: ShareRow[] }) {
  return (
    <div className="space-y-6 py-3">
      {rows.map((r) => (
        <div key={r.name}>
          <p className="text-sm font-semibold">{r.name}</p>
          <div className="mt-2 flex h-8 gap-0.5 overflow-hidden rounded-[6px]" role="img" aria-label={`${r.name}: ${r.parts.map((p) => `${p.name} ${pct(p.value)}`).join(", ")}`}>
            {r.parts.filter((p) => p.value > 0.0005).map((p) => (
              <div key={p.name} title={`${p.name}: ${pct(p.value)}`} className="flex items-center justify-center text-sm font-semibold" style={{ width: `${p.value * 100}%`, background: p.color, color: p.text }}>
                {p.value >= 0.1 && pct(p.value, 0)}
              </div>
            ))}
          </div>
        </div>
      ))}
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {rows[0].parts.map((p) => (
          <li key={p.name} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-[2px]" style={{ background: p.color }} />{p.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
