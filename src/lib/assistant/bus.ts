"use client";

/**
 * Lets any part of the page hand a question to the assistant widget
 * (the hero ask bar, suggestion chips, "ask about this" buttons).
 */
type AskDetail = { text?: string; listen?: boolean };

const EVENT = "turnover:ask";

export function askAssistant(detail: AskDetail = {}) {
  window.dispatchEvent(new CustomEvent<AskDetail>(EVENT, { detail }));
}

export function onAsk(handler: (detail: AskDetail) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<AskDetail>).detail ?? {});
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
