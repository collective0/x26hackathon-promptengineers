"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { SavedScenario } from "@/contracts/property";

/**
 * Tiny browser-side store for things the prototype remembers without an
 * account: saved properties, the compare tray, saved renovation scenarios and
 * tracked comparables. Backed by localStorage, shared across tabs, and safe
 * to read during server rendering (it returns the fallback there).
 */

const PREFIX = "turnover:";
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PREFIX + key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

function write<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the UI still works for the session.
    cache.set(key, { raw: JSON.stringify(value), value });
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith(PREFIX)) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStored<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback);
      write(key, typeof next === "function" ? (next as (p: T) => T)(prev) : next);
    },
    [key, fallback],
  );
  return [value, set];
}

const EMPTY: string[] = [];
const NO_SCENARIOS: SavedScenario[] = [];

/** Property ids the user has saved (the heart button). */
export function useSaved() {
  const [ids, setIds] = useStored<string[]>("saved", EMPTY);
  const toggle = useCallback(
    (id: string) => setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [setIds],
  );
  return { ids, toggle, has: (id: string) => ids.includes(id) };
}

export const MAX_COMPARE = 3;

/** Up to three property ids queued for side-by-side comparison. */
export function useCompare() {
  const [ids, setIds] = useStored<string[]>("compare", EMPTY);
  const toggle = useCallback(
    (id: string) =>
      setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-MAX_COMPARE))),
    [setIds],
  );
  const clear = useCallback(() => setIds([]), [setIds]);
  return { ids, toggle, clear, has: (id: string) => ids.includes(id) };
}

export function useScenarios() {
  const [scenarios, setScenarios] = useStored<SavedScenario[]>("scenarios", NO_SCENARIOS);
  const save = useCallback((s: SavedScenario) => setScenarios((prev) => [s, ...prev].slice(0, 12)), [setScenarios]);
  const remove = useCallback((id: string) => setScenarios((prev) => prev.filter((s) => s.id !== id)), [setScenarios]);
  return { scenarios, save, remove };
}

/** Property ids whose nearby comparable listings are being tracked. */
export function useTracking() {
  const [ids, setIds] = useStored<string[]>("tracking", EMPTY);
  const toggle = useCallback(
    (id: string) => setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [setIds],
  );
  const add = useCallback((id: string) => setIds((prev) => (prev.includes(id) ? prev : [...prev, id])), [setIds]);
  return { ids, toggle, add, has: (id: string) => ids.includes(id) };
}

/** Imperative writers for code that runs outside React (the assistant). */
export const storeActions = {
  addTracking(id: string) {
    const prev = read<string[]>("tracking", EMPTY);
    if (!prev.includes(id)) write("tracking", [...prev, id]);
  },
  setCompare(ids: string[]) {
    write("compare", ids.slice(0, MAX_COMPARE));
  },
  saveScenario(s: SavedScenario) {
    write("scenarios", [s, ...read<SavedScenario[]>("scenarios", NO_SCENARIOS)].slice(0, 12));
  },
  getCompare: () => read<string[]>("compare", EMPTY),
};
