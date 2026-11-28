"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import { EASE_OUT } from "@/components/ui/reveal";
import { MAX_COMPARE } from "@/lib/store";
import { useMounted, usePrefersReducedMotion } from "@/lib/use-mounted";

type Props = {
  /** The properties queued for comparison, in the order they were picked. */
  items: ReadonlyArray<{ id: string; nickname: string }>;
  onClear: () => void;
};

/** "the Annex duplex" reads better in a tight list as "Annex duplex". */
const shortName = (nickname: string) => nickname.replace(/^the\s+/i, "");

/**
 * Floating pill that follows the visitor while properties are queued for a
 * side-by-side comparison. It stays centred and at most 600px wide, and it
 * only drops to the bottom edge on screens wide enough to clear the assistant
 * launcher in the bottom-right corner; below that it sits above the launcher's row.
 *
 * Rendered into <body> so `position: fixed` is always relative to the viewport,
 * whatever transforms the page above it is animating with.
 */
export function CompareTray({ items, onClear }: Props) {
  const mounted = useMounted();
  const reduce = usePrefersReducedMotion();
  if (!mounted) return null;

  const count = items.length;
  const names = items.map((item) => shortName(item.nickname));
  const ready = count >= 2;
  const href = `/crm/compare?ids=${items.map((item) => encodeURIComponent(item.id)).join(",")}`;
  const tally = `${count} of ${MAX_COMPARE}`;

  return createPortal(
    <>
      {/* Always present, so screen readers announce the first pick as well as later changes. */}
      <p className="sr-only" role="status">
        {count > 0
          ? `${tally} selected to compare: ${names.join(", ")}.${ready ? "" : " Add at least one more to compare."}`
          : ""}
      </p>

      <AnimatePresence>
        {count > 0 ? (
          <motion.div
            key="compare-tray"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: reduce ? 0.2 : 0.6, ease: EASE_OUT }}
            className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 xl:bottom-7"
          >
            <section
              aria-label="Compare selection"
              className="on-dark pointer-events-auto flex w-full max-w-[600px] flex-wrap items-center gap-x-2 gap-y-2.5 rounded-[26px] border border-white/10 bg-night/95 px-4 py-3 text-white shadow-float backdrop-blur-md sm:w-auto sm:min-w-[440px] sm:flex-nowrap sm:gap-x-3 sm:rounded-[32px] sm:py-2 sm:pl-6 sm:pr-2"
            >
              {/* Phones: the names take the first row. Wider screens: one row, label above the names. */}
              <div aria-hidden className="w-full min-w-0 sm:w-auto sm:flex-1">
                <p className="label hidden text-[0.6875rem] text-bronze-3 sm:block">Compare · {tally}</p>
                <p className="line-clamp-2 text-[0.8125rem] leading-[1.35] text-white/85 sm:mt-1.5" title={names.join(", ")}>
                  {names.join(" · ")}
                  {ready ? "" : " · add one more to compare"}
                </p>
              </div>
              <p aria-hidden className="label mr-auto text-[0.6875rem] text-bronze-3 sm:hidden">
                {tally}
              </p>

              {ready ? (
                <Link href={href} transitionTypes={["nav-forward"]} className="btn btn-metal btn-sm btn-pill flex-none">
                  Compare
                  <ArrowUpRight strokeWidth={1.8} aria-hidden />
                </Link>
              ) : (
                <span role="link" aria-disabled="true" className="btn btn-metal btn-sm btn-pill flex-none">
                  Compare
                  <ArrowUpRight strokeWidth={1.8} aria-hidden />
                </span>
              )}
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear compare selection"
                className="btn btn-icon btn-sm flex-none"
              >
                <X strokeWidth={1.8} aria-hidden />
              </button>
            </section>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>,
    document.body,
  );
}
