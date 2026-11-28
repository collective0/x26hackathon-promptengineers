"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_SOFT = [0.37, 0, 0.63, 1] as const;

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Distance travelled upward, in px. */
  y?: number;
  /** When set, the reveal is driven by this flag instead of the viewport. */
  show?: boolean;
  duration?: number;
};

/** Fades content up out of a soft blur as it enters the viewport. */
export function Reveal({ children, className, delay = 0, y = 26, show, duration = 0.95 }: RevealProps) {
  const reduce = useReducedMotion();
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, y, filter: "blur(8px)" };
  const visible = reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" };
  const transition = { duration: reduce ? 0.3 : duration, delay, ease: EASE_OUT };

  if (show !== undefined) {
    return (
      <motion.div className={className} initial={hidden} animate={show ? visible : hidden} transition={transition}>
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      className={className}
      initial={hidden}
      whileInView={visible}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}

export type WordLine = { text: string; bold?: boolean };

type WordsProps = {
  lines: WordLine[];
  className?: string;
  /** When set, the animation is driven by this flag instead of the viewport. */
  show?: boolean;
  delay?: number;
  stagger?: number;
  as?: "h1" | "h2" | "p";
};

/**
 * Headline that arrives one word at a time, each word sharpening out of a blur.
 * The full text stays available to assistive tech through aria-label.
 */
export function Words({ lines, className, show, delay = 0, stagger = 0.075, as = "h2" }: WordsProps) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  const label = lines.map((l) => l.text).join(" ");

  const container = {
    hidden: {},
    visible: { transition: { staggerChildren: reduce ? 0 : stagger, delayChildren: delay } },
  };
  const word = reduce
    ? { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.3 } } }
    : {
        hidden: { opacity: 0, y: "0.32em", filter: "blur(14px)" },
        visible: { opacity: 1, y: "0em", filter: "blur(0px)", transition: { duration: 0.95, ease: EASE_OUT } },
      };

  const drive =
    show !== undefined
      ? { animate: show ? "visible" : "hidden" }
      : { whileInView: "visible", viewport: { once: true, margin: "0px 0px -12% 0px" } };

  return (
    <Tag className={className} aria-label={label} variants={container} initial="hidden" {...drive}>
      {lines.map((line, li) => (
        <span key={li} aria-hidden className="block">
          {line.text.split(" ").map((w, wi) => (
            <span key={wi} className="inline-block whitespace-pre">
              <motion.span className="inline-block" variants={word} style={{ fontWeight: line.bold ? 600 : undefined }}>
                {w}
              </motion.span>
              {wi < line.text.split(" ").length - 1 ? " " : ""}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
