"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False on the server and during hydration, true afterwards. */
export const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

const reducedQuery = "(prefers-reduced-motion: reduce)";

function subscribeReduced(listener: () => void) {
  const mq = window.matchMedia(reducedQuery);
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

/** The visitor's reduced-motion preference, safe to read during render. */
export const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
