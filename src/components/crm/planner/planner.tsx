"use client";

import { useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import { startTransition, useEffect, useMemo, useOptimistic, useRef, useState } from "react";
import type { Assumptions, BudgetPlan, PlanGoal, Property, SavedScenario, SourceRef } from "@/contracts/property";
import { DEFAULT_ASSUMPTIONS, planBudget, planKey } from "@/lib/finance";
import { cad } from "@/lib/format";
import { useScenarios } from "@/lib/store";
import { useMounted } from "@/lib/use-mounted";
import { ASSUMPTION_LIMITS, BudgetControls, type AssumptionDrafts, type AssumptionKey } from "./budget-controls";
import { OptionList } from "./option-list";
import { PlanSummary } from "./plan-summary";
import { DEFAULT_GOAL, clampBudget, goalLabel, isGoal, plannerHref } from "./query";
import { SavedScenarios } from "./saved-scenarios";

type Props = {
  properties: Property[];
  /** Budget, goal and save request as the address describes them. */
  budget: number;
  goal: PlanGoal;
  saveRequested: boolean;
  source: SourceRef;
};

const DEFAULT_PCT: Record<AssumptionKey, number> = {
  contingency: DEFAULT_ASSUMPTIONS.contingencyPct,
  vacancy: DEFAULT_ASSUMPTIONS.vacancyPct,
};

const DEFAULT_DRAFTS: AssumptionDrafts = {
  contingency: String(DEFAULT_PCT.contingency),
  vacancy: String(DEFAULT_PCT.vacancy),
};

/** The percentage a draft stands for: the default while it is empty, otherwise clamped to its limits. */
function pctOf(key: AssumptionKey, raw: string) {
  const n = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(n)) return DEFAULT_PCT[key];
  return Math.min(ASSUMPTION_LIMITS[key], Math.max(0, n));
}

/** Two plans are the same scenario when the inputs, the chosen upgrades and the totals all agree. */
const signature = (budget: number, goal: string, keys: string[], totals: BudgetPlan["totals"] | undefined) =>
  totals?.cost && totals.annualUplift
    ? [
        budget,
        goal,
        [...keys].sort().join("+"),
        totals.cost.low,
        totals.cost.high,
        totals.annualUplift.low,
        totals.annualUplift.high,
      ].join("|")
    : "";

const keysOf = (plan: BudgetPlan) => plan.selected.map((i) => planKey(i.propertyId, i.upgradeId));
const planSignature = (plan: BudgetPlan) => signature(plan.budget, plan.goal, keysOf(plan), plan.totals);
const scenarioSignature = (s: SavedScenario) => signature(s.budget, s.goal, s.upgradeKeys ?? [], s.totals);

/** `crypto.randomUUID` only exists on secure origins; a demo opened over a LAN address still needs an id. */
const newId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const toScenario = (plan: BudgetPlan): SavedScenario => ({
  id: newId(),
  name: `${cad(plan.budget)} · ${goalLabel(plan.goal)}`,
  createdAt: new Date().toISOString(),
  budget: plan.budget,
  goal: plan.goal,
  upgradeKeys: keysOf(plan),
  totals: plan.totals,
});

/**
 * The budget planner. The address is the source of truth for budget and goal
 * (so a link, the back button or the assistant can drive it); a change shows
 * at once through optimistic state while the address catches up.
 */
