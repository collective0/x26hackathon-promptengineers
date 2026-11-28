"use client";

import type { Property, UpgradeCategory } from "@/contracts/property";
import { ConfidenceDots } from "@/components/ui/source-note";
import { upgradeEconomics } from "@/lib/finance";
import { cadRange, pctRange, yearsRange } from "@/lib/format";
import { useAssumptions } from "./assumptions";

const CATEGORY: Record<UpgradeCategory, string> = {
  kitchen: "Kitchen",
  bathroom: "Bathroom",
  flooring: "Flooring",
  energy: "Energy",
  suite: "Suite",
  laundry: "Laundry",
  exterior: "Exterior",
};

const weeks = (n: number) => `${n} ${n === 1 ? "week" : "weeks"}`;

/** One card per upgrade option, costed all-in with its estimated return. */
export function UpgradeCards({ property: p }: { property: Property }) {
  const { assumptions } = useAssumptions();

  return (
    <div className="@container">
      <ul className="grid gap-5 @3xl:grid-cols-2">
        {p.upgrades.map((u) => {
          const e = upgradeEconomics(p, u, assumptions);
          const breakdown = [
            { label: "Materials", range: e.breakdown.materials },
            { label: "Labour", range: e.breakdown.labour },
            { label: "Permits", range: e.breakdown.permits },
            { label: `Contingency, ${assumptions.contingencyPct}%`, range: e.breakdown.contingency },
            { label: "Lost rent during work", range: e.breakdown.lostRent },
          ];
          return (
            <li key={u.id} className="card flex flex-col p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <span className="tag tag-sand">{CATEGORY[u.category]}</span>
                <span className="note flex items-center gap-2">
                  Confidence
                  <ConfidenceDots level={u.confidence} />
                </span>
              </div>
              <h3 className="h-card mt-5 text-ink">{u.title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-mute">{u.summary}</p>

              <div className="mt-6 border-t border-line pt-5">
                <p className="note">All-in cost</p>
                <p className="figure mt-1 text-[1.5rem] leading-tight text-ink">{cadRange(e.cost, 100)}</p>
                <p className="note mt-1">
                  {weeks(u.weeksOfWork)} of work ·{" "}
                  {u.vacantDuringWork ? "unit vacant during work" : "unit stays rented"}
                </p>
              </div>

              <dl className="mt-5 text-[0.9rem]">
                {breakdown.map((b) => (
                  <div key={b.label} className="flex items-baseline justify-between gap-4 border-t border-line py-2">
                    <dt className="text-mute">{b.label}</dt>
                    <dd className="whitespace-nowrap tabular-nums text-ink-2">
                      {b.range.high > 0 ? cadRange(b.range, 10) : "None"}
                    </dd>
                  </div>
                ))}
              </dl>

              <div aria-hidden className="min-h-5 flex-1" />
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl bg-mist p-5">
                <div>
                  <dt className="note">Est. rent uplift / month</dt>
                  <dd className="figure mt-1 text-[1.05rem] text-ink">{cadRange(u.rentUplift, 10)}</dd>
                </div>
                <div>
                  <dt className="note">Cash-flow gain / year</dt>
                  <dd className="figure mt-1 text-[1.05rem] text-good">{cadRange(e.annualUplift, 10)}</dd>
                </div>
                <div>
                  <dt className="note">Payback</dt>
                  <dd className="figure mt-1 text-[1.05rem] text-ink">{yearsRange(e.paybackYears)}</dd>
                </div>
                <div>
                  <dt className="note">ROI, a year</dt>
                  <dd className="figure mt-1 text-[1.05rem] text-ink">{pctRange(e.roiPct)}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
      <p className="note mt-5">
        Every uplift assumes the unit is re-let at market rent after the work, between tenancies. Rent increases for a
        sitting tenant may be limited by provincial rules.
      </p>
    </div>
  );
}
