"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ClipboardList,
  Hammer,
  Keyboard,
  MessageSquareQuote,
  MousePointerClick,
  Plug,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EASE_OUT, Reveal, Words } from "@/components/ui/reveal";
import { Waveform } from "@/components/voice/waveform";
import { askAssistant } from "@/lib/assistant/bus";
import { usePrefersReducedMotion } from "@/lib/use-mounted";

/** The four things the portfolio answers out loud, and what comes back. */
const USES: Array<{
  icon: LucideIcon;
  say: string;
  label: string;
  answer: string;
  href: string;
}> = [
  {
    icon: ClipboardList,
    label: "The morning debrief",
    say: "What needs my attention today?",
    answer:
      "Two jobs overdue, two due this month, about $2,940 in estimated costs, and three renovations waiting on a decision.",
    href: "#briefing",
  },
  {
    icon: Wallet,
    label: "Where the money goes",
    say: "I have $10,000. Which of my properties should I improve?",
    answer:
      "In-suite laundry at the Annex duplex: about $3,860 to $5,770 all-in, $1,050 to $1,630 more a year, paying back in 2.4 to 5.5 years.",
    href: "/planner?budget=10000",
  },
  {
    icon: Hammer,
    label: "Repairs and upkeep",
    say: "What repairs are outstanding on the Junction triplex?",
    answer:
      "A water stain on the top-floor ceiling, found at the autumn inspection sixteen days ago. No roofer booked. Around $2,200.",
    href: "#briefing",
  },
  {
    icon: MessageSquareQuote,
    label: "The numbers behind a property",
    say: "What does the Annex duplex actually earn?",
    answer:
      "Estimated rent $5,900 to $6,500 a month, and $660 to $1,210 left over after vacancy, taxes, insurance, maintenance and the mortgage.",
    href: "/planner",
  },
];

const PROS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: MousePointerClick,
    title: "No screen to learn",
    body: "Nine clicks through a property manager becomes one sentence, spoken while you are already walking the building.",
  },
  {
    icon: Keyboard,
    title: "Hands free on site",
    body: "Ask what is outstanding while you are on a ladder, in a basement, or between showings. Nothing to hold.",
  },
  {
    icon: Plug,
    title: "One source for both",
    body: "The spoken answer and the screen read from the same calculations, so a voice figure can never disagree with the page.",
  },
];

export function VoiceFirst() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const reduce = usePrefersReducedMotion();
  const current = USES[active];
  const Icon = current.icon;

  // Walk through the examples by itself until someone picks one.
  useEffect(() => {
    if (!auto || reduce) return;
    const t = window.setInterval(() => setActive((i) => (i + 1) % USES.length), 6200);
    return () => window.clearInterval(t);
  }, [auto, reduce]);

  const choose = (i: number) => {
    setAuto(false);
    setActive(i);
  };

  return (
    <section id="voice" className="on-dark relative isolate overflow-hidden bg-night py-[clamp(72px,9vw,120px)] text-white">
      <div
        aria-hidden
        className="absolute left-1/2 top-0 h-[560px] w-[1100px] -translate-x-1/2 -translate-y-1/3 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(184,147,106,0.16) 0%, rgba(19,19,18,0) 62%)" }}
      />

      <div className="wrap relative">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-end">
          <div>
            <Reveal>
              <p className="eyebrow text-bronze-3">
                <Plug strokeWidth={1.8} />
                Built for VoiceOS
              </p>
            </Reveal>
            <Words
              className="h-section mt-6"
              lines={[{ text: "Run the whole portfolio" }, { text: "by talking to it.", bold: true }]}
            />
          </div>
          <Reveal delay={0.15}>
            <p className="text-[clamp(1rem,1.35vw,1.2rem)] leading-relaxed text-white/80">
              TurnOver exposes its portfolio as tools that VoiceOS can call. You speak, VoiceOS runs the numbers through
              TurnOver, says the answer back, and opens the page it came from.
            </p>
            <Link href="/voice" className="link-arrow mt-7 text-white">
              See how it connects
              <span className="btn btn-orb h-11 w-11">
                <ArrowUpRight strokeWidth={1.8} />
              </span>
            </Link>
          </Reveal>
        </div>

        {/* The live exchange */}
        <Reveal y={34} className="mt-14">
          <div className="overflow-hidden rounded-panel border border-white/12 bg-white/[0.035]">
            <div className="grid lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
              {/* left: what you say */}
              <div className="flex flex-col gap-7 border-b border-white/10 p-7 sm:p-9 lg:border-b-0 lg:border-r">
                <div className="flex items-center gap-4">
                  <span className="relative grid h-14 w-14 flex-none place-items-center rounded-full border border-bronze-2/40">
                    <span className="absolute inset-0 animate-pulse-ring rounded-full bg-bronze-2/25" />
                    <Icon className="relative h-5 w-5 text-bronze-3" strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0">
                    <p className="label text-[0.7rem] text-bronze-3">{current.label}</p>
                    <p className="mt-1.5 text-[0.875rem] text-white/55">You say</p>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={current.say}
                    initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
                    transition={{ duration: 0.55, ease: EASE_OUT }}
                    className="font-display text-[clamp(1.35rem,2.4vw,1.95rem)] font-light leading-snug tracking-[-0.015em]"
                  >
                    &ldquo;{current.say}&rdquo;
                  </motion.p>
                </AnimatePresence>

                <Waveform bars={22} height={52} className="mt-auto" />

                <button type="button" onClick={() => askAssistant({ text: current.say })} className="btn btn-outline btn-sm w-fit">
                  Try it here
                  <ArrowUpRight strokeWidth={1.8} />
                </button>
              </div>

              {/* right: what comes back */}
              <div className="flex flex-col gap-6 bg-white/[0.03] p-7 sm:p-9">
                <div className="flex items-center gap-3">
                  <Waveform bars={8} height={22} width={3} gap={3} state="idle" tone="white" />
                  <p className="text-[0.875rem] text-white/55">VoiceOS says back</p>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={current.answer}
                    initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
                    transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT }}
                    className="text-[clamp(1.02rem,1.5vw,1.28rem)] leading-relaxed text-white/90"
                  >
                    {current.answer}
                  </motion.p>
                </AnimatePresence>
                <Link href={current.href} className="label mt-auto flex w-fit items-center gap-2.5 text-[0.72rem] text-bronze-3 transition-colors duration-500 hover:text-white">
                  And opens the page it came from
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </Link>
              </div>
            </div>

            {/* pick an example */}
            <div className="flex flex-wrap gap-2 border-t border-white/10 p-4 sm:px-9 sm:py-5">
              {USES.map((u, i) => (
                <button
                  key={u.label}
                  type="button"
                  onClick={() => choose(i)}
                  aria-pressed={i === active}
                  className={`rounded-full border px-4 py-2 text-[0.8125rem] transition-colors duration-500 ease-soft ${
                    i === active
                      ? "border-bronze-2 bg-bronze-2/15 text-white"
                      : "border-white/18 text-white/65 hover:border-white/45 hover:text-white"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {PROS.map((p, i) => (
            <li key={p.title}>
              <Reveal delay={0.08 * i} className="h-full">
                <div className="flex h-full flex-col rounded-card border border-white/10 bg-white/[0.03] p-7">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-bronze-3">
                    <p.icon className="h-5 w-5" strokeWidth={1.7} />
                  </span>
                  <h3 className="mt-6 font-display text-[1.2rem] font-normal tracking-[-0.01em]">{p.title}</h3>
                  <p className="mt-2.5 text-[0.95rem] leading-relaxed text-white/70">{p.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
