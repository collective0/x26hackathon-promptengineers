import Link from "next/link";
import { ArrowUpRight, Route } from "lucide-react";
import { Reveal, Words } from "@/components/ui/reveal";
import { TrySaying } from "./try-saying";

const STEPS = [
  {
    n: "01",
    title: "Discover",
    body: "Browse buy-to-rent and lease-and-sublet opportunities side by side. A sublet stays flagged until the owner's written consent is verified.",
    href: "/crm?view=opportunities",
    cta: "Browse opportunities",
  },
  {
    n: "02",
    title: "Inspect the numbers",
    body: "A rent range from comparable listings, then the cash flow left after vacancy, taxes, insurance, maintenance and financing. Every assumption is yours to edit.",
    href: "/crm/annex-duplex#cash-flow",
    cta: "Open a cash-flow statement",
  },
  {
    n: "03",
    title: "Ask where the budget goes",
    body: "Say how much you have. TurnOver costs each upgrade across your portfolio and shows the rent uplift, payback and return as ranges.",
    href: "/crm/planner?budget=10000",
    cta: "Plan a $10,000 budget",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="section bg-mist">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">
            <Route strokeWidth={1.8} />
            How it works
          </p>
        </Reveal>
        <Words className="h-section mt-6" lines={[{ text: "From a listing" }, { text: "to a decision.", bold: true }]} />

        <ol className="mt-14 grid gap-6 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={0.1 + i * 0.12} className="h-full">
                <Link
                  href={s.href}
                  className="group flex h-full flex-col rounded-card bg-white p-8 transition-shadow duration-700 ease-soft hover:shadow-card sm:p-10"
                >
                  <span className="metal-text font-display text-[3.4rem] font-extralight leading-none tracking-[-0.03em]">{s.n}</span>
                  <h3 className="mt-8 font-display text-[1.5rem] font-normal tracking-[-0.012em] text-ink">{s.title}</h3>
                  <p className="mt-3 flex-1 text-mute">{s.body}</p>
                  <span className="label mt-8 flex items-center justify-between gap-4 border-t border-line pt-6 text-[0.75rem] text-ink">
                    {s.cta}
                    <span className="btn btn-orb h-11 w-11 flex-none transition-transform duration-700 ease-out-soft group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight strokeWidth={1.8} />
                    </span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal delay={0.2} className="mt-14">
          <TrySaying />
        </Reveal>
      </div>
    </section>
  );
}
