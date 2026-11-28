"use client";

import Image from "next/image";
import Link from "next/link";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useTransform } from "motion/react";
import { ArrowRight, Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { Reveal, Words } from "@/components/ui/reveal";
import { SayThis } from "@/components/ui/say-this";
import { PROPERTIES } from "@/lib/data/properties";
import { DEFAULT_ASSUMPTIONS, cashFlow, cashFlowRange } from "@/lib/finance";
import { cad, cadRange, cadSignedRange } from "@/lib/format";

const example = PROPERTIES[0];
const flow = cashFlow(example, DEFAULT_ASSUMPTIONS);
const range = cashFlowRange(example, DEFAULT_ASSUMPTIONS);
const line = (key: string) => Math.abs(flow.lines.find((l) => l.key === key)?.amount ?? 0);

const STATS = [
  { label: "Est. rent / mo", value: cadRange(example.rent.range, 50), top: "20%", left: "50%" },
  { label: "Cash flow after expenses / mo", value: cadSignedRange(range, 10), top: "39%", left: "58%" },
  { label: "Vacancy allowance", value: `${cad(line("vacancy"))} / mo`, top: "58%", left: "48%" },
  { label: "Maintenance reserve", value: `${cad(line("maintenance"))} / mo`, top: "75%", left: "60%" },
];

/**
 * "Beyond the listing": one photo, split by a line the visitor can move.
 * Left of the line is what a listing shows; right of it is what TurnOver adds.
 */
export function BeyondListing() {
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(frame, { once: true, margin: "0px 0px -25% 0px" });
  const pos = useMotionValue(86);
  const clip = useMotionTemplate`inset(0 0 0 ${pos}%)`;
  const left = useMotionTemplate`${pos}%`;
  const listingOpacity = useTransform(pos, [14, 26], [0, 1]);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(pos, 40, { duration: 1.9, ease: [0.22, 1, 0.36, 1], delay: 0.25 });
    return () => controls.stop();
  }, [inView, pos]);

  const moveTo = (clientX: number) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect) return;
    pos.set(Math.min(88, Math.max(12, ((clientX - rect.left) / rect.width) * 100)));
  };

  return (
    <section className="section bg-white">
      <div className="wrap grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
        <div>
          <Reveal>
            <p className="eyebrow">
              <Search strokeWidth={1.8} />
              Beyond the listing
            </p>
          </Reveal>
          <Words
            className="h-section mt-6"
            lines={[{ text: "A listing shows the kitchen." }, { text: "We show the cash flow.", bold: true }]}
          />
          <Reveal delay={0.2}>
            <p className="lead mt-7 max-w-[30rem]">
              Every property comes with a rent range backed by comparable listings, and the cash flow left after
              vacancy, taxes, insurance, maintenance and financing. Change an assumption and the numbers move with it.
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/planner?budget=10000" className="btn btn-metal btn-lg">
              Put a budget against it
              <ArrowRight strokeWidth={1.8} />
            </Link>
            <SayThis phrase="What does the Annex duplex actually earn?" />
          </Reveal>
        </div>

        <Reveal y={36}>
          <div
            ref={frame}
            className="relative aspect-[7/6] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-panel bg-night"
            onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons > 0) && moveTo(e.clientX)}
            onPointerDown={(e) => moveTo(e.clientX)}
          >
            <Image
              src="/images/home/listing.jpg"
              alt="A bright living room, as a listing would show it"
              fill
              sizes="(min-width: 1024px) 56vw, 92vw"
              className="object-cover"
            />

            {/* The analysed side: the same photo, softened, with the figures over it */}
            <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
              <Image src="/images/home/listing.jpg" alt="" fill sizes="(min-width: 1024px) 56vw, 92vw" className="scale-110 object-cover blur-[14px]" />
              <div className="absolute inset-0 bg-[rgba(20,18,16,0.34)]" />
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="glass absolute rounded-2xl px-4 py-3 shadow-float"
                  style={{ top: s.top, left: s.left }}
                >
                  <p className="figure whitespace-nowrap text-[clamp(0.95rem,1.5vw,1.25rem)] text-ink">{s.value}</p>
                  <p className="note whitespace-nowrap text-mute">{s.label}</p>
                </div>
              ))}
            </motion.div>

            <motion.span className="tag glass-dark absolute left-5 top-5 text-white" style={{ opacity: listingOpacity }}>
              Listing
            </motion.span>
            <span className="tag absolute right-5 top-5 bg-white/90">The numbers</span>

            <motion.div aria-hidden className="absolute inset-y-0 w-px bg-white/90" style={{ left }}>
              <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-float">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6.5 5 3 9l3.5 4M11.5 5 15 9l-3.5 4" />
                </svg>
              </span>
            </motion.div>

            <label className="sr-only" htmlFor="listing-split">
              Move the divider between the listing photo and the numbers
            </label>
            <input
              id="listing-split"
              type="range"
              min={12}
              max={88}
              defaultValue={40}
              onChange={(e) => pos.set(Number(e.target.value))}
              className="absolute inset-x-6 bottom-4 h-6 cursor-ew-resize opacity-0 focus-visible:opacity-100"
            />
          </div>
          <p className="note mt-4">
            Figures shown for {example.nickname} on sample data. Photo is illustrative.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
