"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, LayoutGrid, Mic, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { EASE_OUT, Reveal, Words } from "@/components/ui/reveal";
import { askAssistant } from "@/lib/assistant/bus";
import { SUGGESTIONS } from "@/lib/assistant/intents";
import { useIntroPhase } from "@/lib/intro-store";
import { useMounted } from "@/lib/use-mounted";

export function Hero() {
  const phase = useIntroPhase();
  const mounted = useMounted();
  const show = mounted && phase !== "intro";
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "-8%"]);

  return (
    <section ref={ref} className="on-dark relative isolate flex min-h-[100svh] items-center overflow-hidden bg-night text-white">
      <motion.div className="absolute inset-0" style={{ y: imageY }}>
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.1 }}
          animate={{ scale: show ? 1 : 1.1 }}
          transition={{ duration: 2.6, ease: EASE_OUT }}
        >
          <Image
            src="/images/hero/home.jpg"
            alt=""
            fill
            preload
            sizes="100vw"
            className="object-cover"
          />
        </motion.div>
      </motion.div>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(10,9,8,0.5)_0%,rgba(10,9,8,0)_62%)]" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,12,11,0.78)_0%,rgba(13,12,11,0.52)_28%,rgba(13,12,11,0.56)_58%,rgba(13,12,11,0.86)_100%)]" />

      <motion.div style={{ y: contentY }} className="wrap relative flex flex-col items-center pb-28 pt-[170px] text-center">
        <Words
          as="h1"
          show={show}
          delay={0.3}
          className="h-hero max-w-[17ch] text-balance"
          lines={[{ text: "Your rental portfolio," }, { text: "one question away.", bold: true }]}
        />
        <Reveal show={show} delay={1.0} y={18} className="mt-7 max-w-[43rem] text-[clamp(1.02rem,1.45vw,1.3rem)] leading-[1.6] text-white/90">
          TurnOver finds rental opportunities, shows the cash flow behind each one, and estimates where a fixed
          budget would return the most. Ask out loud or type.
        </Reveal>

        <AskBar show={show} />

        <Reveal show={show} delay={1.75} y={10} className="mt-7 flex flex-wrap items-center justify-center gap-x-9 gap-y-4">
          <Link href="/#briefing" className="label flex items-center gap-2.5 text-white/85 transition-colors duration-500 hover:text-white">
            <LayoutGrid className="h-4 w-4 text-bronze-3" strokeWidth={1.8} />
            Hear the debrief
          </Link>
          <Link href="/planner?budget=10000" className="label flex items-center gap-2.5 text-white/85 transition-colors duration-500 hover:text-white">
            <SlidersHorizontal className="h-4 w-4 text-bronze-3" strokeWidth={1.8} />
            Plan a $10,000 budget
          </Link>
        </Reveal>
      </motion.div>
    </section>
  );
}

/**
 * The hero ask bar. It is an ordinary text field on purpose: VoiceOS
 * dictation types into whichever field has focus, so a spoken question lands
 * here with no extra integration. Submitting hands it to the assistant.
 */
function AskBar({ show }: { show: boolean }) {
  const [value, setValue] = useState("");
  const [example, setExample] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setExample((i) => (i + 1) % SUGGESTIONS.length), 3600);
    return () => window.clearInterval(t);
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    askAssistant({ text: value.trim() || SUGGESTIONS[example] });
    setValue("");
  };

  return (
    <motion.form
      onSubmit={onSubmit}
      role="search"
      aria-label="Ask TurnOver"
      initial={{ opacity: 0, scaleX: 0.5, filter: "blur(12px)" }}
      animate={show ? { opacity: 1, scaleX: 1, filter: "blur(0px)" } : { opacity: 0, scaleX: 0.5, filter: "blur(12px)" }}
      transition={{ duration: 1.15, delay: show ? 1.2 : 0, ease: EASE_OUT }}
      className="on-light mt-11 flex w-full max-w-[1040px] items-center gap-2 rounded-[22px] bg-white p-2 text-ink shadow-[0_24px_70px_rgba(0,0,0,0.35)] sm:gap-3 sm:p-2.5"
    >
      <button
        type="button"
        onClick={() => askAssistant({ listen: true })}
        aria-label="Ask by voice"
        className="btn h-[52px] w-[52px] flex-none !rounded-full !bg-ink/[0.06] !text-ink hover:!bg-ink/[0.12] sm:h-[58px] sm:w-[58px]"
      >
        <Mic strokeWidth={1.8} />
      </button>
      <label htmlFor="hero-ask" className="sr-only">
        Ask a question about your portfolio
      </label>
      <input
        id="hero-ask"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={SUGGESTIONS[example]}
        autoComplete="off"
        className="h-[52px] min-w-0 flex-1 bg-transparent px-2 text-[1rem] text-ink placeholder:text-mute focus:outline-none sm:h-[58px] sm:text-[1.08rem]"
      />
      <button type="submit" className="btn btn-metal h-[52px] flex-none px-5 sm:h-[58px] sm:px-8">
        <span className="hidden sm:inline">Ask</span>
        <ArrowRight strokeWidth={1.8} />
      </button>
    </motion.form>
  );
}
