"use client";

import { useSyncExternalStore } from "react";

/**
 * Shared state for the first-visit intro, so the header (root layout) and the
 * hero (home page) can choreograph themselves around the overlay.
 *
 *   intro  : overlay is covering the page
 *   reveal : overlay is leaving; page content animates in
 *   done   : nothing in the way
 */
export type IntroPhase = "intro" | "reveal" | "done";

export const INTRO_SESSION_KEY = "turnover:intro";

let phase: IntroPhase = "done";
const listeners = new Set<() => void>();

export const introStore = {
  get: () => phase,
  set(next: IntroPhase) {
    if (next === phase) return;
    phase = next;
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

const serverSnapshot = (): IntroPhase => "done";

export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(introStore.subscribe, introStore.get, serverSnapshot);
}
