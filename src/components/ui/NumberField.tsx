"use client";

import { useEffect, useId, useState } from "react";

interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

/** A number box that only passes on values inside its limits. */
export function NumberField({ label, value, onChange, min, max, step = 1, unit }: Props) {
  const [text, setText] = useState(String(value));
  const id = useId();
  useEffect(() => setText((t) => (Number(t) === value && t !== "" ? t : String(value))), [value]);
  const valid = text !== "" && Number(text) >= min && Number(text) <= max;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={text}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-help`}
          onChange={(e) => {
            setText(e.target.value);
            const v = Number(e.target.value);
            if (e.target.value !== "" && v >= min && v <= max) onChange(v);
          }}
          className={`min-h-11 w-full min-w-0 rounded-card border bg-paper px-3 ${valid ? "border-[#c8d0de]" : "border-2 border-amber"}`}
        />
        {unit && <span className="shrink-0 text-sm text-muted">{unit}</span>}
      </div>
      {!valid && <p id={`${id}-help`} className="mt-1 text-sm">Enter {min.toLocaleString("en-IN")} to {max.toLocaleString("en-IN")}. The result still uses {value.toLocaleString("en-IN")}.</p>}
    </div>
  );
}
