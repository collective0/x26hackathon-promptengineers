"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * App-wide client providers: smooth inertial scrolling (the calm, weighted
 * feel of the page) and a single motion config that honours the visitor's
 * reduced-motion preference everywhere.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis root options={{ lerp: 0.11, wheelMultiplier: 1, anchors: true }}>
        {children}
      </ReactLenis>
    </MotionConfig>
  );
}
