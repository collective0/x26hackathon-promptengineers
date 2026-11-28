"use client";

import { motion, useReducedMotion } from "motion/react";

type Props = {
  size?: number;
  /** Bars move with more energy while listening. */
  active?: boolean;
  className?: string;
};

const BARS = [0.42, 0.78, 1, 0.62, 0.36];

/** The assistant's face: a bronze disc with a small voice waveform. */
export function Orb({ size = 44, active = false, className }: Props) {
  const reduce = useReducedMotion();
  const h = size * 0.42;
  return (
    <span
      aria-hidden
      className={`relative grid flex-none place-items-center rounded-full ${className ?? ""}`}
      style={{
        width: size,
        height: size,
        background: "linear-gradient(135deg, #f1dcc0 0%, #c9a57c 45%, #a47c52 78%, #e3c8a4 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55), 0 6px 16px rgba(143,106,67,0.32)",
      }}
    >
      {active ? <span className="absolute inset-0 animate-pulse-ring rounded-full bg-bronze-2/50" /> : null}
      <span className="relative flex items-center" style={{ gap: Math.max(2, size * 0.055), height: h }}>
        {BARS.map((b, i) => (
          <motion.span
            key={i}
            className="rounded-full bg-[#161616]"
            style={{ width: Math.max(2, size * 0.06), height: h, originY: 0.5 }}
            initial={false}
            animate={
              reduce
                ? { scaleY: b }
                : { scaleY: active ? [b * 0.35, 1, b * 0.5, 0.9, b * 0.35] : [b * 0.55, b, b * 0.7, b * 0.55] }
            }
            transition={
              reduce
                ? { duration: 0 }
                : { duration: active ? 0.9 : 2.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 }
            }
          />
        ))}
      </span>
    </span>
  );
}
