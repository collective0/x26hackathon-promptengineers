"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Bath, CookingPot, Grid2x2, ThermometerSun, Wallet, WashingMachine, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { EASE_OUT, Reveal, Words } from "@/components/ui/reveal";
import { SayThis } from "@/components/ui/say-this";
import { PROPERTIES } from "@/lib/data/properties";
import { DEFAULT_ASSUMPTIONS, upgradeEconomics } from "@/lib/finance";
import { cadRange, pctRange, yearsRange } from "@/lib/format";

type Spot = {
  id: string;
  propertyId: string;
  upgradeId: string;
  icon: LucideIcon;
  /** Position on the photo, in percent. */
  x: number;
  y: number;
};

const SPOTS: Spot[] = [
  { id: "kitchen", propertyId: "annex-duplex", upgradeId: "kitchen", icon: CookingPot, x: 69, y: 38 },
  { id: "flooring", propertyId: "leslieville-semi", upgradeId: "flooring", icon: Grid2x2, x: 46, y: 84 },
  { id: "insulation", propertyId: "annex-duplex", upgradeId: "insulation", icon: ThermometerSun, x: 20, y: 26 },
  { id: "laundry", propertyId: "annex-duplex", upgradeId: "laundry", icon: WashingMachine, x: 88, y: 62 },
  { id: "bathroom", propertyId: "junction-triplex", upgradeId: "bathroom", icon: Bath, x: 31, y: 58 },
];

const DETAILS = SPOTS.map((s) => {
  const property = PROPERTIES.find((p) => p.id === s.propertyId)!;
  const upgrade = property.upgrades.find((u) => u.id === s.upgradeId)!;
  return { ...s, property, upgrade, econ: upgradeEconomics(property, upgrade, DEFAULT_ASSUMPTIONS) };
});

/**
 * "Where should the next dollar go?" A room with a marker on each upgrade.
 * Every marker opens the costed estimate for a real option in the sample
 * portfolio, the same numbers the planner ranks.
 */
export function Hotspots() {
  const [activeId, setActiveId] = useState(DETAILS[0].id);
  const active = DETAILS.find((d) => d.id === activeId) ?? DETAILS[0];
  const Icon = active.icon;

  return (
    <section className="section bg-white">
      <div className="wrap">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-end">
          <div>
            <Reveal>
              <p className="eyebrow">
                <Wallet strokeWidth={1.8} />
                Budget planner
              </p>
            </Reveal>
            <Words
              className="h-section mt-6"
              lines={[{ text: "Stop guessing which upgrade pays." }, { text: "Ask, and see the range.", bold: true }]}
            />
          </div>
          <div>
            <Reveal delay={0.15}>
              <p className="lead">
                Say what you have to spend. TurnOver costs every upgrade across your portfolio, including materials,
                labour, permits, contingency and rent lost during the work, then ranks them by estimated return.
              </p>
            </Reveal>
            <Reveal delay={0.25} className="mt-7 flex flex-wrap items-center gap-4">
              <Link href="/planner?budget=10000" className="btn btn-metal btn-lg">
                Open the planner
                <ArrowRight strokeWidth={1.8} />
              </Link>
              <SayThis phrase="I have $10,000. Which of my properties should I improve?" />
            </Reveal>
          </div>
        </div>

        <Reveal y={40} className="mt-12">
          <div className="relative overflow-hidden rounded-panel bg-night">
            <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[2/1]">
              <Image
                src="/images/home/hotspots.jpg"
                alt="An open-plan living room and kitchen with markers on possible upgrades"
                fill
                sizes="(min-width: 1440px) 1310px, 92vw"
                className="object-cover"
              />
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.12),rgba(0,0,0,0.3))]" />

              {DETAILS.map((d) => {
                const on = d.id === activeId;
                const SpotIcon = d.icon;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActiveId(d.id)}
                    aria-pressed={on}
                    aria-label={`${d.upgrade.title}, ${d.property.nickname}`}
                    className="absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                    style={{ left: `${d.x}%`, top: `${d.y}%` }}
                  >
                    <span className={`absolute inset-0 rounded-full border border-white/70 transition-transform duration-700 ease-out-soft ${on ? "scale-125" : "scale-100"}`} />
                    {on ? <span className="absolute inset-1 animate-pulse-ring rounded-full bg-white/60" /> : null}
                    <span
                      className={`relative grid h-12 w-12 place-items-center rounded-full shadow-float transition-colors duration-700 ${on ? "text-[#161616]" : "bg-white text-ink"}`}
                      style={on ? { background: "var(--metal-deep)" } : undefined}
                    >
                      <SpotIcon className="h-5 w-5" strokeWidth={1.7} />
                    </span>
                  </button>
                );
              })}

              {/* Estimate card: over the photo on wide screens */}
              <div className="pointer-events-none absolute inset-y-0 right-[4%] hidden w-[360px] items-center lg:flex xl:right-[6%]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, filter: "blur(8px)" }}
                    transition={{ duration: 0.6, ease: EASE_OUT }}
                    className="glass pointer-events-auto w-full rounded-[22px] p-7 shadow-float"
                  >
                    <EstimateCard active={active} Icon={Icon} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Estimate card: under the photo on small screens */}
          <div className="card mt-5 p-6 lg:hidden" aria-live="polite">
            <EstimateCard active={active} Icon={Icon} />
          </div>
          <p className="note mt-4">
            Sample assumptions for real options in the sample portfolio. Photo is illustrative. Edit every assumption in the planner.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function EstimateCard({ active, Icon }: { active: (typeof DETAILS)[number]; Icon: LucideIcon }) {
  return (
    <>
      <p className="eyebrow">
        <Icon strokeWidth={1.8} />
        {active.property.neighbourhood}
      </p>
      <h3 className="mt-4 font-display text-[1.45rem] font-light leading-snug tracking-[-0.012em] text-ink">
        {active.upgrade.title}
      </h3>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-mute">{active.upgrade.summary}</p>
      <dl className="mt-5 space-y-3 border-t border-line pt-5">
        {[
          ["All-in cost", cadRange(active.econ.cost, 100)],
          ["Est. rent uplift", `${cadRange(active.upgrade.rentUplift, 10)} / mo`],
          ["Payback", yearsRange(active.econ.paybackYears)],
          ["Return a year", pctRange(active.econ.roiPct)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4">
            <dt className="text-[0.9rem] text-mute">{label}</dt>
            <dd className="figure text-[1.02rem] text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/planner?budget=10000" className="link-arrow mt-6">
        See the breakdown
        <span className="btn btn-orb h-11 w-11">
          <ArrowUpRight strokeWidth={1.8} />
        </span>
      </Link>
    </>
  );
}
