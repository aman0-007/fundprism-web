"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LogoMark } from "@/components/layout/Logo";

/** How long the skeleton shows before the words. The text itself is ready at once. */
const SKELETON_MS = 700;

/**
 * The prism in a chart's corner. Its own box grows into the review, floating
 * over the page, and its spot becomes the close button. Styles: .review-* in globals.css.
 */
export function ReviewButton({ title, review }: { title: string; review: () => string[] }) {
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const seen = useRef("");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setWaiting(false), SKELETON_MS);
    return () => clearTimeout(timer);
  }, [waiting]);

  const setSize = (name: string, px: number) => pop.current!.style.setProperty(name, `${px}px`);
  const place = () => {
    const b = button.current!.getBoundingClientRect();
    const page = document.documentElement.clientWidth;
    setSize("--w", Math.min(380, b.right - 16));
    pop.current!.style.right = `${page - b.right - window.scrollX}px`;
    pop.current!.style.top = `${b.top + window.scrollY}px`;
  };

  useEffect(() => {
    if (!open) return;
    const fit = () => {
      place();
      setSize("--h", inner.current!.offsetHeight + 2);
    };
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

  const show = () => {
    const words = review().join(" ");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The words must be in place before the box is measured.
    flushSync(() => {
      setText(words);
      setWaiting(words !== seen.current && !still);
    });
    seen.current = words;
    pop.current!.style.removeProperty("--h");
    place();
    pop.current!.showPopover();
    setSize("--h", inner.current!.offsetHeight + 2);
  };

  return (
    <>
      <button ref={button} type="button" onClick={show} aria-label={`Prism review: ${title}`} title="Prism review" aria-haspopup="dialog" aria-expanded={open} className="review-button">
        <LogoMark className="h-[17px] w-auto" />
      </button>
      <div ref={pop} popover="auto" role="dialog" aria-label={`Prism review: ${title}`} onBeforeToggle={(e) => setOpen(e.newState === "open")} className="review-pop">
        <div ref={inner} className="review-inner">
          <p className="flex h-[46px] items-center gap-2.5 pl-[18px] text-[0.9375rem] font-semibold"><LogoMark className="h-4 w-auto" />Prism review</p>
          <button type="button" aria-label="Close" onClick={() => pop.current!.hidePopover()} className="review-close">
            <LogoMark className="review-was h-[17px] w-auto" />
            <svg className="review-x" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg>
          </button>
          <p className="px-[18px] pt-1 pb-[18px] leading-[1.65]"><span className={`review-text ${waiting ? "review-wait" : ""}`}>{text}</span></p>
        </div>
      </div>
    </>
  );
}
