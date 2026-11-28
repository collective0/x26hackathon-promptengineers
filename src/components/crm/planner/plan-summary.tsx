"use client";

import { Bookmark, Check, Sparkles } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import type { BudgetPlan, PlanItem, SavedScenario, SourceRef } from "@/contracts/property";
import { SourceNote } from "@/components/ui/source-note";
import { cad, cadRange, pctRange, yearsRange } from "@/lib/format";
import { BUDGET_MAX, goalLabel, goalPhrase } from "./query";
import { lowerFirst, roundTo } from "./text";

type Props = {
  plan: BudgetPlan;
  source: SourceRef;
  contingencyPct: number;
  vacancyPct: number;
  /** The saved scenario that matches the plan on screen, if there is one. */
  savedAs?: SavedScenario;
  onSave: () => void;
  onBudget: (budget: number) => void;
};

/** "a", "a and b", "a, b and c"; with `loose`, items that contain commas are split by semicolons. */
function Series({ items, loose }: { items: ReactNode[]; loose?: boolean }) {
  const last = items.length - 1;
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i === 0 ? null : i < last ? (loose ? "; " : ", ") : loose && items.length > 2 ? "; and " : " and "}
          {item}
        </Fragment>
      ))}
    </>
  );
}

const strong = "font-medium text-white";

export function PlanSummary({ plan, source, contingencyPct, vacancyPct, savedAs, onSave, onBudget }: Props) {
  const { budget, goal, selected, items, totals } = plan;
  const hasPlan = selected.length > 0;

  // Distinct properties in the plan, in the order the plan lists them.
  const places = selected.reduce<PlanItem["property"][]>(
    (list, item) => (list.some((p) => p.id === item.property.id) ? list : [...list, item.property]),
    [],
  );
  const cheapest = items.reduce<PlanItem | undefined>(
    (low, item) => (!low || item.cost.high < low.cost.high ? item : low),
    undefined,
  );
  const reach = cheapest ? Math.min(Math.ceil(cheapest.cost.high / 100) * 100, BUDGET_MAX) : undefined;

  return (
    <section
      id="plan"
      aria-labelledby="plan-title"
      className="on-dark relative isolate overflow-hidden rounded-panel bg-night p-[clamp(24px,3.4vw,48px)] text-white shadow-float"
    >
      <div aria-hidden className="pointer-events-none absolute -right-28 -top-28 -z-10 h-80 w-80 rounded-full bg-bronze/30 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 -z-10 h-80 w-80 rounded-full bg-bronze-3/10 blur-3xl" />

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="eyebrow text-bronze-3">
          <Sparkles strokeWidth={1.8} aria-hidden />
          Recommended plan · {goalLabel(goal)}
        </p>
        <span className="tag tag-outline h-7 border-white/30 px-3 text-[0.68rem] tracking-[0.12em] text-white/80">
          Estimate · Sample data
        </span>
      </div>

      <h2
        id="plan-title"
        className="mt-7 max-w-[22ch] text-balance font-display text-[clamp(1.7rem,2.9vw,2.7rem)] font-light leading-[1.14] tracking-[-0.02em]"
      >
        {hasPlan ? (
          <>
            Improve <Series items={places.map((p) => <b key={p.id} className="font-medium">{p.nickname}</b>)} />.
          </>
        ) : cheapest ? (
          <>
            Nothing fits <b className="font-medium">{cad(budget)}</b> yet.
          </>
        ) : (
          <>No upgrades are costed for your portfolio yet.</>
        )}
      </h2>

      <p className="mt-5 max-w-[44rem] text-[1.02rem] leading-relaxed text-white/75">
        {hasPlan ? (
          <>
            With <span className={strong}>{cad(budget)}</span>, {goalPhrase(goal)} comes from{" "}
            <Series
              loose
              items={selected.map((item) => (
                <Fragment key={`${item.propertyId}:${item.upgradeId}`}>
                  <span className={strong}>{lowerFirst(item.upgrade.title)}</span> at {item.property.nickname}
                </Fragment>
              ))}
            />
            .
          </>
        ) : cheapest ? (
          <>
            No option fits this budget at the high end of its cost range. The least expensive is{" "}
            <span className={strong}>{lowerFirst(cheapest.upgrade.title)}</span> at {cheapest.property.nickname}, estimated
            at {cadRange(cheapest.cost, 10)} all-in, so it needs about{" "}
            <span className={strong}>{cad(roundTo(cheapest.cost.high - budget, 10))}</span> more to fit in the cautious
            case.
          </>
        ) : (
          <>Add upgrade options to a property you own and the planner will cost them here.</>
        )}
      </p>

      {hasPlan ? (
        <dl className="mt-9 grid grid-cols-1 gap-x-8 gap-y-7 border-t border-white/15 pt-8 sm:grid-cols-2">
          <Figure label="Est. all-in cost" value={cadRange(totals.cost, 10)} />
          <Figure label="Est. cash flow gained" value={cadRange(totals.annualUplift, 10)} unit="a year" />
          <Figure label="Est. payback" value={yearsRange(totals.paybackYears)} />
          <Figure label="Est. return on cost" value={pctRange(totals.roiPct)} unit="a year" />
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-white/15 pt-6 sm:col-span-2">
            <dt className="text-[0.875rem] text-white/65">Unspent at the high end of the cost range</dt>
            <dd className="figure text-[1.2rem] text-white">{cad(roundTo(totals.unspent, 10))}</dd>
          </div>
        </dl>
      ) : null}

      <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
        {hasPlan ? (
          <button
            type="button"
            className="btn btn-metal"
            aria-disabled={savedAs ? true : undefined}
            onClick={() => {
              if (!savedAs) onSave();
            }}
          >
            {savedAs ? <Check strokeWidth={2} aria-hidden /> : <Bookmark strokeWidth={1.8} aria-hidden />}
            {savedAs ? "Scenario saved" : "Save this scenario"}
          </button>
        ) : reach ? (
          <button type="button" className="btn btn-metal" onClick={() => onBudget(reach)}>
            Try {cad(reach)}
          </button>
        ) : null}
        <p role="status" className="min-w-0 flex-1 basis-56 text-[0.875rem] leading-snug text-white/75">
          {hasPlan && savedAs ? `Saved as “${savedAs.name}”. It is listed under Saved scenarios below.` : ""}
        </p>
      </div>

      <p className="mt-9 border-t border-white/15 pt-6 text-[0.875rem] leading-relaxed text-white/65">
        Each option is costed with materials, labour, permits, a {contingencyPct}% contingency and the rent lost during
        the work; the plan is the combination with the strongest estimated result that still fits your budget at the
        high end of the cost range. Rent gained allows for {vacancyPct}% vacancy, and assumes the unit is re-let at market
        rent after the work, between tenancies.
      </p>
      <SourceNote source={source} disclaimer className="mt-4" />
    </section>
  );
}

function Figure({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse gap-1.5">
      <dt className="text-[0.8125rem] leading-snug text-white/60">{label}</dt>
      <dd className="figure flex flex-wrap items-baseline gap-x-2 text-[clamp(1.3rem,1.9vw,1.7rem)] leading-tight text-white">
        <span className="whitespace-nowrap">{value}</span>
        {unit ? <span className="font-sans text-[0.8125rem] font-normal tracking-normal text-white/55">{unit}</span> : null}
      </dd>
    </div>
  );
}
