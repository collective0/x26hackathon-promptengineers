"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, RotateCcw, SlidersHorizontal, Wallet } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import type { PlanGoal } from "@/contracts/property";
import { EASE_OUT } from "@/components/ui/reveal";
import { cad, num } from "@/lib/format";
import { BUDGET_MAX, BUDGET_MIN, GOALS, QUICK_BUDGETS, clampBudget } from "./query";
import { CHIP } from "./text";

export type AssumptionKey = "contingency" | "vacancy";
export type AssumptionDrafts = Record<AssumptionKey, string>;

export const ASSUMPTION_LIMITS: Record<AssumptionKey, number> = { contingency: 50, vacancy: 25 };

type Props = {
  budget: number;
  goal: PlanGoal;
  drafts: AssumptionDrafts;
  /** The values in use right now, after clamping the drafts. */
  contingencyPct: number;
  vacancyPct: number;
  customised: boolean;
  onBudget: (budget: number) => void;
  onGoal: (goal: PlanGoal) => void;
  onAssumption: (key: AssumptionKey, value: string) => void;
  onAssumptionBlur: (key: AssumptionKey) => void;
  onReset: () => void;
};

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** Position in `formatted` that sits just after its first `count` digits. */
function caretAfterDigits(formatted: string, count: number) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i])) seen += 1;
    if (seen === count) return i + 1;
  }
  return formatted.length;
}

