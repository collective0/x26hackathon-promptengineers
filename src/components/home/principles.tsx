import { CalendarCheck, FileCheck2, Scale, ShieldCheck, SlidersHorizontal, UserRoundX, type LucideIcon } from "lucide-react";
import { Reveal, Words } from "@/components/ui/reveal";

const PRINCIPLES: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Scale,
    title: "Ranges, not promises",
    body: "Rent, cash flow and returns are shown as a low and a high. A single number would pretend to know more than anyone does.",
  },
  {
    icon: CalendarCheck,
    title: "A source and a date on every figure",
    body: "Each estimate says where it came from, when it was checked, and how confident we are in it.",
  },
  {
    icon: SlidersHorizontal,
    title: "Your assumptions, your call",
    body: "Vacancy, rates, reserves and contingency are yours to change. The numbers recalculate in front of you.",
  },
  {
    icon: UserRoundX,
    title: "People are not scores",
    body: "TurnOver organises a rental business. It does not rank applicants, label anyone a risk, or look at social media.",
  },
  {
    icon: FileCheck2,
    title: "Consent before any sublet",
    body: "A lease-and-sublet opportunity is treated as not viable until the owner's written consent is verified.",
  },
  {
    icon: ShieldCheck,
    title: "Not an appraisal",
    body: "Values and returns are indicative, for planning. They are not a professional appraisal or financial advice.",
  },
];

export function Principles() {
  return (
    <section id="principles" className="section bg-white">
      <div className="wrap">
        <Reveal>
          <p className="eyebrow">
            <ShieldCheck strokeWidth={1.8} />
            Principles
          </p>
        </Reveal>
        <div className="mt-6 grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end">
          <Words className="h-section" lines={[{ text: "Estimates you can" }, { text: "argue with.", bold: true }]} />
          <Reveal delay={0.15}>
            <p className="lead">
              A number is only useful if you can see what it is made of. These are the rules every figure in TurnOver
              follows.
            </p>
          </Reveal>
        </div>

        <ul className="mt-14 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {PRINCIPLES.map((p, i) => (
            <li key={p.title}>
              <Reveal delay={0.06 * i} className="h-full">
                <div className="flex h-full flex-col rounded-card bg-[#f8f8f7] p-8">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-bronze shadow-card">
                    <p.icon className="h-5 w-5" strokeWidth={1.7} />
                  </span>
                  <h3 className="mt-7 font-display text-[1.3rem] font-normal tracking-[-0.012em] text-ink">{p.title}</h3>
                  <p className="mt-3 text-mute">{p.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
