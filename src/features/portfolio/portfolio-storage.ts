"use client";

import { useMemo, useSyncExternalStore } from "react";
import { portfolioSchema, type PortfolioProperty } from "@/contracts/portfolio";

const storageKey = "turnover:properties:1";
const changeEvent = "turnover-properties-change";

function rawPortfolio() {
  try { return window.localStorage.getItem(storageKey) ?? "[]"; }
  catch { return "[]"; }
}

function decode(raw: string): PortfolioProperty[] {
  try {
    const parsed = portfolioSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch { return []; }
}

export function readPortfolio() {
  return decode(rawPortfolio());
}

export function savePortfolio(properties: PortfolioProperty[]) {
  const parsed = portfolioSchema.parse(properties);
  window.localStorage.setItem(storageKey, JSON.stringify(parsed));
  window.dispatchEvent(new Event(changeEvent));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function usePortfolio() {
  const raw = useSyncExternalStore(subscribe, rawPortfolio, () => "[]");
  return useMemo(() => decode(raw), [raw]);
}