export function Planner({ properties, budget: linkedBudget, goal: linkedGoal, saveRequested, source }: Props) {
  const router = useRouter();
  const lenis = useLenis();
  const mounted = useMounted();
  const { scenarios, save, remove } = useScenarios();

  const [budget, showBudget] = useOptimistic(linkedBudget);
  const [goal, showGoal] = useOptimistic(linkedGoal);
  const [drafts, setDrafts] = useState<AssumptionDrafts>(DEFAULT_DRAFTS);

  const contingencyPct = pctOf("contingency", drafts.contingency);
  const vacancyPct = pctOf("vacancy", drafts.vacancy);
  const customised = contingencyPct !== DEFAULT_PCT.contingency || vacancyPct !== DEFAULT_PCT.vacancy;
  const assumptions = useMemo<Assumptions>(
    () => ({ ...DEFAULT_ASSUMPTIONS, contingencyPct, vacancyPct }),
    [contingencyPct, vacancyPct],
  );

  const plan = useMemo(() => planBudget(properties, budget, goal, assumptions), [properties, budget, goal, assumptions]);
  const currentSignature = planSignature(plan);
  const savedAs = plan.selected.length ? scenarios.find((s) => scenarioSignature(s) === currentSignature) : undefined;

  const go = (next: { budget?: number; goal?: PlanGoal }) => {
    const nextBudget = clampBudget(next.budget ?? budget);
    const nextGoal = next.goal ?? goal;
    if (nextBudget === budget && nextGoal === goal) return;
    startTransition(() => {
      showBudget(nextBudget);
      showGoal(nextGoal);
      router.replace(plannerHref(nextBudget, nextGoal), { scroll: false });
    });
  };

  // A link with ?save=1 (the assistant's "save this scenario") stores the plan
  // it describes once, then drops the flag so a reload does not save again.
  const handledSave = useRef(false);
  useEffect(() => {
    if (!saveRequested) {
      handledSave.current = false;
      return;
    }
    // Wait until the browser's saved list is known, so a repeat request is not stored twice.
    if (!mounted || handledSave.current) return;
    handledSave.current = true;
    const linked = planBudget(properties, linkedBudget, linkedGoal, assumptions);
    const wanted = planSignature(linked);
    if (linked.selected.length > 0 && !scenarios.some((s) => scenarioSignature(s) === wanted)) {
      save(toScenario(linked));
    }
    router.replace(plannerHref(linkedBudget, linkedGoal), { scroll: false });
  }, [saveRequested, mounted, properties, linkedBudget, linkedGoal, assumptions, scenarios, save, router]);

  const saveCurrent = () => {
    if (plan.selected.length > 0 && !savedAs) save(toScenario(plan));
  };

  const load = (scenario: SavedScenario) => {
    go({ budget: clampBudget(scenario.budget), goal: isGoal(scenario.goal) ? scenario.goal : DEFAULT_GOAL });
    // Bring the plan back into view; both paths honour the page's scroll padding for the fixed header.
    const panel = document.getElementById("plan");
    if (!panel) return;
    if (lenis) lenis.scrollTo(panel);
    else panel.scrollIntoView({ block: "start" });
  };

  return (
    <div>
      <section aria-label="Budget and plan" className="pb-[clamp(64px,8vw,112px)] pt-[clamp(56px,7vw,104px)]">
        <div className="wrap grid gap-x-[clamp(32px,5vw,88px)] gap-y-14 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <BudgetControls
                budget={budget}
                goal={goal}
                drafts={drafts}
                contingencyPct={contingencyPct}
                vacancyPct={vacancyPct}
                customised={customised}
                onBudget={(value) => go({ budget: value })}
                onGoal={(value) => go({ goal: value })}
                onAssumption={(key, value) => setDrafts((d) => ({ ...d, [key]: value }))}
                onAssumptionBlur={(key) => setDrafts((d) => ({ ...d, [key]: String(pctOf(key, d[key])) }))}
                onReset={() => setDrafts(DEFAULT_DRAFTS)}
              />
            </div>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <PlanSummary
              plan={plan}
              source={source}
              contingencyPct={contingencyPct}
              vacancyPct={vacancyPct}
              savedAs={savedAs}
              onSave={saveCurrent}
              onBudget={(value) => go({ budget: value })}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="options-title" className="pb-[clamp(72px,9vw,128px)]">
        <div className="wrap">
          <OptionList plan={plan} contingencyPct={contingencyPct} />
        </div>
      </section>

      <section aria-labelledby="saved-title" className="section bg-mist">
        <div className="wrap">
          <SavedScenarios scenarios={scenarios} activeId={savedAs?.id} onLoad={load} onRemove={remove} />
        </div>
      </section>
    </div>
  );
}
