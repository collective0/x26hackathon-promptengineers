"use client";

import { RotateCcw } from "lucide-react";
import { useId, type CSSProperties } from "react";
import type { Assumptions, CashFlowLine, Property } from "@/contracts/property";
import { breakEvenDownPaymentPct, cashFlow, cashFlowRange } from "@/lib/finance";
import { cad, cadRange, cadSigned, cadSignedRange } from "@/lib/format";
import { useAssumptions } from "./assumptions";
import { TONE_TEXT, flowTone, pctSpan } from "./figures";

type Field = {
  key: keyof Assumptions;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: "%" | "yrs";
  /** Only applies when a new mortgage is being modelled. */
  financing?: boolean;
};

const FIELDS: Field[] = [
  { key: "downPaymentPct", label: "Down payment", min: 5, max: 100, step: 1, unit: "%", financing: true },
  { key: "ratePct", label: "Interest rate", min: 1, max: 10, step: 0.01, unit: "%", financing: true },
  { key: "amortYears", label: "Amortization", min: 5, max: 30, step: 1, unit: "yrs", financing: true },
  { key: "vacancyPct", label: "Vacancy", min: 0, max: 15, step: 0.5, unit: "%" },
  { key: "maintenancePct", label: "Maintenance reserve", min: 0, max: 20, step: 0.5, unit: "%" },
  { key: "managementPct", label: "Management fee", min: 0, max: 15, step: 0.5, unit: "%" },
];

const display = (f: Field, v: number) =>
  f.unit === "yrs" ? `${v} yrs` : `${f.key === "ratePct" ? v.toFixed(2) : v}%`;

const RANGE =
  "mt-2 block h-6 w-full cursor-pointer appearance-none bg-transparent " +
  "[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full " +
  "[&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--color-bronze)_var(--fill),#d9d4cb_var(--fill))] " +
  "[&::-webkit-slider-thumb]:-mt-2 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 " +
  "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full " +
  "[&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-bronze [&::-webkit-slider-thumb]:bg-white " +
  "[&::-webkit-slider-thumb]:shadow-[0_2px_6px_rgba(31,30,28,0.18)] " +
  "[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[#d9d4cb] " +
  "[&::-moz-range-progress]:h-1 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-bronze " +
  "[&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full " +
  "[&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-bronze [&::-moz-range-thumb]:bg-white";

