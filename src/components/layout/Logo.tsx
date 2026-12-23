import type { CSSProperties } from "react";

/** Facets of the cut-glass prism, front face then side face. app/icon.svg uses the same shapes. */
const FACETS = [
  ["M23 5 L15 20 L31 20Z", "#a9c0f3"],
  ["M15 20 L7 35 L23 35Z", "#8eabee"],
  ["M15 20 L31 20 L23 35Z", "#c9d8fa"],
  ["M31 20 L23 35 L39 35Z", "#6c91e6"],
  ["M23 5 L29.5 0.5 L31 20Z", "#3b63d0"],
  ["M29.5 0.5 L37.5 15.5 L31 20Z", "#3157bd"],
  ["M31 20 L37.5 15.5 L39 35Z", "#294aa5"],
  ["M37.5 15.5 L45.5 30.5 L39 35Z", "#1f3b88"],
] as const;

/** Tapering rays, each with a lit top and a shaded underside, as on the home page. */
const RAYS = [
  ["M40 13.5 L60 5 L61 7.5 Z", "M40 13.5 L61 7.5 L60.5 10 Z", "var(--c-fund)"],
  ["M43 19.5 L62 16.5 L62 19 Z", "M43 19.5 L62 19 L61.5 21.5 Z", "var(--c-green)"],
  ["M45.5 25 L62 27.5 L61.5 30 Z", "M45.5 25 L61.5 30 L60.5 32.3 Z", "var(--c-median)"],
] as const;

export function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 38" className={className} strokeLinejoin="round" aria-hidden="true">
      <path d="M0 24.5 L13.5 22.5 L0 28 Z" fill="currentColor" />
      {RAYS.map(([top, under, color]) => (
        <g key={color}>
          <path d={top} fill={`color-mix(in srgb, ${color} 72%, #ffffff)`} />
          <path d={under} fill={color} />
        </g>
      ))}
      {FACETS.map(([d, color]) => <path key={d} d={d} fill={color} stroke="var(--paper)" strokeWidth="0.9" />)}
    </svg>
  );
}

/** Facets in the order the light reaches them: left to right. */
const LIGHT_ORDER = [2, 0, 1, 3, 4, 5, 6, 7];

/** The logo as a loader. Its motion is in globals.css (.prism-loader). */
export function PrismLoader({ className = "h-11 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 38" className={`prism-loader ${className}`} strokeLinejoin="round" aria-hidden="true">
      <path className="beam" d="M0 24.5 L13.5 22.5 L0 28 Z" fill="currentColor" />
      {RAYS.map(([top, under, color], i) => (
        <g key={color} className="ray" style={{ "--i": i } as CSSProperties}>
          <path d={top} fill={`color-mix(in srgb, ${color} 72%, #ffffff)`} />
          <path d={under} fill={color} />
        </g>
      ))}
      {FACETS.map(([d, color], i) => <path key={d} className="facet" style={{ "--i": LIGHT_ORDER[i] } as CSSProperties} d={d} fill={color} stroke="var(--paper)" strokeWidth="0.9" />)}
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-8 w-auto" />
      <span className="display text-xl font-bold">Fund<span className="font-normal">Prism</span></span>
    </span>
  );
}
