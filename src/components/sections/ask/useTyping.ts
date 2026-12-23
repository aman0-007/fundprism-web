import { useEffect, useState } from "react";

const TYPE_MS = 55;
const ERASE_MS = 22;
const READ_MS = 1900;
const GAP_MS = 350;

/** Types each question in turn, letter by letter, while `on`. Shows them whole for people who prefer less motion. */
export function useTyping(questions: string[], on: boolean) {
  const [{ index, length, erasing }, setStep] = useState({ index: 0, length: 0, erasing: false });
  const question = questions[index % questions.length];
  useEffect(() => {
    if (!on) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep({ index: 0, length: questions[0].length, erasing: false });
    const full = !erasing && length === question.length;
    const empty = erasing && length === 0;
    const timer = setTimeout(
      () => setStep(empty ? { index: (index + 1) % questions.length, length: 0, erasing: false } : full ? { index, length, erasing: true } : { index, length: length + (erasing ? -1 : 1), erasing }),
      full ? READ_MS : empty ? GAP_MS : erasing ? ERASE_MS : TYPE_MS,
    );
    return () => clearTimeout(timer);
  }, [on, index, length, erasing, question, questions]);
  return { question, typed: question.slice(0, length) };
}
