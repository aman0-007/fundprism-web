"use client";

import { useState } from "react";

/** Copies the page address, which carries every choice made on the page. */
export function CopyLink() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 4000);
  }
  return (
    <div>
      <button type="button" onClick={copy} className="min-h-11 rounded-card border border-line bg-paper px-4 font-semibold hover:bg-mist">
        {state === "copied" ? "Link copied" : "Copy link"}
      </button>
      <p className="mt-1 text-sm text-muted" aria-live="polite">
        {state === "failed" ? "Copying is blocked here. Copy the address from your browser instead." : "Opens this exact view."}
      </p>
    </div>
  );
}
