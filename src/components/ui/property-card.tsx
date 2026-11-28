import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { Property } from "@/contracts/property";
import { DEFAULT_ASSUMPTIONS, cashFlowRange } from "@/lib/finance";
import { STRATEGY_LABEL, TYPE_LABEL, cad, cadCompactSignedRange, cadRange } from "@/lib/format";
import { crmHref } from "@/lib/links";
import { SaveButton } from "./save-button";

type Props = {
  property: Property;
  /** Hint for next/image; override when the card is wider than a third of the viewport. */
  sizes?: string;
  /** Preload the photo; use for cards visible without scrolling. */
  preload?: boolean;
  className?: string;
};

/**
 * The property card used on the home page carousel and across the CRM.
 * The photo is a shared element: it morphs into the hero of the detail page.
 */
export function PropertyCard({ property: p, sizes, preload, className }: Props) {
  const flow = cashFlowRange(p, DEFAULT_ASSUMPTIONS);
  const flowTone = flow.high < 0 ? "text-bad" : flow.low < 0 ? "text-warn" : "text-good";
  const href = crmHref("/planner");

  return (
    <article className={`group relative flex flex-col ${className ?? ""}`}>
      <div className="relative">
        <Link href={href} prefetch transitionTypes={["nav-forward"]} className="block rounded-card" aria-label={p.title}>
          <ViewTransition name={`photo-${p.id}`} share="morph" default="none">
            <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-mist">
              <Image
                src={p.photo}
                alt={`${TYPE_LABEL[p.type]} in ${p.neighbourhood} (illustrative photo)`}
                fill
                preload={preload}
                sizes={sizes ?? "(min-width: 1280px) 30vw, (min-width: 768px) 46vw, 92vw"}
                className="object-cover transition-transform duration-[1400ms] ease-out-soft group-hover:scale-[1.045]"
              />
            </div>
          </ViewTransition>
        </Link>
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
          <span className="tag">{TYPE_LABEL[p.type]}</span>
          {p.status === "owned" ? <span className="tag tag-ink">In portfolio</span> : null}
          {p.strategy === "lease-sublet" ? <span className="tag tag-sand">Sublet</span> : null}
        </div>
        <SaveButton propertyId={p.id} label={p.nickname} className="absolute right-3.5 top-3.5" />
      </div>

      <Link href={href} transitionTypes={["nav-forward"]} className="mt-5 flex flex-1 flex-col rounded-lg" tabIndex={-1} aria-hidden>
        <p className="eyebrow text-[0.75rem]">
          <MapPin strokeWidth={1.8} />
          {p.neighbourhood} · {p.city}
        </p>
        <h3 className="h-card mt-3 min-h-[3.2rem] text-ink">{p.title}</h3>

        <dl className="mt-4 grid grid-cols-[auto_auto_1fr] border-y border-line py-4 text-ink">
          <div className="pr-4">
            <dd className="figure text-[1.05rem]">{cadRange(p.rent.range, 50)}</dd>
            <dt className="note mt-0.5">Est. rent / mo</dt>
          </div>
          <div className="border-l border-line px-4">
            <dd className={`figure whitespace-nowrap text-[1.05rem] ${flowTone}`}>{cadCompactSignedRange(flow, 10)}</dd>
            <dt className="note mt-0.5">Est. cash flow / mo</dt>
          </div>
          <div className="border-l border-line pl-4">
            <dd className="figure text-[1.05rem]">{p.beds}</dd>
            <dt className="note mt-0.5">Beds</dt>
          </div>
        </dl>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="figure text-[1.5rem] leading-tight">
              {p.price ? cad(p.price) : p.headLease ? `${cad(p.headLease.monthlyRent)} / mo` : "–"}
            </p>
            <p className="note">{p.price ? STRATEGY_LABEL[p.strategy] : "Head-lease rent"}</p>
          </div>
          <span className="btn btn-orb h-11 w-11 transition-transform duration-700 ease-out-soft group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight strokeWidth={1.8} />
          </span>
        </div>
      </Link>
    </article>
  );
}

/** Placeholder with the same footprint as a property card. */
export function PropertyCardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      <div className="skeleton aspect-[4/3] rounded-card" />
      <div className="skeleton mt-5 h-3 w-40" />
      <div className="skeleton mt-4 h-5 w-full" />
      <div className="skeleton mt-2 h-5 w-2/3" />
      <div className="mt-4 grid grid-cols-3 gap-4 border-y border-line py-4">
        <div className="skeleton h-9" />
        <div className="skeleton h-9" />
        <div className="skeleton h-9" />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="skeleton h-8 w-36" />
        <div className="skeleton h-11 w-11 rounded-full" />
      </div>
    </div>
  );
}
