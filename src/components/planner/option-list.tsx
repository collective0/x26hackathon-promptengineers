"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronDown, ListOrdered } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { BudgetPlan, Confidence, PlanItem, Range } from "@/contracts/property";
import { EASE_OUT, Reveal } from "@/components/ui/reveal";
import { ConfidenceDots } from "@/components/ui/source-note";
import { planKey } from "@/lib/finance";
import { cad, cadRange, pctRange, yearsRange } from "@/lib/format";
import { crmHref } from "@/lib/links";
import { goalLabel } from "./query";
import { roundTo, upperFirst, weeks } from "./text";

type Props = {
  plan: BudgetPlan;
  contingencyPct: number;
};

const CONFIDENCE_WORD: Record<Confidence, string> = { low: "Low", medium: "Medium", high: "High" };

const ORDERED_BY: Record<BudgetPlan["goal"], string> = {
  roi: "return on cost",
  payback: "years to earn the cost back",
  uplift: "cash flow gained a year",
};

const costLine = (r: Range, none: string) => (r.low === 0 && r.high === 0 ? none : cadRange(r, 10));

export function OptionList({ plan, contingencyPct }: Props) {
  const [open, setOpen] = useState<string[]>([]);
  const toggle = (key: string) => setOpen((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]));

  const properties = new Set(plan.items.map((i) => i.propertyId)).size;
  const fitting = plan.items.filter((i) => !i.overBudget).length;

  return (
    <div>
      <Reveal className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <p className="eyebrow">
            <ListOrdered strokeWidth={1.8} aria-hidden />
            Every option
          </p>
          <h2 id="options-title" className="h-section mt-5 text-balance">
            Each upgrade, <b>costed and ranked.</b>
          </h2>
        </div>
        <p className="lead max-w-[34rem]">
          {plan.items.length} upgrades across the {properties} {properties === 1 ? "property" : "properties"} you own.{" "}
          {fitting === 0
            ? `None fits ${cad(plan.budget)} on its own.`
            : `Of these, ${fitting} would fit ${cad(plan.budget)} on ${fitting === 1 ? "its" : "their"} own.`}{" "}
          The plan comes first, then what else fits, then what is over budget, each ordered by {ORDERED_BY[plan.goal]}.
        </p>
      </Reveal>

      <ol className="mt-12 border-t border-line" aria-label={`Upgrade options, ranked for ${goalLabel(plan.goal).toLowerCase()}`}>
        {plan.items.map((item, index) => {
          const key = planKey(item.propertyId, item.upgradeId);
          return (
            <motion.li
              key={key}
              layout="position"
              transition={{ layout: { duration: 0.75, ease: EASE_OUT } }}
              className="border-b border-line bg-paper"
            >
              <OptionRow
                item={item}
                rank={index + 1}
                budget={plan.budget}
                contingencyPct={contingencyPct}
                open={open.includes(key)}
                onToggle={() => toggle(key)}
                panelId={`breakdown-${item.propertyId}-${item.upgradeId}`}
              />
            </motion.li>
          );
        })}
      </ol>
      <p className="note mt-5">
        Sample data. Ranges run from the low end to the high end of each estimate. Open a row for its cost breakdown,
        or follow the title to the property.
      </p>
    </div>
  );
}

type RowProps = {
  item: PlanItem;
  rank: number;
  budget: number;
  contingencyPct: number;
  open: boolean;
  onToggle: () => void;
  panelId: string;
};

