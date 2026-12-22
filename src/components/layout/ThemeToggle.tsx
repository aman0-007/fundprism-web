"use client";

/** Switches between light and dark, and remembers the choice in this browser. */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private windows can block storage. The switch still works until the page is reloaded.
    }
  }
  const icon = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark theme" title="Light or dark" className="flex size-10 items-center justify-center rounded-card text-muted hover:bg-mist hover:text-ink">
      <svg {...icon} className="size-5 dark:hidden"><path d="M20 14.5A8.5 8.5 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z" /></svg>
      <svg {...icon} className="hidden size-5 dark:block"><circle cx="12" cy="12" r="4" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" /></svg>
    </button>
  );
}
