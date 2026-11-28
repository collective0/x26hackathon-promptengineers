"use client";

import { motion } from "motion/react";
import { usePrefersReducedMotion } from "@/lib/use-mounted";

/**
 * A speaking voice, drawn as a bar meter. The heights are a fixed pattern
 * rather than random so the server and the browser agree, and each bar runs
 * its own loop at a slightly different speed, which reads as a live level
 * rather than a marching animation.
 */

const PATTERN = [0.32, 0.58, 0.86, 1, 0.74, 0.46, 0.66, 0.92, 0.54, 0.3, 0.62, 0.84, 1, 0.7, 0.42, 0.58, 0.88, 0.5, 0.34, 0.6];

type Props = {
  bars?: number;
  /** Height of the tallest bar, in px. */
  height?: number;
  width?: number;
  gap?: number;
  className?: string;
  /** "listening" is lively, "idle" barely moves, "still" does not animate. */
  state?: "listening" | "idle" | "still";
  tone?: "bronze" | "ink" | "white";
};

export function Waveform({
  bars = 20,
  height = 64,
  width = 4,
  gap = 5,
  className,
  state = "listening",
  tone = "bronze",
}: Props) {
  const reduce = usePrefersReducedMotion();
  const still = state === "still" || reduce;
  const colour =
    tone === "bronze"
      ? "linear-gradient(180deg,#e3c8a4,#a47c52)"
      : tone === "white"
        ? "rgba(255,255,255,0.9)"
        : "#1f1e1c";

  return (
    <span
      aria-hidden
      className={`inline-flex items-center ${className ?? ""}`}
      style={{ gap, height }}
    >
      {Array.from({ length: bars }, (_, i) => {
        const base = PATTERN[i % PATTERN.length];
        const low = state === "idle" ? base * 0.5 : base * 0.22;
        const peak = state === "idle" ? base * 0.72 : base;
        return (
          <motion.span
            key={i}
            style={{
              width,
              height,
              borderRadius: width,
              background: colour,
              transformOrigin: "center",
            }}
            initial={{ scaleY: low }}
            animate={still ? { scaleY: base * 0.6 } : { scaleY: [low, peak, low * 1.3, peak * 0.8, low] }}
            transition={
              still
                ? { duration: 0 }
                : {
                    duration: (state === "idle" ? 3.4 : 1.5) + (i % 5) * 0.21,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: (i % 7) * 0.09,
                  }
            }
          />
        );
      })}
    </span>
  );
}
