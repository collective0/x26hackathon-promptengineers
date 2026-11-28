"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Mic } from "lucide-react";
import { useRef } from "react";
import { Mark } from "@/components/site/logo";
import { askAssistant } from "@/lib/assistant/bus";
import { usePrefersReducedMotion } from "@/lib/use-mounted";

/**
 * Closing scene. Two dark doors hold the mark on their seam; as the page
 * scrolls they slide apart to reveal a lit room and the final invitation.
 * With reduced motion the doors are simply left open.
 */
export function Closing() {
  const ref = useRef<HTMLElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const leftX = useTransform(scrollYProgress, [0.04, 0.62], ["0%", "-101%"]);
  const rightX = useTransform(scrollYProgress, [0.04, 0.62], ["0%", "101%"]);
  const markOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0]);
  const photoScale = useTransform(scrollYProgress, [0, 0.8], [1.16, 1]);
  const textOpacity = useTransform(scrollYProgress, [0.5, 0.78], [0, 1]);
  const textY = useTransform(scrollYProgress, [0.5, 0.78], [46, 0]);
  const shade = useTransform(scrollYProgress, [0.45, 0.8], [0.25, 0.62]);

  return (
    <section ref={ref} className={`on-dark relative bg-night text-white ${reduce ? "" : "h-[230vh]"}`}>
      <div className={`${reduce ? "relative min-h-[80svh]" : "sticky top-0 h-screen"} flex items-end overflow-hidden`}>
        <motion.div className="absolute inset-0" style={reduce ? undefined : { scale: photoScale }}>
          <Image src="/images/hero/closing.jpg" alt="" fill sizes="100vw" className="object-cover" />
        </motion.div>
        <motion.div aria-hidden className="absolute inset-0 bg-[#0e0d0c]" style={{ opacity: reduce ? 0.6 : shade }} />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,13,12,0)_40%,rgba(14,13,12,0.78)_100%)]" />

        {reduce ? null : (
          <>
            <Door side="left" x={leftX} />
            <Door side="right" x={rightX} />
            <motion.div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center" style={{ opacity: markOpacity }}>
              <Mark size={132} strokeWidth={2.4} />
            </motion.div>
          </>
        )}

        <motion.div
          className="wrap relative grid gap-10 pb-[clamp(56px,9vh,110px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end"
          style={reduce ? undefined : { opacity: textOpacity, y: textY }}
        >
          <h2 className="font-display text-[clamp(2.8rem,6.4vw,5.76rem)] font-light leading-[1.0] tracking-[-0.03em]">
            Your portfolio
            <br />
            <span className="font-medium">is listening.</span>
          </h2>
          <div>
            <p className="max-w-[26rem] text-[clamp(1.02rem,1.4vw,1.25rem)] leading-relaxed text-white/90">
              Open the CRM and walk through a property, or ask the first question out loud.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/crm" className="btn btn-metal btn-lg">
                Open the CRM
                <ArrowRight strokeWidth={1.8} />
              </Link>
              <button type="button" className="btn btn-outline btn-lg" onClick={() => askAssistant({ listen: true })}>
                <Mic strokeWidth={1.8} />
                Ask by voice
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Door({ side, x }: { side: "left" | "right"; x: ReturnType<typeof useTransform<number, string>> }) {
  const left = side === "left";
  return (
    <motion.div
      aria-hidden
      className={`absolute inset-y-0 w-1/2 ${left ? "left-0" : "right-0"}`}
      style={{
        x,
        background:
          "repeating-linear-gradient(90deg, rgba(255,255,255,0.018) 0 2px, rgba(0,0,0,0) 2px 9px), linear-gradient(180deg, #1b1917 0%, #131211 100%)",
      }}
    >
      <span className={`absolute inset-y-0 w-[3px] bg-[linear-gradient(180deg,#e3c8a4,#a47c52_45%,#d2b392)] ${left ? "right-0" : "left-0"}`} />
      <span className={`absolute inset-y-[11%] border border-white/[0.07] ${left ? "left-[10%] right-[14%]" : "left-[14%] right-[10%]"}`} />
      <span
        className={`absolute top-1/2 h-24 w-1.5 -translate-y-1/2 rounded-full bg-[linear-gradient(180deg,#f1dcc0,#a47c52)] ${left ? "right-7" : "left-7"}`}
      />
    </motion.div>
  );
}
