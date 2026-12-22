"use client";

import { useEffect, useState } from "react";

/** False on phones, where naming every dot would only make a tangle. */
export function useRoomy(): boolean {
  const [roomy, setRoomy] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 40rem)");
    const update = () => setRoomy(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return roomy;
}
