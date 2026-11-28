import type { Range } from "@/contracts/property";

export type Tone = "good" | "warn" | "bad";

/** Negative across the whole range, straddling zero, or positive throughout. */
export const flowTone = (r: Range): Tone => (r.high < 0 ? "bad" : r.low < 0 ? "warn" : "good");

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
};

/** "3.1 – 3.6%", or "−1.2% to 0.8%" when the range dips below zero. */
export function pctSpan(a: number, b: number, digits = 1): string {
  const lo = Number(Math.min(a, b).toFixed(digits));
  const hi = Number(Math.max(a, b).toFixed(digits));
  const f = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}`;
  if (lo === hi) return `${f(lo)}%`;
  return lo < 0 ? `${f(lo)}% to ${f(hi)}%` : `${f(lo)} – ${f(hi)}%`;
}

/** Shared grid for the body and its skeleton: main column plus a 360px summary rail. */
export const BODY_GRID =
  "wrap grid gap-x-[clamp(40px,5vw,80px)] gap-y-12 pb-[clamp(72px,9vw,128px)] pt-[clamp(40px,6vw,88px)] lg:grid-cols-[minmax(0,1fr)_360px]";
export const BODY_MAIN = "min-w-0 space-y-[clamp(72px,8vw,112px)] lg:col-start-1 lg:row-start-1";
export const BODY_RAIL = "min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:self-start";
