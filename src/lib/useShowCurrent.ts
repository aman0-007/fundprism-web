import { useEffect, useRef } from "react";

/** Scrolls a row sideways until the chosen item is at its start. Does nothing when the whole row fits. */
export function useShowCurrent<T extends HTMLElement>(current: unknown, selector: string, inset: (row: T) => number = () => 16) {
  const row = useRef<T>(null);
  useEffect(() => {
    const item = row.current?.querySelector<HTMLElement>(selector);
    if (item) row.current!.scrollLeft = item.offsetLeft - inset(row.current!);
    // Only a new choice moves the row, so the reader's own scrolling is kept.
  }, [current]);
  return row;
}
