"use client";

import type { Property } from "@/contracts/property";
import { leaseScenarios } from "@/lib/finance";
import { cad, cadRange } from "@/lib/format";
import { useAssumptions } from "./assumptions";

const TH = "label px-2.5 py-4 align-bottom text-[0.7rem] leading-[1.45] text-mute first:pl-5 last:pr-5";
const TD = "whitespace-nowrap px-2.5 py-4 text-right align-top tabular-nums text-ink-2 last:pr-5";

const COLUMNS = ["Monthly rent", "Vacant months", "Turnovers a year", "Turnover cost", "Annual revenue", "Annual net"];

/** Lease-length trade-offs at the midpoint rent, with the net shown across the rent range. */
export function LeaseTable({ property: p }: { property: Property }) {
  const { assumptions } = useAssumptions();
  const atRent = (rent: number) =>
    leaseScenarios({ ...p, rent: { ...p.rent, range: { low: rent, high: rent } } }, assumptions);
  const scenarios = leaseScenarios(p, assumptions);
  const low = atRent(p.rent.range.low);
  const high = atRent(p.rent.range.high);
  const netRange = (i: number) => cadRange({ low: low[i].annualNet, high: high[i].annualNet }, 100);
  const bestIndex = scenarios.reduce((best, s, i) => (s.annualNet > scenarios[best].annualNet ? i : best), 0);

  return (
    <>
      <p aria-live="polite" className="mb-4 text-[1rem] text-ink-2">
        Highest estimated net: <span className="text-ink">{scenarios[bestIndex].label.toLowerCase()}</span>, about{" "}
        <span className="figure text-ink">{netRange(bestIndex)}</span> a year after turnover costs.
      </p>
      <div
        role="region"
        aria-label="Lease length scenarios, scroll sideways for more columns"
        tabIndex={0}
        className="overflow-x-auto rounded-card border border-line"
      >
        <table className="w-full min-w-[760px] border-collapse text-left text-[0.92rem]">
          <caption className="sr-only">
            Lease length scenarios at the midpoint rent estimate, with annual net across the rent range
          </caption>
          <thead>
            <tr className="bg-mist">
              <th scope="col" className={TH}>
                Lease term
              </th>
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className={`${TH} text-right`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scenarios.map((s, i) => {
              const top = i === bestIndex;
              return (
                <tr key={s.id} className={`border-t border-line ${top ? "bg-sand/45" : ""}`}>
                  <th scope="row" className="min-w-[11rem] py-4 pl-5 pr-2.5 text-left align-top font-normal">
                    <span className="block text-ink">{s.label}</span>
                    <span className="note mt-1 block">{s.assumption}</span>
                    {top ? (
                      <span className="tag tag-sand mt-2.5 h-6 px-2.5 text-[0.65rem]">Highest estimated net</span>
                    ) : null}
                  </th>
                  <td className={TD}>{cad(s.monthlyRent)}</td>
                  <td className={TD}>{s.vacantMonths.toFixed(1)}</td>
                  <td className={TD}>{s.turnoversPerYear}</td>
                  <td className={TD}>{cad(s.turnoverCost)}</td>
                  <td className={TD}>{cad(s.annualRevenue)}</td>
                  <td className={TD}>
                    <span className="figure block text-[1rem] text-ink">{netRange(i)}</span>
                    <span className="note mt-1 block">{cad(s.annualNet)} at the midpoint</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