function OptionRow({ item, rank, budget, contingencyPct, open, onToggle, panelId }: RowProps) {
  const { upgrade, property, breakdown } = item;
  const href = crmHref("/planner");
  const over = roundTo(item.cost.high - budget, 10);

  return (
    <article className="py-7">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span aria-hidden className="figure w-7 text-[0.95rem] text-soft">
          {String(rank).padStart(2, "0")}
        </span>
        {item.selected ? (
          <span className="tag tag-ink">In the plan</span>
        ) : item.overBudget ? (
          <span className="tag tag-warn">Over budget at the high end</span>
        ) : (
          <span className="tag border border-line text-mute">Fits, not chosen</span>
        )}
        {item.overBudget ? <span className="note">About {cad(over)} over in the cautious case</span> : null}
      </div>

      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden
            className="relative block h-[72px] w-24 flex-none overflow-hidden rounded-[14px] bg-mist sm:h-[84px] sm:w-28"
          >
            <Image
              src={property.photo}
              alt=""
              fill
              sizes="112px"
              className="object-cover transition-transform duration-[1200ms] ease-out-soft hover:scale-[1.05]"
            />
          </Link>
          <div className="min-w-0">
            <h3 className="h-card text-ink">
              <Link
                href={href}
                className="group/title inline rounded-md transition-colors duration-500 hover:text-bronze"
              >
                {upgrade.title}
                <ArrowUpRight
                  className="ml-1.5 inline h-4 w-4 -translate-y-px text-bronze transition-transform duration-500 ease-out-soft group-hover/title:translate-x-0.5 group-hover/title:-translate-y-1"
                  strokeWidth={1.8}
                  aria-hidden
                />
              </Link>
            </h3>
            <p className="note mt-1.5">
              {upperFirst(property.nickname)} · {property.neighbourhood}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3">
          <Metric label="Est. all-in cost">{cadRange(item.cost, 10)}</Metric>
          <Metric label="Rent uplift / mo">{cadRange(upgrade.rentUplift, 5)}</Metric>
          <Metric label="Cash flow gained / yr">{cadRange(item.annualUplift, 10)}</Metric>
          <Metric label="Payback">{yearsRange(item.paybackYears)}</Metric>
          <Metric label="Return on cost / yr">{pctRange(item.roiPct)}</Metric>
          <Metric label="Confidence">
            <span className="inline-flex items-center gap-2.5">
              <ConfidenceDots level={upgrade.confidence} />
              <span aria-hidden className="font-sans text-[0.9rem] font-normal tracking-normal text-mute">
                {CONFIDENCE_WORD[upgrade.confidence]}
              </span>
            </span>
          </Metric>
        </dl>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="label mt-6 inline-flex items-center gap-2.5 rounded-md py-1 text-[0.72rem] text-mute transition-colors duration-500 hover:text-ink"
      >
        Cost breakdown
        <span className="sr-only">
          {" "}
          for {upgrade.title} at {property.nickname}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-500 ease-out-soft ${open ? "rotate-180" : ""}`}
          strokeWidth={2}
          aria-hidden
        />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panelId}
            key="breakdown"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="grid gap-x-10 gap-y-6 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <div>
                <p className="text-[0.95rem] leading-relaxed text-mute">{upgrade.summary}</p>
                <p className="note mt-3">
                  About {weeks(upgrade.weeksOfWork)} of work.{" "}
                  {upgrade.vacantDuringWork
                    ? "The unit is empty while it happens, so the rent lost is counted as a cost."
                    : "The unit stays rented while it happens, so no rent is lost."}
                </p>
              </div>
              <table className="w-full text-left text-[0.92rem]">
                <caption className="sr-only">
                  Estimated cost breakdown for {upgrade.title} at {property.nickname}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="note pb-2.5 font-normal">
                      Cost line
                    </th>
                    <th scope="col" className="note pb-2.5 text-right font-normal">
                      Estimated range
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <BreakdownRow label="Materials">{cadRange(breakdown.materials, 10)}</BreakdownRow>
                  <BreakdownRow label="Labour">{cadRange(breakdown.labour, 10)}</BreakdownRow>
                  <BreakdownRow label="Permits">{costLine(breakdown.permits, "None expected")}</BreakdownRow>
                  <BreakdownRow label={`Contingency, ${contingencyPct}%`}>
                    {costLine(breakdown.contingency, "None")}
                  </BreakdownRow>
                  <BreakdownRow label="Lost rent during work">
                    {costLine(breakdown.lostRent, "None, the unit stays rented")}
                  </BreakdownRow>
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink/25">
                    <th scope="row" className="py-3 font-medium text-ink">
                      Est. all-in cost
                    </th>
                    <td className="figure py-3 text-right text-ink">{cadRange(item.cost, 10)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </article>
  );
}

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col-reverse gap-1">
      <dt className="note">{label}</dt>
      <dd className="figure whitespace-nowrap text-[0.98rem] text-ink">{children}</dd>
    </div>
  );
}

function BreakdownRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr className="border-t border-line">
      <th scope="row" className="py-2.5 pr-4 font-normal text-mute">
        {label}
      </th>
      <td className="figure py-2.5 text-right text-ink">{children}</td>
    </tr>
  );
}
