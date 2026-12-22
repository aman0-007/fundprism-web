"use client";

import { sequentialColor } from "@/config/theme";

interface Props {
  names: string[];
  /** values[row][column] */
  values: number[][];
  format: (v: number) => string;
  /** Value that gets the strongest colour. */
  max: number;
  label: string;
  onSelect: (row: number, column: number) => void;
}

/** Every item against every other. The diagonal is each one against itself, so it is left blank. */
export function MatrixHeatmap({ names, values, format, max, label, onSelect }: Props) {
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={`${label}, scrolls sideways`}>
      <table className="w-full table-fixed border-separate border-spacing-[3px] text-sm" style={{ minWidth: `${7 + names.length * 4.6}rem` }}>
        <thead>
          <tr>
            <td className="sticky left-0 z-10 w-28 bg-paper" />
            {names.map((n) => <th key={n} scope="col" className="px-1 pb-1 align-bottom text-xs leading-tight font-semibold">{n}</th>)}
          </tr>
        </thead>
        <tbody>
          {names.map((row, r) => (
            <tr key={row}>
              <th scope="row" className="sticky left-0 z-10 bg-paper pr-2 text-left text-xs leading-tight font-semibold">{row}</th>
              {names.map((column, c) => {
                if (r === c) return <td key={column} className="bg-mist"><span className="sr-only">Same fund</span></td>;
                const color = sequentialColor(values[r][c] / max);
                return (
                  <td key={column} title={`${row} and ${column}: ${format(values[r][c])}`} className="p-0">
                    <button type="button" aria-haspopup="dialog" aria-label={`${row} and ${column}: ${format(values[r][c])}`} onClick={() => onSelect(r, c)} className="h-12 w-full rounded-[5px] text-center font-semibold hover:outline-2 hover:outline-ink" style={{ background: color.fill, color: color.text }}>
                      {format(values[r][c])}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
