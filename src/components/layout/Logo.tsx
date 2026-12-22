/**
 * A solid prism that takes in one thin line and sends out four bars.
 * The bars step in length like a small bar chart.
 */
export function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      <path d="M0 25.5 L17 21" stroke="currentColor" strokeWidth="2.6" />
      <path d="M26 3 L46 37 H6 Z" fill="currentColor" />
      <path d="M35.4 14.5 H52" stroke="#1f57c3" strokeWidth="4.6" />
      <path d="M38.8 20.8 H64" stroke="#0f8a6d" strokeWidth="4.6" />
      <path d="M42.4 27.1 H58" stroke="#e58a1f" strokeWidth="4.6" />
      <path d="M46 33.4 H54" stroke="#8a4fc0" strokeWidth="4.6" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-7 w-auto" />
      <span className="wide text-lg font-bold">FundPrism</span>
    </span>
  );
}
