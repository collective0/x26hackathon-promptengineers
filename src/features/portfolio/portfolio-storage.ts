"use client";

import { useMemo, useSyncExternalStore } from "react";
import { portfolioSchema, type PortfolioProperty } from "@/contracts/portfolio";
import { portfolioChangeEvent, portfolioKey, readPortfolioText, writePortfolioRecords } from "../../../public/dashboard/portfolio-store.js";

function decode(raw: string): PortfolioProperty[] {
  try {
    const parsed = portfolioSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch { return []; }
}

export function readPortfolio() {
  return decode(readPortfolioText());
}

export function savePortfolio(properties: PortfolioProperty[]) {
  const parsed = portfolioSchema.parse(properties);
  writePortfolioRecords(parsed);
}

function subscribe(onChange: () => void) {
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key === portfolioKey || event.key === null) onChange();
  };
  window.addEventListener("storage", fromOtherTab);
  window.addEventListener(portfolioChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", fromOtherTab);
    window.removeEventListener(portfolioChangeEvent, onChange);
  };
}

export function usePortfolio() {
  const raw = useSyncExternalStore(subscribe, readPortfolioText, () => "[]");
  return useMemo(() => decode(raw), [raw]);
}
