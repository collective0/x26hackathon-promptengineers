"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { ViewTransition, type ReactNode } from "react";
import type { Confidence, Property, Range } from "@/contracts/property";
import { ConfidenceDots } from "@/components/ui/source-note";
import { DEFAULT_ASSUMPTIONS, cashFlow, mid, upgradeEconomics } from "@/lib/finance";
import { STATUS_LABEL, STRATEGY_LABEL, TYPE_LABEL, cad, cadRange, cadSignedRange, pct, pctRange } from "@/lib/format";

type Props = {
  properties: Property[];
  onRemove: (property: Property) => void;
};

const CONFIDENCE_TEXT: Record<Confidence, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

const signedPct = (n: number, digits: number) => `${n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}%`;

/** "3.1 – 3.6%", or "−1.2% to 0.4%" with a true minus sign when the range dips below zero. */
const pctSpan = (r: Range, digits = 1) =>
  r.low >= 0 ? pctRange(r, digits) : `${signedPct(r.low, digits)} to ${signedPct(r.high, digits)}`;

const span = (low: number | undefined, high: number | undefined): Range | undefined =>
  low === undefined || high === undefined ? undefined : { low, high };

/** Everything the table shows for one property, at the low and high end of its rent estimate. */
function measure(property: Property) {
  const a = DEFAULT_ASSUMPTIONS;
  const low = cashFlow(property, a, property.rent.range.low);
  const high = cashFlow(property, a, property.rent.range.high);
  const upgrades = property.upgrades.map((upgrade) => ({ upgrade, econ: upgradeEconomics(property, upgrade, a) }));
  const best = upgrades.reduce<(typeof upgrades)[number] | undefined>(
    (top, option) => (!top || mid(option.econ.roiPct) > mid(top.econ.roiPct) ? option : top),
    undefined,
  );
  return {
    property,
    flow: { low: low.net, high: high.net },
    cap: span(low.capRatePct, high.capRatePct),
    cashOnCash: span(low.cashOnCashPct, high.cashOnCashPct),
    cashInvested: low.cashInvested,
    best,
  };
}

type Measures = ReturnType<typeof measure>;

type Cell = {
  main: ReactNode;
  note?: ReactNode;
  /** Text colour for the main line. */
  tone?: string;
  /** Words rather than a figure. */
  text?: boolean;
  /** Midpoint used to find the strongest cell in a numeric row. */
  value?: number;
};

type Row = {
  id: string;
  label: string;
  hint?: string;
  better?: "higher" | "lower";
  cell: (m: Measures) => Cell;
};