export function BudgetControls({
  budget,
  goal,
  drafts,
  contingencyPct,
  vacancyPct,
  customised,
  onBudget,
  onGoal,
  onAssumption,
  onAssumptionBlur,
  onReset,
}: Props) {
  const uid = useId();
  const budgetId = `${uid}-budget`;
  const hintId = `${uid}-budget-hint`;
  const goalId = `${uid}-goal`;
  const panelId = `${uid}-assumptions`;

  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  /**
   * What the visitor is typing, kept only while it still describes the budget
   * on screen. If the budget changes from elsewhere (a chip, a saved scenario,
   * the assistant opening a link) the draft is ignored and the field follows.
   */
  const [draft, setDraft] = useState<{ text: string; budget: number } | null>(null);
  const [open, setOpen] = useState(false);

  const text = draft && draft.budget === budget ? draft.text : num(budget);
  const typed = Number(digitsOf(text));
  const tooLow = text !== "" && typed < BUDGET_MIN;
  const tooHigh = typed > BUDGET_MAX;
  // The field hugs its content: tabular digits are one `ch` wide, separators a little under half.
  const digitCount = digitsOf(text).length;
  const fieldWidth = `${Math.max(digitCount + (text.length - digitCount) * 0.45, 3) + 0.45}ch`;

  // Re-formatting moves the caret to the end; put it back where the visitor was typing.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (el && caret.current !== null && document.activeElement === el) {
      el.setSelectionRange(caret.current, caret.current);
    }
    caret.current = null;
  });

  const onType = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const at = e.target.selectionStart ?? raw.length;
    const leading = digitsOf(raw).match(/^0+(?=\d)/)?.[0].length ?? 0;
    const digits = digitsOf(raw).slice(leading, leading + 7);
    const formatted = digits ? num(Number(digits)) : "";
    caret.current = caretAfterDigits(formatted, Math.max(digitsOf(raw.slice(0, at)).length - leading, 0));

    const value = Number(digits);
    // Recalculate as soon as the amount is one the planner accepts; smaller
    // amounts wait until the visitor leaves the field.
    const next = value >= BUDGET_MIN ? clampBudget(value) : budget;
    setDraft({ text: formatted, budget: next });
    if (next !== budget) onBudget(next);
  };

  const settle = () => {
    if (!draft) return;
    const value = Number(digitsOf(draft.text));
    setDraft(null);
    if (value > 0) onBudget(clampBudget(value));
  };

  const pick = (value: number) => {
    setDraft(null);
    onBudget(value);
  };

  const activeGoal = GOALS.find((g) => g.id === goal) ?? GOALS[0];

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        settle();
      }}
    >
      <p className="eyebrow">
        <Wallet strokeWidth={1.8} aria-hidden />
        Your budget
      </p>

      <div className="mt-7 font-display text-[clamp(1.9rem,3.3vw,2.9rem)] font-light leading-[1.28] tracking-[-0.02em] text-ink">
        I have{" "}
        <label htmlFor={budgetId} className="sr-only">
          Budget in Canadian dollars
        </label>
        <span className="mx-0.5 inline-flex items-baseline gap-1 rounded-[16px] border border-line bg-mist px-4 py-0.5 align-baseline transition-[border-color,box-shadow] duration-500 ease-soft focus-within:border-bronze-2 focus-within:[box-shadow:var(--ring)]">
          <span aria-hidden className="text-soft">
            $
          </span>
          <input
            ref={inputRef}
            id={budgetId}
            name="budget"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            value={text}
            onChange={onType}
            onBlur={settle}
            aria-describedby={hintId}
            aria-invalid={tooLow || tooHigh || undefined}
            style={{ width: fieldWidth }}
            className="figure min-w-0 max-w-full bg-transparent font-medium text-ink outline-none focus-visible:shadow-none!"
          />
        </span>{" "}
        to improve my portfolio.
      </div>

      <p id={hintId} className={`note mt-4 ${tooLow || tooHigh ? "text-warn" : ""}`}>
        {tooLow
          ? `The planner starts at ${cad(BUDGET_MIN)}. Keep typing, or leave the field to use ${cad(BUDGET_MIN)}.`
          : tooHigh
            ? `The planner stops at ${cad(BUDGET_MAX)}, so that is the amount in use.`
            : `Any amount from ${cad(BUDGET_MIN)} to ${cad(BUDGET_MAX)}. The plan updates as you type.`}
      </p>

      <div role="group" aria-label="Quick budgets" className="mt-6 flex flex-wrap gap-2">
        {QUICK_BUDGETS.map((value) => (
          <button key={value} type="button" className={CHIP} aria-pressed={budget === value} onClick={() => pick(value)}>
            {cad(value)}
          </button>
        ))}
      </div>

      <hr className="hairline my-9" />

      <p id={goalId} className="label text-[0.75rem] text-mute">
        What matters most
      </p>
      <div role="group" aria-labelledby={goalId} className="mt-4 flex flex-wrap gap-2">
        {GOALS.map((g) => (
          <button key={g.id} type="button" className={CHIP} aria-pressed={goal === g.id} onClick={() => onGoal(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
      <p className="note mt-4 max-w-[34rem]">{activeGoal.hint}</p>

      <hr className="hairline mt-9" />

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 rounded-lg py-5 text-left"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <span className="label flex items-center gap-2.5 text-[0.75rem] text-ink">
            <SlidersHorizontal className="h-4 w-4 text-bronze" strokeWidth={1.8} aria-hidden />
            Assumptions
          </span>
          <span className="note">
            Contingency {contingencyPct}% · Vacancy {vacancyPct}%
          </span>
          {customised ? <span className="tag tag-sand h-6 px-2.5 text-[0.65rem]">Changed</span> : null}
        </span>
        <ChevronDown
          className={`h-4 w-4 flex-none text-mute transition-transform duration-500 ease-out-soft ${open ? "rotate-180" : ""}`}
          strokeWidth={1.8}
          aria-hidden
        />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panelId}
            key="assumptions"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            {/* The padding keeps focus rings inside the clipped panel. */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-5 px-1 pb-7 pt-1">
              <PercentField
                id={`${uid}-contingency`}
                label="Contingency"
                help="Added on top of materials, labour and permits."
                max={ASSUMPTION_LIMITS.contingency}
                value={drafts.contingency}
                onChange={(v) => onAssumption("contingency", v)}
                onBlur={() => onAssumptionBlur("contingency")}
              />
              <PercentField
                id={`${uid}-vacancy`}
                label="Vacancy"
                help="Share of the year the added rent is not collected."
                max={ASSUMPTION_LIMITS.vacancy}
                value={drafts.vacancy}
                onChange={(v) => onAssumption("vacancy", v)}
                onBlur={() => onAssumptionBlur("vacancy")}
              />
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-3">
                <p className="note">These two inputs change every figure on this page.</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={onReset} disabled={!customised}>
                  <RotateCcw strokeWidth={1.8} aria-hidden />
                  Reset
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <hr className="hairline" />
    </form>
  );
}

type PercentFieldProps = {
  id: string;
  label: string;
  help: string;
  max: number;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
};

function PercentField({ id, label, help, max, value, onChange, onBlur }: PercentFieldProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label block text-[0.72rem] text-mute">
        {label}
      </label>
      <div className="relative mt-2.5">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-describedby={`${id}-help`}
          className="field figure pr-10 focus-visible:rounded-field!"
        />
        <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-soft">
          %
        </span>
      </div>
      <p id={`${id}-help`} className="note mt-2">
        {help} 0 to {max}%.
      </p>
    </div>
  );
}
