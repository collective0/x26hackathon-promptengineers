"use client";

import { AnimatePresence, motion } from "motion/react";
import { AlarmClock, CalendarClock, CalendarCheck2, ClipboardList, Hammer, Play, ShieldCheck, Sparkles, Wrench, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { PortfolioTask, TaskKind, TaskUrgency } from "@/contracts/briefing";
import { EASE_OUT, Reveal, Words } from "@/components/ui/reveal";
import { SayThis } from "@/components/ui/say-this";
import { Waveform } from "@/components/voice/waveform";
import { buildBriefing, taskProperty } from "@/lib/briefing";
import { cad } from "@/lib/format";
import { usePrefersReducedMotion } from "@/lib/use-mounted";

const KIND_ICON: Record<TaskKind, LucideIcon> = {
  repair: Wrench,
  maintenance: Hammer,
  inspection: ShieldCheck,
  renovation: Sparkles,
  admin: ClipboardList,
};

const URGENCY_ICON: Record<TaskUrgency, LucideIcon> = {
  overdue: AlarmClock,
  "due-soon": CalendarClock,
  scheduled: CalendarCheck2,
  planned: Sparkles,
};

const URGENCY_TONE: Record<TaskUrgency, string> = {
  overdue: "tag-warn",
  "due-soon": "tag-sand",
  scheduled: "tag-good",
  planned: "",
};

const briefing = buildBriefing();

const timing = (t: PortfolioTask) => {
  if (t.urgency === "overdue") return `${t.days} days past due`;
  if (t.urgency === "due-soon") return `in ${t.days} days`;
  if (t.urgency === "scheduled") return `in ${t.days} days`;
  return "not booked";
};

/**
 * The debrief: everything outstanding across the portfolio, in the order a
 * person would want to hear it. The "play" control reveals the sentences
 * VoiceOS reads aloud, one at a time, so the spoken answer and the screen
 * are visibly the same thing.
 */
export function Briefing() {
  const [spoken, setSpoken] = useState(-1);
  const reduce = usePrefersReducedMotion();

  const play = () => {
    setSpoken(0);
    briefing.spoken.forEach((_, i) => {
      if (i === 0) return;
      window.setTimeout(() => setSpoken(i), i * (reduce ? 300 : 2100));
    });
  };

  const playing = spoken >= 0 && spoken < briefing.spoken.length - 1;

  return (
    <section id="briefing" className="section bg-mist">
      <div className="wrap">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.84fr)] lg:items-end">
          <div>
            <Reveal>
              <p className="eyebrow">
                <ClipboardList strokeWidth={1.8} />
                The morning debrief
              </p>
            </Reveal>
            <Words
              className="h-section mt-6"
              lines={[{ text: "Ask once, and hear" }, { text: "everything that is waiting.", bold: true }]}
            />
          </div>
          <Reveal delay={0.15}>
            <p className="lead">
              Overdue repairs, inspections coming up, work already booked and renovations still waiting on a decision —
              read back in one answer, with the costs attached.
            </p>
          </Reveal>
        </div>

        {/* What gets said */}
        <Reveal y={30} className="mt-12">
          <div className="overflow-hidden rounded-panel bg-night text-white">
            <div className="flex flex-col gap-6 p-7 sm:flex-row sm:items-center sm:gap-8 sm:p-9">
              <button
                type="button"
                onClick={play}
                className="btn btn-metal h-14 w-14 flex-none !rounded-full !p-0"
                aria-label="Play the debrief"
              >
                <Play className="h-5 w-5 translate-x-[1px]" strokeWidth={2} fill="currentColor" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="label text-[0.7rem] text-bronze-3">VoiceOS reads this back</p>
                <div className="mt-3 min-h-[5.5rem] space-y-2">
                  <AnimatePresence initial={false}>
                    {briefing.spoken.slice(0, spoken + 1).map((line, i) => (
                      <motion.p
                        key={line}
                        initial={{ opacity: 0, y: 10, filter: "blur(7px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ duration: 0.55, ease: EASE_OUT }}
                        className={`text-[1.02rem] leading-relaxed ${i === spoken ? "text-white" : "text-white/55"}`}
                      >
                        {line}
                      </motion.p>
                    ))}
                  </AnimatePresence>
                  {spoken < 0 ? (
                    <p className="text-[1.02rem] leading-relaxed text-white/45">
                      Press play to hear what the portfolio would say this morning.
                    </p>
                  ) : null}
                </div>
              </div>
              <Waveform
                bars={14}
                height={56}
                state={playing ? "listening" : "idle"}
                tone="white"
                className="hidden flex-none sm:inline-flex"
              />
            </div>
            <div className="border-t border-white/12 px-7 py-5 sm:px-9">
              <SayThis phrase="What needs my attention today?" tone="dark" />
            </div>
          </div>
        </Reveal>

        {/* The same thing, on screen */}
        <div className="mt-12 grid items-start gap-6 md:grid-cols-2 xl:grid-cols-4">
          {briefing.groups.map((group, gi) => {
            const GroupIcon = URGENCY_ICON[group.urgency];
            return (
              <Reveal key={group.urgency} delay={0.07 * gi} className="h-full">
                <div className="card flex flex-col p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5">
                      <GroupIcon className="h-4 w-4 text-bronze" strokeWidth={1.8} aria-hidden />
                      <h3 className="label text-[0.72rem]">{group.label}</h3>
                    </span>
                    <span className={`tag ${URGENCY_TONE[group.urgency]}`}>{group.tasks.length}</span>
                  </div>
                  <ul className="mt-5 space-y-5">
                    {group.tasks.map((t) => {
                      const KindIcon = KIND_ICON[t.kind];
                      return (
                        <li key={t.id} className="border-t border-line pt-4 first:border-0 first:pt-0">
                          <p className="flex items-start gap-2.5 font-display text-[0.98rem] leading-snug text-ink">
                            <KindIcon className="mt-0.5 h-4 w-4 flex-none text-soft" strokeWidth={1.8} aria-hidden />
                            {t.title}
                          </p>
                          <p className="note mt-2">{t.detail}</p>
                          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="note text-bronze">{taskProperty(t)?.nickname}</span>
                            <span className="note">{timing(t)}</span>
                            {t.cost ? <span className="figure text-[0.875rem] text-ink">{cad(t.cost)}</span> : null}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.2}>
          <p className="note mt-8">
            Sample open work across the three owned properties. Costs are estimates, not quotes.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
