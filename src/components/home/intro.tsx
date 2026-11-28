"use client";

import { useLenis } from "lenis/react";
import { motion } from "motion/react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { MARK_PATHS } from "@/components/site/logo";
import { INTRO_SESSION_KEY, introStore } from "@/lib/intro-store";

/**
 * First-visit intro.
 *
 *   draw    the mark is drawn stroke by stroke on a dark field
 *   lockup  the strokes take on the bronze finish and the wordmark arrives
 *   exit    the mark travels to its place in the header while the page appears
 *
 * It plays once per browser session, can be skipped with any key or tap, and
 * is not shown at all when the visitor prefers reduced motion. The duration is
 * set by the three constants below.
 */
const LOCKUP_AT = 1500;
const EXIT_AT = 2450;
const EXIT_MS = 950;

const SIZE = 150;
const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** When each stroke of the mark starts and how long it takes, in seconds. */
const DRAW = [
  { delay: 0.12, duration: 0.62 },
  { delay: 0.4, duration: 0.66 },
  { delay: 0.72, duration: 0.6 },
  { delay: 1.16, duration: 0.2 },
  { delay: 1.25, duration: 0.2 },
];

type Stage = "draw" | "lockup" | "exit" | "gone";

const subscribe = () => () => {};
function shouldPlay() {
  try {
    if (sessionStorage.getItem(INTRO_SESSION_KEY)) return false;
  } catch {
    // Storage blocked: still play it, so the brand moment is never lost.
    return true;
  }
  return true;
}

/** Windows commonly reports this (animations off, battery saver). */
function prefersReduced() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function Intro() {
  const play = useSyncExternalStore(subscribe, shouldPlay, () => true);
  const reduced = useSyncExternalStore(subscribe, prefersReduced, () => false);
  const [stage, setStage] = useState<Stage>("draw");
  const [target, setTarget] = useState({ x: 0, y: -260, scale: 0.27 });
  const stageRef = useRef<Stage>("draw");
  const markRef = useRef<HTMLDivElement>(null);
  const gradientId = useId();
  const lenis = useLenis();

  const finish = useCallback(() => {
    stageRef.current = "gone";
    introStore.set("done");
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      /* storage unavailable: the intro simply plays again next time */
    }
    document.documentElement.setAttribute("data-intro", "skip");
    setStage("gone");
  }, []);

  const beginExit = useCallback(() => {
    if (stageRef.current === "exit" || stageRef.current === "gone") return;
    const from = markRef.current?.getBoundingClientRect();
    const to = document.querySelector("[data-brand-mark]")?.getBoundingClientRect();
    if (from && to && to.width > 0 && from.width > 0) {
      setTarget({
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + to.height / 2 - (from.top + from.height / 2),
        scale: to.width / from.width,
      });
    }
    stageRef.current = "exit";
    setStage("exit");
    introStore.set("reveal");
    window.setTimeout(finish, reduced ? 520 : EXIT_MS);
  }, [finish, reduced]);

  useLayoutEffect(() => {
    if (!play) {
      introStore.set("done");
      return;
    }
    if (stageRef.current !== "draw") return;
    introStore.set("intro");
    const toLockup = window.setTimeout(
      () => {
        if (stageRef.current === "draw") {
          stageRef.current = "lockup";
          setStage("lockup");
        }
      },
      reduced ? 60 : LOCKUP_AT,
    );
    const toExit = window.setTimeout(beginExit, reduced ? 1500 : EXIT_AT);
    const skip = () => beginExit();
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      window.clearTimeout(toLockup);
      window.clearTimeout(toExit);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [play, beginExit, reduced]);

  // Hold the page still while the overlay is up.
  useEffect(() => {
    if (!lenis) return;
    if (play && stage !== "gone") lenis.stop();
    else lenis.start();
    return () => lenis.start();
  }, [lenis, play, stage]);

  if (!play || stage === "gone") return null;

  const leaving = stage === "exit";
  const locked = reduced || stage !== "draw";

  return (
    <div data-intro-overlay aria-hidden className="fixed inset-0 z-[90] grid place-items-center">
      <motion.div
        className="absolute inset-0 bg-night"
        initial={false}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.95, delay: leaving ? 0.12 : 0, ease: EASE_IN_OUT }}
      >
        <motion.div
          className="absolute left-1/2 top-1/2 h-[120vmax] w-[120vmax] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(184,147,106,0.17) 0%, rgba(184,147,106,0.05) 28%, rgba(19,19,18,0) 55%)" }}
          initial={{ scale: 0.35, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 2.4, ease: EASE_OUT }}
        />
      </motion.div>

      <div className="relative flex flex-col items-center">
        <motion.div
          ref={markRef}
          style={{ width: SIZE, height: SIZE }}
          initial={false}
          animate={
            leaving && !reduced ? { x: target.x, y: target.y, scale: target.scale } : { x: 0, y: 0, scale: 1 }
          }
          transition={{ duration: reduced ? 0.4 : 0.88, ease: EASE_IN_OUT }}
        >
          <svg viewBox="0 0 64 64" width={SIZE} height={SIZE} fill="none" className="overflow-visible">
            <defs>
              <linearGradient id={gradientId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#f1dcc0" />
                <stop offset="0.45" stopColor="#c9a57c" />
                <stop offset="0.78" stopColor="#a47c52" />
                <stop offset="1" stopColor="#e3c8a4" />
              </linearGradient>
            </defs>
            {/* fine construction lines, drawn in sequence */}
            <motion.g initial={false} animate={{ opacity: locked ? 0 : 1 }} transition={{ duration: 0.6, ease: EASE_IN_OUT }}>
              {MARK_PATHS.map((d, i) => (
                <motion.path
                  key={d}
                  d={d}
                  stroke="#ecd3b0"
                  strokeWidth={0.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    pathLength: { duration: DRAW[i].duration, delay: DRAW[i].delay, ease: EASE_IN_OUT },
                    opacity: { duration: 0.2, delay: DRAW[i].delay },
                  }}
                />
              ))}
            </motion.g>
            {/* the finished mark, in bronze */}
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: locked ? 1 : 0 }}
              transition={{ duration: 0.75, ease: EASE_IN_OUT }}
            >
              {MARK_PATHS.map((d) => (
                <path key={d} d={d} stroke={`url(#${gradientId})`} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
              ))}
            </motion.g>
          </svg>
        </motion.div>

        <motion.div
          className="mt-9 flex flex-col items-center text-[#d9b98f]"
          initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
          animate={
            leaving
              ? { opacity: 0, y: -6, filter: "blur(6px)" }
              : locked
                ? { opacity: 1, y: 0, filter: "blur(0px)" }
                : { opacity: 0, y: 14, filter: "blur(8px)" }
          }
          transition={{ duration: leaving ? 0.35 : 0.9, delay: leaving ? 0 : 0.15, ease: EASE_OUT }}
        >
          <span className="font-display text-[clamp(1.5rem,3.2vw,2.1rem)] tracking-[0.34em]">
            <span className="font-light">TURN</span>
            <span className="font-semibold">OVER</span>
          </span>
          <span className="mt-5 font-display text-[0.68rem] font-medium tracking-[0.42em] text-[#8c7a63]">
            RENTAL INTELLIGENCE
          </span>
        </motion.div>
      </div>
    </div>
  );
}
