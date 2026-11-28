import Link from "next/link";
import { ArrowUpRight, CalendarRange, Coins, Hammer } from "lucide-react";
import type { DemandAnchor, Property } from "@/contracts/property";
import { Reveal } from "@/components/ui/reveal";
import { SourceNote } from "@/components/ui/source-note";
import { AssumptionsProvider } from "./assumptions";
import { CashFlowPanel } from "./cash-flow-panel";
import { ConsentPanel } from "./consent-panel";
import { DemandSection } from "./demand-section";
import { BODY_GRID, BODY_MAIN, BODY_RAIL } from "./figures";
import { LeaseTable } from "./lease-table";
import { MissingExpenses } from "./missing-expenses";
import { RentSection } from "./rent-section";
import { ScrollToHash } from "./scroll-to-hash";
import { SectionHead } from "./section-head";
import { SummaryCard } from "./summary-card";
import { UpgradeCards } from "./upgrade-cards";

/** Everything below the hero: the estimate sections and the sticky summary. */
export function DetailBody({ property: p, anchors }: { property: Property; anchors: DemandAnchor[] }) {
  const owned = p.status === "owned";
  const lease = p.strategy === "lease-sublet" ? p.headLease : undefined;

  return (
    <AssumptionsProvider>
      <ScrollToHash />
      <div className={BODY_GRID}>
        <div className={BODY_RAIL}>
          <SummaryCard property={p}>
            <SourceNote source={p.source} confidence={p.rent.confidence} disclaimer />
          </SummaryCard>
        </div>

        <div className={BODY_MAIN}>
          {lease ? <ConsentPanel lease={lease} /> : null}

          <RentSection property={p} />

          <section id="cash-flow" aria-labelledby="cash-flow-title">
            <SectionHead
              id="cash-flow-title"
              icon={<Coins strokeWidth={1.8} aria-hidden />}
              eyebrow="Cash flow"
              title={
                <>
                  Change an assumption, <b>watch the cash flow move</b>
                </>
              }
            >
              Every line is an estimate from the inputs on the left. Nothing here is a forecast of what the property
              will earn.
            </SectionHead>
            <Reveal delay={0.1} className="mt-8">
              <CashFlowPanel property={p} />
            </Reveal>
            <SourceNote className="mt-4" source={p.source} disclaimer />
            <Reveal delay={0.1} className="mt-8">
              <MissingExpenses items={p.missingExpenses} />
            </Reveal>
          </section>

          <DemandSection property={p} anchors={anchors} />

          <section id="lease" aria-labelledby="lease-title">
            <SectionHead
              id="lease-title"
              icon={<CalendarRange strokeWidth={1.8} aria-hidden />}
              eyebrow="Lease length"
              title={
                <>
                  A higher rent <b>or fewer empty weeks</b>
                </>
              }
            >
              Shorter terms usually rent for more but sit empty longer and turn over more often. The premiums below
              are illustrative starting points.
            </SectionHead>
            <Reveal delay={0.1} className="mt-8">
              <LeaseTable property={p} />
            </Reveal>
            <p className="note mt-4 max-w-[44rem]">
              Lease terms are subject to Ontario&rsquo;s Residential Tenancies Act. Check current rules before relying
              on a scenario.
            </p>
            <SourceNote className="mt-1.5" source={p.source} disclaimer />
          </section>

          {p.upgrades.length ? (
            <section id="upgrades" aria-labelledby="upgrades-title">
              <SectionHead
                id="upgrades-title"
                icon={<Hammer strokeWidth={1.8} aria-hidden />}
                eyebrow="Upgrade options"
                title={
                  owned ? (
                    <>
                      Where a renovation budget <b>could earn the most</b>
                    </>
                  ) : (
                    <>
                      What an upgrade <b>could add</b>
                    </>
                  )
                }
              >
                {owned
                  ? "Each option is costed all-in, including a contingency and any rent lost while the work happens."
                  : "You do not own this property. These show what the same work could add if you did, costed all-in."}
              </SectionHead>
              <Reveal delay={0.1} className="mt-8">
                <UpgradeCards property={p} />
              </Reveal>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                <SourceNote source={p.source} disclaimer />
                {owned ? (
                  <Link href="/crm/planner?budget=10000" transitionTypes={["nav-forward"]} className="link-arrow">
                    Plan a budget
                    <span className="btn btn-orb">
                      <ArrowUpRight strokeWidth={1.8} aria-hidden />
                    </span>
                  </Link>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </AssumptionsProvider>
  );
}