function Slider({ field, value, onChange }: { field: Field; value: number; onChange: (v: number) => void }) {
  const id = useId();
  const text = display(field, value);
  const fill = ((value - field.min) / (field.max - field.min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.92rem] text-ink-2">
          {field.label}
        </label>
        <output htmlFor={id} className="figure text-[1rem] text-ink">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={field.min}
        max={field.max}
        step={field.step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
        className={RANGE}
        style={{ "--fill": `${Math.min(Math.max(fill, 0), 100)}%` } as CSSProperties}
      />
    </div>
  );
}

function Row({ line, max }: { line: CashFlowLine; max: number }) {
  const income = line.amount >= 0;
  return (
    <li className="py-3">
      <div className="flex items-baseline justify-between gap-4">
        <p className="min-w-0 text-[0.95rem] text-ink">
          {line.label}
          {line.note ? <span className="note ml-2.5 inline-block">{line.note}</span> : null}
        </p>
        <p className="figure whitespace-nowrap text-[1rem] text-ink">{cadSigned(line.amount)}</p>
      </div>
      <div aria-hidden className="mt-2 h-[3px] rounded-full bg-mist">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out-soft ${income ? "bg-bronze" : "bg-ink"}`}
          style={{ width: `${Math.max((Math.abs(line.amount) / max) * 100, 1)}%` }}
        />
      </div>
    </li>
  );
}

/** Editable assumptions next to the monthly statement they produce. */
export function CashFlowPanel({ property: p }: { property: Property }) {
  const { assumptions, edited, update, reset } = useAssumptions();
  const sublet = p.strategy === "lease-sublet";
  const fixedFinancing = sublet || Boolean(p.financing);
  const fields = FIELDS.filter((f) => !(f.financing && fixedFinancing));

  const flow = cashFlow(p, assumptions);
  const range = cashFlowRange(p, assumptions);
  const atLow = cashFlow(p, assumptions, p.rent.range.low);
  const atHigh = cashFlow(p, assumptions, p.rent.range.high);
  const isFinancing = (l: CashFlowLine) => l.key === "financing" || l.key === "head-lease";
  const max = Math.max(...flow.lines.map((l) => Math.abs(l.amount)), 1);

  const breakEvenApplies = Boolean(p.price) && !fixedFinancing;
  const breakEven = breakEvenApplies ? breakEvenDownPaymentPct(p, assumptions) : undefined;

  const metrics = [
    atLow.capRatePct !== undefined && atHigh.capRatePct !== undefined
      ? { label: "Cap rate", value: pctSpan(atLow.capRatePct, atHigh.capRatePct), note: "NOI over price, a year" }
      : null,
    atLow.cashOnCashPct !== undefined && atHigh.cashOnCashPct !== undefined
      ? {
          label: "Cash-on-cash",
          value: pctSpan(atLow.cashOnCashPct, atHigh.cashOnCashPct),
          note: "Cash flow over cash invested",
        }
      : null,
    {
      label: "Cash invested",
      value: cad(flow.cashInvested),
      note: sublet
        ? "First and last month plus furnishing"
        : p.financing
          ? "Value estimate less the mortgage"
          : `${assumptions.downPaymentPct}% down plus ${assumptions.closingCostPct}% closing`,
    },
  ].filter((m) => m !== null);

  return (
    <div className="@container">
      <div className="card grid overflow-hidden @3xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
        <form
          aria-label="Assumptions"
          onSubmit={(e) => e.preventDefault()}
          className="border-b border-line bg-mist p-6 @3xl:border-b-0 @3xl:border-r"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 className="label text-ink">Assumptions</h3>
            <button type="button" onClick={reset} disabled={!edited} className="btn btn-sm btn-outline">
              <RotateCcw strokeWidth={1.8} aria-hidden />
              Reset
            </button>
          </div>
          <div className="mt-6 grid gap-x-8 gap-y-5 @md:grid-cols-2 @3xl:grid-cols-1">
            {fields.map((f) => (
              <Slider key={f.key} field={f} value={assumptions[f.key]} onChange={(v) => update({ [f.key]: v })} />
            ))}
          </div>
          {sublet && p.headLease ? (
            <p className="note mt-6 border-t border-line pt-4">
              No mortgage to model. You would pay the owner {cad(p.headLease.monthlyRent)} a month on the head lease.
            </p>
          ) : p.financing ? (
            <p className="note mt-6 border-t border-line pt-4">
              Financing uses the existing mortgage: {cad(p.financing.balance)} at {p.financing.ratePct}% with{" "}
              {p.financing.yearsRemaining} years remaining.
            </p>
          ) : null}
        </form>

        <div className="p-6 @md:p-8">
          <h3 className="label text-ink">Monthly statement</h3>
          <p className="note mt-2.5">
            Starts from {cad(flow.rent)} a month,{" "}
            {p.currentRent ? "the rent collected today" : "the midpoint of the rent estimate"}.
          </p>

          <ul className="mt-4">
            {flow.lines
              .filter((l) => !isFinancing(l))
              .map((l) => (
                <Row key={l.key} line={l} max={max} />
              ))}
          </ul>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-4">
            <p className="text-[0.95rem] text-ink">
              Net operating income
              <span className="note ml-2.5 inline-block">before {sublet ? "head-lease rent" : "financing"}</span>
            </p>
            <p className="figure whitespace-nowrap text-[1.1rem] text-ink">{cadSigned(flow.noi)}</p>
          </div>
          <ul>
            {flow.lines.filter(isFinancing).map((l) => (
              <Row key={l.key} line={l} max={max} />
            ))}
          </ul>

          <div aria-live="polite" className="mt-3 rounded-2xl bg-mist p-5 @md:p-6">
            <p className="label text-[0.72rem] text-mute">Estimated cash flow per month</p>
            <p
              className={`figure mt-3 text-[clamp(2.5rem,5vw,3.5rem)] leading-none ${flow.net < 0 ? "text-bad" : "text-good"}`}
            >
              {cadSigned(flow.net)}
            </p>
            <p className="mt-3 text-[0.95rem] text-mute">
              Range:{" "}
              <span className={`figure ${TONE_TEXT[flowTone(range)]}`}>{cadSignedRange(range, 10)}</span> a month
              across the rent estimate of {cadRange(p.rent.range, 50)}.
            </p>
          </div>

          <dl className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-line bg-line @md:grid-cols-3">
            {metrics.map((m) => (
              <div key={m.label} className="bg-white p-4">
                <dt className="note">{m.label}</dt>
                <dd className="figure mt-1 text-[1.1rem] text-ink">{m.value}</dd>
                <dd className="note mt-1">{m.note}</dd>
              </div>
            ))}
          </dl>

          {breakEvenApplies ? (
            <p className="mt-4 text-[0.95rem] text-ink-2">
              {breakEven === undefined
                ? "No down payment brings this to break-even at the midpoint rent with these assumptions."
                : breakEven < 1
                  ? "Covers its costs at the midpoint rent with almost any down payment."
                  : `Breaks even at about ${Math.round(breakEven)}% down, at the midpoint rent.`}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
