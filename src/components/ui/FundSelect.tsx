"use client";

import { CATEGORIES } from "@/config/universe";
import type { FundMeta } from "@/types";

interface Props {
  funds: Pick<FundMeta, "id" | "name" | "category">[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
}

export function FundSelect({ funds, value, onChange, label = "Fund" }: Props) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block min-h-11 w-full rounded-card border border-[#c8d0de] bg-paper px-3 text-base font-normal text-ink"
      >
        {CATEGORIES.map((c) => (
          <optgroup key={c.id} label={c.name}>
            {funds.filter((f) => f.category === c.id).map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
