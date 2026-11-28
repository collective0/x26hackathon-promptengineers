"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Assumptions } from "@/contracts/property";
import { DEFAULT_ASSUMPTIONS } from "@/lib/finance";

type AssumptionsState = {
  assumptions: Assumptions;
  /** True when any assumption differs from the defaults. */
  edited: boolean;
  update: (patch: Partial<Assumptions>) => void;
  reset: () => void;
};

const AssumptionsContext = createContext<AssumptionsState | null>(null);

const KEYS = Object.keys(DEFAULT_ASSUMPTIONS) as Array<keyof Assumptions>;

/**
 * One set of assumptions for the whole detail page, so the sticky summary,
 * the cash-flow statement, the lease table and the upgrade cards always
 * describe the same scenario.
 */
export function AssumptionsProvider({ children }: { children: ReactNode }) {
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULT_ASSUMPTIONS);
  const update = useCallback(
    (patch: Partial<Assumptions>) => setAssumptions((prev) => ({ ...prev, ...patch })),
    [],
  );
  const reset = useCallback(() => setAssumptions(DEFAULT_ASSUMPTIONS), []);
  const value = useMemo(
    () => ({
      assumptions,
      edited: KEYS.some((k) => assumptions[k] !== DEFAULT_ASSUMPTIONS[k]),
      update,
      reset,
    }),
    [assumptions, update, reset],
  );
  return <AssumptionsContext value={value}>{children}</AssumptionsContext>;
}

export function useAssumptions(): AssumptionsState {
  const ctx = useContext(AssumptionsContext);
  if (!ctx) throw new Error("useAssumptions must be used inside <AssumptionsProvider>");
  return ctx;
}
