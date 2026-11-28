import { syncVoiceOSWorkspace } from "./voiceos-sync.js";
import { readCalendarEvents, voiceOSCalendarSnapshot } from "./calendar-store.js";
import { torontoPortfolioText } from "./toronto-listings.js";

export const portfolioKey = "turnover:properties:1";
export const legacyWorkspaceKey = "turnover-workspace-v2";
export const portfolioChangeEvent = "turnover-properties-change";
export const portfolioLimit = 20;
export const maximumMoneyCents = 100_000_000;

export function readSavedPortfolioText() {
  try {
    return window.localStorage.getItem(portfolioKey);
  } catch {
    return null;
  }
}

export function readPortfolioText() {
  const saved = readSavedPortfolioText();
  if (saved !== null) return saved;
  try {
    const legacy = JSON.parse(window.localStorage.getItem(legacyWorkspaceKey) ?? "null");
    if (legacy?.mapPins?.length) return "[]";
  } catch { /* The public listings also work with storage disabled. */ }
  return torontoPortfolioText;
}

/** @param {string} [raw] @returns {import("../../src/contracts/portfolio.ts").PortfolioProperty[]} */
export function readPortfolioRecords(raw = readPortfolioText()) {
  try {
    const records = JSON.parse(raw);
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

const autoSyncIntervalMs = 60_000;
let lastAutoSync = 0;

/**
 * Re-sends this browser's properties and calendar to the paired VoiceOS
 * workspace when a CRM page opens or regains focus, so a missed or failed sync
 * is repaired without pressing Sync now. The server accepts it only from the
 * browser holding the private owner cookie; other browsers get 401 and stop.
 * An empty list is never sent, so a fresh browser cannot clear the workspace.
 */
export function autoSyncVoiceOS() {
  if (Date.now() - lastAutoSync < autoSyncIntervalMs) return;
  const portfolio = readPortfolioRecords(readSavedPortfolioText() ?? "[]");
  if (!portfolio.length) return;
  lastAutoSync = Date.now();
  syncVoiceOSWorkspace({ portfolio, ...(readCalendarEvents().length ? { calendar: voiceOSCalendarSnapshot() } : {}) }, { quiet: true });
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  autoSyncVoiceOS();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") autoSyncVoiceOS(); });
}
