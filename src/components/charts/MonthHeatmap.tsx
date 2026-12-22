import { heatColor } from "@/config/theme";
import { MONTHS, num } from "@/lib/format";

export interface HeatRow {
  year: number;
  /** January to December; null outside the fund's life. */
  months: (number | null)[];
  total: number | null;
}

/** Years down, months across. Colour strength follows the size of the number. */
export function MonthHeatmap({ rows, limit, totalName, dp = 1, onSelect }: { rows: HeatRow[]; limit: number; totalName: string; dp?: number; onSelect: (year: number, month: number) => void }) {
  const cell = (v: number | null, max: number, year: number, key: number) => {
    const name = `${MONTHS[key]} ${year}`;
    if (v === null) return <td key={key} className="bg-mist"><span className="sr-only">No data</span></td>;
    const c = heatColor(v / max);
    return (
      <td key={key} title={`${name}: ${num(v * 100, 2)}%`} className="p-0">
        <button type="button" aria-haspopup="dialog" aria-label={`${name}: ${num(v * 100, 2)}%`} onClick={() => onSelect(year, key)} className="h-9 w-full rounded-[5px] text-center hover:outline-2 hover:outline-ink" style={{ background: c.fill, color: c.text }}>
          {num(v * 100, dp)}
        </button>
      </td>
    );
  };
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Monthly table, scrolls sideways">
      <table className="w-full min-w-[44rem] table-fixed border-separate border-spacing-[3px] text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-14 bg-paper text-left font-semibold">Year</th>
            {MONTHS.map((m) => <th key={m} scope="col" className="pb-1 font-semibold">{m}</th>)}
            <th scope="col" className="w-20 pb-1 font-semibold">{totalName}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.year}>
              <th scope="row" className="sticky left-0 z-10 bg-paper text-left font-medium">{r.year}</th>
              {r.months.map((v, i) => cell(v, limit, r.year, i))}
              {r.total === null ? <td className="bg-mist" /> : (
                <td className="text-center font-bold">{num(r.total * 100, dp)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
