import Link from "next/link";
import { ArrowUpRight, Building2 } from "lucide-react";
import type { Property, Range, SourceRef } from "@/contracts/property";
import { SourceNote } from "@/components/ui/source-note";
import { DEFAULT_ASSUMPTIONS, addRange, cashFlowRange } from "@/lib/finance";
import { cad, cadSignedRange } from "@/lib/format";

type Props = {
  properties: Property[];
  source: SourceRef;
};

/**
 * The strip under the hero: what the owned properties add up to today.
 * Collected rent is a recorded figure; cash flow is an estimate, so it is
 * always shown as a range across each property's rent estimate.
 */
export function PortfolioSummary({ properties, source }: Props) {
  const owned = properties.filter((p) => p.status === "owned");
  const rentCollected = owned.reduce((sum, p) => sum + (p.currentRent ?? 0), 0);
  const flow = owned.reduce<Range>((sum, p) => addRange(sum, cashFlowRange(p, DEFAULT_ASSUMPTIONS)), {
    low: 0,
    high: 0,
  });
  const upgrades = owned.reduce((sum, p) => sum + p.upgrades.length, 0);
  const flowTone = flow.high < 0 ? "text-bad" : flow.low < 0 ? "text-warn" : "text-good";

  return (
    <section aria-labelledby="portfolio-summary-heading" className="border-b border-line bg-mist">
      <div className="wrap py-[clamp(40px,5.5vw,72px)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">
              <Building2 strokeWidth={1.8} aria-hidden />
              My portfolio
            </p>
            <h2
              id="portfolio-summary-heading"
              className="mt-4 font-display text-[clamp(1.5rem,2.4vw,2.1rem)] font-light leading-[1.18] tracking-[-0.015em] text-ink"
            >
              What you own today, <b className="font-medium">in four numbers.</b>
            </h2>
          </div>
          <Link href="/crm/planner" transitionTypes={["nav-forward"]} className="link-arrow self-start lg:self-auto">
            Plan a renovation budget
            <span className="btn btn-orb">
              <ArrowUpRight strokeWidth={1.8} aria-hidden />
            </span>
          </Link>
        </div>

        {owned.length > 0 ? (
          <dl className="mt-9 grid grid-cols-2 gap-px border-y border-line bg-line lg:grid-cols-[0.7fr_1fr_1.7fr_0.9fr]">
            <Stat label="Properties owned" value={String(owned.length)} className="pr-4 lg:pr-8" />
            <Stat label="Rent collected / mo" value={cad(rentCollected)} className="pl-5 lg:px-8" />
            <Stat
              label="Est. cash flow / mo"
              value={cadSignedRange(flow, 10)}
              valueClassName={flowTone}
              className="col-span-2 lg:col-span-1 lg:px-8"
            />
            <Stat label="Upgrade options costed" value={String(upgrades)} className="col-span-2 lg:col-span-1 lg:pl-8" />
          </dl>
        ) : (
          <p className="lead mt-8 max-w-[40rem] border-y border-line py-8">
            Nothing is marked as owned yet. Once a property is in your portfolio, its rent, estimated cash flow and
            costed upgrades are added up here.
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <p className="note max-w-[46rem]">
            Cash flow is estimated across each property&apos;s rent range, after a vacancy allowance, running costs
            and mortgage payments. It is a range to plan with, not a promise.
          </p>
          {/* Keeps the icon beside the first line when the note wraps on a narrow screen. */}
          <SourceNote source={source} disclaimer className="flex-nowrap! items-start! lg:flex-none [&>svg]:mt-[3px]" />
        </div>
      </div>
    </section>
  );
}

type StatProps = {
  label: string;
  value: string;
  className?: string;
  valueClassName?: string;
};

/** One figure with its label underneath. The label comes first in the markup, as a definition list expects. */
function Stat({ label, value, className, valueClassName }: StatProps) {
  return (
    <div className={`flex flex-col-reverse justify-end bg-mist py-6 lg:py-8 ${className ?? ""}`}>
      <dt className="note mt-2">{label}</dt>
      <dd className={`figure text-[clamp(1.5rem,2.2vw,2.25rem)] leading-[1.15] ${valueClassName ?? "text-ink"}`}>
        {value}
      </dd>
    </div>
  );
}
