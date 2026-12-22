export function SearchIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.500 4.500" />
    </svg>
  );
}
