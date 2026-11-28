"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Trash2, Undo2 } from "lucide-react";
import type { SavedScenario } from "@/contracts/property";
import { EASE_OUT, Reveal } from "@/components/ui/reveal";
import { cadRange, shortDate } from "@/lib/format";
import { useMounted } from "@/lib/use-mounted";

type Props = {
  scenarios: SavedScenario[];
  /** Id of the saved scenario that matches the plan on screen. */
  activeId?: string;
  onLoad: (scenario: SavedScenario) => void;
  onRemove: (id: string) => void;
};

/** "Saved 28 Nov 2026", from the ISO timestamp stored with the scenario. */
const savedOn = (iso: string) => {
  const day = typeof iso === "string" ? iso.slice(0, 10) : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? `Saved ${shortDate(day)}` : "Saved earlier";
};

export function SavedScenarios({ scenarios, activeId, onLoad, onRemove }: Props) {
  // The list lives in this browser, so it is only known once the page is running there.
  const mounted = useMounted();

  return (
    <div>
      <Reveal className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <p className="eyebrow">
            <Bookmark strokeWidth={1.8} aria-hidden />
            Saved scenarios
          </p>
          <h2 id="saved-title" className="h-section mt-5 text-balance">
            Plans you want <b>to come back to.</b>
          </h2>
        </div>
        <p className="lead max-w-[34rem]">
          A saved scenario keeps the budget, the goal and the figures as they were estimated that day. They are stored in
          this browser only.
        </p>
      </Reveal>

      {!mounted ? (
        <div aria-hidden className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <div className="skeleton h-[212px] rounded-card" />
          <div className="skeleton hidden h-[212px] rounded-card md:block" />
        </div>
      ) : scenarios.length === 0 ? (
        <p className="mt-12 rounded-card border border-dashed border-[#d6d0c5] px-6 py-10 text-center text-mute">
          Nothing saved yet. Choose “Save this scenario” on a plan, or ask the assistant to save it.
        </p>
      ) : (
        <ul className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {scenarios.map((s) => {
              const active = s.id === activeId;
              const count = s.upgradeKeys?.length ?? 0;
              return (
                <motion.li
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.55, ease: EASE_OUT }}
                  className="card flex flex-col p-6"
                >
                  <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <h3 className="h-card text-ink">{s.name}</h3>
                    {active ? <span className="tag tag-ink">On screen</span> : null}
                  </div>
                  <p className="note mt-1.5">
                    {savedOn(s.createdAt)} · {count} {count === 1 ? "upgrade" : "upgrades"}
                  </p>

                  <dl className="mt-5 grid grid-cols-1 gap-y-4 border-y border-line py-5">
                    <div className="flex flex-col-reverse gap-0.5">
                      <dt className="note">Est. all-in cost</dt>
                      <dd className="figure text-[1.05rem] text-ink">
                        {s.totals?.cost ? cadRange(s.totals.cost, 10) : "–"}
                      </dd>
                    </div>
                    <div className="flex flex-col-reverse gap-0.5">
                      <dt className="note">Est. cash flow gained / yr</dt>
                      <dd className="figure text-[1.05rem] text-ink">
                        {s.totals?.annualUplift ? cadRange(s.totals.annualUplift, 10) : "–"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button type="button" className="btn btn-sand btn-sm" onClick={() => onLoad(s)}>
                      <Undo2 strokeWidth={1.8} aria-hidden />
                      Load
                      <span className="sr-only"> scenario {s.name}</span>
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => onRemove(s.id)}>
                      <Trash2 strokeWidth={1.8} aria-hidden />
                      Delete
                      <span className="sr-only"> scenario {s.name}</span>
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      <p className="note mt-6">Sample data. Saved figures are estimates for planning, not an appraisal.</p>
    </div>
  );
}
