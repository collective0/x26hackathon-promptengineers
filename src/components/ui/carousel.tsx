"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Accessible name for the scrolling region. */
  label: string;
  className?: string;
};

/**
 * A horizontally scrolling row that bleeds off the right edge of the page.
 * Native scrolling and snapping do the work; the arrows are a convenience.
 */
export function Carousel({ children, label, className }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const start = el.scrollLeft <= 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure]);

  const step = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const amount = first ? first.offsetWidth + 28 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  return (
    <div className={className}>
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-7 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] pb-2"
      >
        {children}
      </div>
      <div className="mt-8 flex items-center gap-2.5">
        <button type="button" className="btn btn-icon" aria-label="Previous" disabled={edges.start} onClick={() => step(-1)}>
          <ChevronLeft strokeWidth={1.8} />
        </button>
        <button type="button" className="btn btn-icon" aria-label="Next" disabled={edges.end} onClick={() => step(1)}>
          <ChevronRight strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
