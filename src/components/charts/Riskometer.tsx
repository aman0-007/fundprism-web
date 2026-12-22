import { RISK_LEVELS, type RiskLevel } from "@/config/riskometer";
import { COLORS } from "@/config/theme";

const CX = 160;
const CY = 150;
const OUTER = 140;
const INNER = 88;
const STEP = 180 / RISK_LEVELS.length;

/** A point on the dial. 0 degrees is far left, 180 is far right. */
const at = (degrees: number, radius: number) => {
  const a = ((180 - degrees) * Math.PI) / 180;
  return `${(CX + radius * Math.cos(a)).toFixed(2)} ${(CY - radius * Math.sin(a)).toFixed(2)}`;
};

/** Half-circle dial with six coloured steps, a needle and a named key. */
export function Riskometer({ level }: { level: RiskLevel }) {
  const index = RISK_LEVELS.findIndex((l) => l.name === level);
  const angle = (index + 0.5) * STEP;
  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <svg viewBox="0 0 320 172" className="w-full max-w-sm" role="img" aria-label={`Riskometer pointing to ${level}, level ${index + 1} of 6`}>
        {RISK_LEVELS.map((l, i) => {
          const from = i * STEP + 0.7;
          const to = (i + 1) * STEP - 0.7;
          // The active step reaches further out, so it stands out without colour.
          const outer = i === index ? OUTER + 9 : OUTER;
          return (
            <path
              key={l.name}
              d={`M${at(from, INNER)} L${at(from, outer)} A${outer} ${outer} 0 0 1 ${at(to, outer)} L${at(to, INNER)} A${INNER} ${INNER} 0 0 0 ${at(from, INNER)} Z`}
              fill={l.color}
              stroke={i === index ? COLORS.ink : "none"}
              strokeWidth="2"
            />
          );
        })}
        <path d={`M${at(angle - 90, 7)} L${at(angle, INNER + 22)} L${at(angle + 90, 7)} Z`} fill={COLORS.ink} />
        <circle cx={CX} cy={CY} r="11" fill={COLORS.ink} />
      </svg>
      <p className="wide text-2xl font-semibold">{level}</p>
      <ol className="grid w-full max-w-md grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
        {RISK_LEVELS.map((l, i) => (
          <li key={l.name} aria-current={i === index ? "true" : undefined} className={`flex items-center gap-2 ${i === index ? "font-bold" : ""}`}>
            <span aria-hidden="true" className="size-3 shrink-0 rounded-[2px] border border-ink/40" style={{ background: l.color }} />
            {l.name}
          </li>
        ))}
      </ol>
    </div>
  );
}
