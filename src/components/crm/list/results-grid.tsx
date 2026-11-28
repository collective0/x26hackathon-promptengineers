"use client";

import { motion } from "motion/react";
import { Check, Heart, RotateCcw, SearchX, ShieldAlert, ShieldCheck } from "lucide-react";
import type { PipelineStatus, Property } from "@/contracts/property";
import { PropertyCard } from "@/components/ui/property-card";
import { EASE_OUT } from "@/components/ui/reveal";
import { STATUS_LABEL } from "@/lib/format";
import { MAX_COMPARE } from "@/lib/store";
import { useMounted, usePrefersReducedMotion } from "@/lib/use-mounted";
import { CardGridSkeleton, GRID_CLASS } from "./list-skeleton";

type Props = {
  /** The filtered, sorted list to show. */
  properties: Property[];
  /**
   * Changes whenever the view, strategy, neighbourhood or sort changes. The list
   * is rebuilt on each change, so the new set of cards arrives together.
   */
  listKey: string;
  /** Size of the whole dataset, for the empty message. */
  total: number;
  /** True while the saved list cannot be known yet (before the browser store is read). */
  loading: boolean;
  /** Which empty message fits: nothing saved yet, or filters that match nothing. */
  emptyReason: "saved" | "filters";
  compareIds: readonly string[];
  onToggleCompare: (id: string) => void;
  onReset: () => void;
};

/** The results: property cards with a compare toggle, or a clear reason why there are none. */
export function ResultsGrid({
  properties,
  listKey,
  total,
  loading,
  emptyReason,
  compareIds,
  onToggleCompare,
  onReset,
}: Props) {
  const mounted = useMounted();
  const reduce = usePrefersReducedMotion();

  if (loading) return <CardGridSkeleton cards={3} />;
  if (properties.length === 0) return <EmptyState reason={emptyReason} total={total} onReset={onReset} />;

  const compareFull = compareIds.length >= MAX_COMPARE;

  // Cards that are part of the page as it loads are shown as they are. Cards
  // brought in later, by a filter or a search, fade up one after another.
  // Removed cards simply leave: nothing lingers in the page while an exit
  // animation runs, which keeps the grid correct when Next hides and restores
  // this page around a visit to another one.
  const enter = !mounted ? false : reduce ? { opacity: 0 } : { opacity: 0, y: 18 };
  const shown = reduce ? { opacity: 1 } : { opacity: 1, y: 0 };

  return (
    <ul key={listKey} className={GRID_CLASS}>
      {properties.map((p, i) => (
        <motion.li
          key={p.id}
          initial={enter}
          animate={shown}
          transition={
            reduce ? { duration: 0.2 } : { duration: 0.7, ease: EASE_OUT, delay: mounted ? Math.min(i, 8) * 0.045 : 0 }
          }
          className="flex min-w-0 flex-col"
        >
          <PropertyCard property={p} className="flex-1" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <CompareToggle
              nickname={p.nickname}
              selected={compareIds.includes(p.id)}
              full={compareFull}
              onToggle={() => onToggleCompare(p.id)}
            />
            {p.strategy === "lease-sublet" ? (
              <ConsentTag verified={p.headLease?.permission === "verified"} />
            ) : (
              <StatusNote status={p.status} />
            )}
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

type CompareToggleProps = {
  nickname: string;
  selected: boolean;
  /** True when the compare tray already holds the maximum. */
  full: boolean;
  onToggle: () => void;
};

function CompareToggle({ nickname, selected, full, onToggle }: CompareToggleProps) {
  const blocked = full && !selected;
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={blocked || undefined}
      aria-label={blocked ? `Compare ${nickname} (limit of ${MAX_COMPARE} reached)` : `Compare ${nickname}`}
      title={blocked ? `You can compare up to ${MAX_COMPARE} properties. Remove one to add this.` : undefined}
      onClick={blocked ? undefined : onToggle}
      className={`group/compare label -ml-1 inline-flex h-9 items-center gap-2.5 rounded-full px-1 text-[0.75rem] transition-colors duration-500 ${
        blocked ? "cursor-not-allowed text-soft" : selected ? "text-ink" : "text-ink-2 hover:text-ink"
      }`}
    >
      <span
        aria-hidden
        className={`grid h-5 w-5 flex-none place-items-center rounded-[6px] border transition-colors duration-500 ${
          selected
            ? "border-ink bg-ink text-white"
            : blocked
              ? "border-line bg-mist text-transparent"
              : "border-[#cfc9be] bg-white text-transparent group-hover/compare:border-ink"
        }`}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
      </span>
      Compare
      {blocked ? <span className="font-medium normal-case tracking-normal">(max {MAX_COMPARE})</span> : null}
    </button>
  );
}

function ConsentTag({ verified }: { verified: boolean }) {
  const Icon = verified ? ShieldCheck : ShieldAlert;
  return (
    <span className={`tag h-[26px] px-2.5 text-[0.6875rem] tracking-[0.1em] ${verified ? "tag-good" : "tag-warn"}`}>
      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
      {verified ? "Consent verified" : "Consent not verified"}
    </span>
  );
}

const STATUS_DOT: Record<PipelineStatus, string> = {
  owned: "bg-good",
  analyzing: "bg-bronze-2",
  watching: "bg-soft",
};

function StatusNote({ status }: { status: PipelineStatus }) {
  return (
    <span className="note inline-flex items-center gap-2 text-mute">
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

type EmptyStateProps = {
  reason: "saved" | "filters";
  total: number;
  onReset: () => void;
};

function EmptyState({ reason, total, onReset }: EmptyStateProps) {
  const saved = reason === "saved";
  const Icon = saved ? Heart : SearchX;
  return (
    <div className="rounded-panel bg-mist px-6 py-[clamp(56px,8vw,104px)] text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-bronze shadow-card">
        <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
      </span>
      <h3 className="h-card mx-auto mt-6 max-w-[26rem] text-[1.35rem] text-ink">
        {saved ? "Nothing saved yet" : "No properties match these filters"}
      </h3>
      <p className="mx-auto mt-3 max-w-[30rem] text-mute">
        {saved
          ? "Tap the heart on any property to keep it here. Saved properties are remembered in this browser only."
          : `Try another view, clear the search or choose a different neighbourhood. The sample dataset holds ${total} Toronto properties.`}
      </p>
      <button type="button" onClick={onReset} className="btn btn-metal mt-8">
        <RotateCcw strokeWidth={1.8} aria-hidden />
        Reset filters
      </button>
    </div>
  );
}
