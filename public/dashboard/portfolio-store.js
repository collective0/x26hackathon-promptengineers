import { syncVoiceOSWorkspace } from "./voiceos-sync.js";

export const portfolioKey = "turnover:properties:1";
export const portfolioChangeEvent = "turnover-properties-change";
export const portfolioLimit = 20;
export const maximumMoneyCents = 100_000_000;

export function readPortfolioText() {
  try {
    return window.localStorage.getItem(portfolioKey) ?? "[]";
  } catch {
    return "[]";
  }
}

/** @returns {import("../../src/contracts/portfolio.ts").PortfolioProperty[]} */
export function readPortfolioRecords() {
  try {
    const records = JSON.parse(readPortfolioText());
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

/** @param {import("../../src/contracts/portfolio.ts").PortfolioProperty[]} records */
export function writePortfolioRecords(records) {
  window.localStorage.setItem(portfolioKey, JSON.stringify(records));
  window.dispatchEvent(new Event(portfolioChangeEvent));
  syncVoiceOSWorkspace({ portfolio: records });
}