const ROWS: Row[] = [
  {
    id: "neighbourhood",
    label: "Neighbourhood",
    cell: ({ property: p }) => ({ main: p.neighbourhood, note: p.locationLabel, text: true }),
  },
  {
    id: "strategy",
    label: "Strategy",
    cell: ({ property: p }) => {
      if (p.strategy === "lease-sublet") {
        const verified = p.headLease?.permission === "verified";
        return {
          main: STRATEGY_LABEL[p.strategy],
          text: true,
          note: (
            <span className={verified ? undefined : "text-warn"}>
              {verified ? "Owner's written consent to sublet is on file" : "Owner's consent to sublet is not verified yet"}
            </span>
          ),
        };
      }
      return { main: STRATEGY_LABEL[p.strategy], text: true, note: STATUS_LABEL[p.status] };
    },
  },
  {
    id: "price",
    label: "Price or head-lease rent",
    cell: ({ property: p }) =>
      p.price
        ? { main: cad(p.price), note: p.status === "owned" ? "Estimated value today" : "Purchase price" }
        : p.headLease
          ? {
              main: `${cad(p.headLease.monthlyRent)} / mo`,
              note: `Head-lease rent, ${p.headLease.termMonths}-month term`,
            }
          : { main: "–" },
  },
  {
    id: "rent",
    label: "Est. rent",
    hint: "Per month",
    better: "higher",
    cell: ({ property: p }) => ({
      main: cadRange(p.rent.range, 50),
      value: mid(p.rent.range),
      note: (
        <span className="inline-flex items-center gap-2">
          <ConfidenceDots level={p.rent.confidence} />
          <span aria-hidden>{CONFIDENCE_TEXT[p.rent.confidence]}</span>
        </span>
      ),
    }),
  },
  {
    id: "flow",
    label: "Est. cash flow",
    hint: "Per month, after financing or head-lease rent",
    better: "higher",
    cell: ({ flow }) => ({
      main: cadSignedRange(flow, 10),
      value: mid(flow),
      tone: flow.high < 0 ? "text-bad" : flow.low < 0 ? "text-warn" : "text-good",
    }),
  },
  {
    id: "cap",
    label: "Est. cap rate",
    hint: "Yearly net operating income over price",
    better: "higher",
    cell: ({ cap }) =>
      cap ? { main: pctSpan(cap), value: mid(cap) } : { main: "Not applicable", text: true, note: "No purchase price" },
  },
  {
    id: "cash-on-cash",
    label: "Est. cash-on-cash",
    hint: "Yearly cash flow over cash invested",
    better: "higher",
    cell: ({ cashOnCash }) => (cashOnCash ? { main: pctSpan(cashOnCash), value: mid(cashOnCash) } : { main: "–" }),
  },
  {
    id: "invested",
    label: "Cash invested",
    better: "lower",
    cell: ({ property: p, cashInvested }) => ({
      main: cad(cashInvested),
      value: cashInvested,
      note:
        p.strategy === "lease-sublet"
          ? "First and last month's rent, plus furnishing"
          : p.financing
            ? "Value less the mortgage balance"
            : `${DEFAULT_ASSUMPTIONS.downPaymentPct}% down, plus closing costs`,
    }),
  },
  {
    id: "vacancy",
    label: "Zone vacancy",
    hint: "Market rate for the area",
    better: "lower",
    cell: ({ property: p }) => ({ main: pct(p.demand.vacancyPct), value: p.demand.vacancyPct }),
  },
  {
    id: "transit",
    label: "Walk to transit",
    better: "lower",
    cell: ({ property: p }) => ({ main: `${p.demand.walkToTransitMin} min`, value: p.demand.walkToTransitMin }),
  },
  {
    id: "missing",
    label: "Missing from the estimate",
    hint: "Expense lines without a figure yet",
    better: "lower",
    cell: ({ property: p }) => {
      const count = p.missingExpenses.length;
      return {
        main: count === 0 ? "Nothing flagged" : `${count} ${count === 1 ? "item" : "items"}`,
        value: count,
        note:
          count > 0 ? (
            <ul className="space-y-1">
              {p.missingExpenses.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : undefined,
      };
    },
  },
  {
    id: "upgrade",
    label: "Best upgrade",
    hint: "By midpoint of its estimated return on cost",
    better: "higher",
    cell: ({ property: p, best }) =>
      best
        ? {
            main: `${pctRange(best.econ.roiPct)} a year`,
            value: mid(best.econ.roiPct),
            note: (
              <Link
                href={`/crm/${p.slug}#upgrades`}
                className="rounded-sm text-mute underline decoration-line underline-offset-4 transition-colors duration-500 hover:text-ink hover:decoration-bronze-2"
              >
                {best.upgrade.title}
              </Link>
            ),
          }
        : { main: "None costed", text: true },
  },
];

/** Indexes of the cells that hold the strongest value, when the row has a clear one. */
function strongest(cells: Cell[], better: Row["better"]) {
  const marked = new Set<number>();
  if (!better) return marked;
  const values = cells.map((c) => c.value).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (values.length < 2) return marked;
  const best = better === "higher" ? Math.max(...values) : Math.min(...values);
  const worst = better === "higher" ? Math.min(...values) : Math.max(...values);
  if (best === worst) return marked;
  cells.forEach((c, i) => {
    if (c.value === best) marked.add(i);
  });
  return marked;
}

/** Hairlines sit under every row except the last, which meets the card's own border. */
const rule = (last: boolean) => (last ? "" : "border-b border-line");
const labelCell = (last = false) =>
  `sticky left-0 z-10 border-r border-line bg-paper px-3 py-4 text-left font-normal sm:px-6 sm:py-5 ${rule(last)}`;
const dataCell = (last = false) => `px-4 py-4 align-top sm:px-6 sm:py-5 ${rule(last)}`;

export function CompareTable({ properties, onRemove }: Props) {
  const measures = properties.map(measure);

  return (
    <div
      role="region"
      aria-label="Comparison table"
      tabIndex={0}
      data-lenis-prevent-horizontal
      className="card overflow-x-auto overscroll-x-contain focus-visible:rounded-card!"
    >
      <table
        className="w-full table-fixed border-separate border-spacing-0 text-left [--col:13.5rem] [--label:7.5rem] sm:[--col:16rem] sm:[--label:11.5rem] lg:[--label:14rem]"
        style={{ minWidth: `calc(var(--label) + ${properties.length} * var(--col))` }}
      >
        <caption className="sr-only">
          Side-by-side comparison of {properties.map((p) => p.nickname).join(", ")}. Every figure is an estimate on
          sample data.
        </caption>
        <colgroup>
          <col style={{ width: "var(--label)" }} />
          {properties.map((p) => (
            <col key={p.id} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className={`${labelCell()} align-bottom`}>
              <span className="label text-[0.68rem] text-soft">Measure</span>
            </th>
            {properties.map((p) => (
              <th key={p.id} scope="col" className={`${dataCell()} font-normal`}>
                <div className="relative max-w-[420px]">
                  <Link href={`/crm/${p.slug}`} transitionTypes={["nav-forward"]} className="group block rounded-[16px]">
                    <ViewTransition name={`photo-${p.id}`} share="morph" default="none">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-mist">
                        <Image
                          src={p.photo}
                          alt={`${TYPE_LABEL[p.type]} in ${p.neighbourhood} (illustrative photo)`}
                          fill
                          sizes="(min-width: 1280px) 26vw, (min-width: 640px) 34vw, 220px"
                          className="object-cover transition-transform duration-[1400ms] ease-out-soft group-hover:scale-[1.045]"
                        />
                      </div>
                    </ViewTransition>
                    <span className="eyebrow mt-4 text-[0.7rem]">{TYPE_LABEL[p.type]}</span>
                    <span className="h-card mt-2 block text-ink transition-colors duration-500 group-hover:text-bronze">
                      {p.title}
                    </span>
                  </Link>
                  {p.status === "owned" ? (
                    <span className="tag tag-ink pointer-events-none absolute left-2.5 top-2.5">In portfolio</span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onRemove(p)}
                    aria-label={`Remove ${p.nickname} from the comparison`}
                    className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-[0_2px_10px_rgba(0,0,0,0.14)] transition-transform duration-500 ease-out-soft hover:scale-105 focus-visible:rounded-full! active:scale-95"
                  >
                    <X className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row, r) => {
            const cells = measures.map(row.cell);
            const marks = strongest(cells, row.better);
            const last = r === ROWS.length - 1;
            return (
              <tr key={row.id}>
                <th scope="row" className={`${labelCell(last)} align-top`}>
                  <span className="block text-[0.8rem] leading-snug text-ink-2 [overflow-wrap:anywhere] sm:text-[0.92rem]">
                    {row.label}
                  </span>
                  {row.hint ? <span className="note mt-1 hidden sm:block">{row.hint}</span> : null}
                </th>
                {cells.map((cell, i) => (
                  <td key={properties[i].id} className={dataCell(last)}>
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className={
                          cell.text
                            ? "text-[0.95rem] leading-snug text-ink"
                            : `figure text-[1.02rem] leading-snug ${cell.tone ?? "text-ink"}`
                        }
                      >
                        {cell.main}
                      </span>
                      {marks.has(i) ? (
                        <span className="inline-flex flex-none -translate-y-[0.15em]">
                          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-bronze" />
                          <span className="sr-only">strongest in this row</span>
                        </span>
                      ) : null}
                    </div>
                    {cell.note ? <div className="note mt-1.5">{cell.note}</div> : null}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
