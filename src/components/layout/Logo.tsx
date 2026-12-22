/** An outlined prism: one line goes in, four coloured rays fan out. */
export function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 40" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 25 L16 21.5" stroke="currentColor" strokeWidth="3" />
      <path d="M26 5 L43 35 H9 Z" stroke="currentColor" strokeWidth="3.4" />
      <path d="M38.5 16 L57 8" stroke="var(--c-fund)" strokeWidth="3.4" />
      <path d="M41.5 21 L57 17.5" stroke="var(--c-green)" strokeWidth="3.4" />
      <path d="M44 26 L57 27" stroke="var(--c-median)" strokeWidth="3.4" />
      <path d="M47 31.5 L57 36.5" stroke="var(--c-violet)" strokeWidth="3.4" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-7 w-auto" />
      <span className="display text-xl font-bold">Fund<span className="font-normal">Prism</span></span>
    </span>
  );
}
