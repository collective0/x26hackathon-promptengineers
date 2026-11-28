import Image from "next/image";
import { ViewTransition } from "react";
import { Bath, BedDouble, Building2, CalendarDays, MapPin, Scaling, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Property } from "@/contracts/property";
import { Breadcrumb } from "@/components/ui/page-hero";
import { Reveal, Words } from "@/components/ui/reveal";
import { STRATEGY_LABEL, TYPE_LABEL, cad, num } from "@/lib/format";
import { HeroActions } from "./hero-actions";

const TAG = "tag tag-outline max-sm:h-[34px] max-sm:px-3.5 max-sm:text-[0.72rem]";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Dark photographic hero. The photo is a shared element with the property
 * cards, so the thumbnail morphs into this image on navigation.
 */
export function DetailHero({ property: p }: { property: Property }) {
  const owned = p.status === "owned";
  const lease = p.strategy === "lease-sublet" ? p.headLease : undefined;

  const price = lease
    ? {
        main: cad(lease.monthlyRent),
        unit: "/ mo",
        sub: `${lease.termMonths}-month head lease`,
        caption: "Head-lease rent · sample data",
      }
    : p.price
      ? {
          main: cad(p.price),
          unit: "",
          sub: `${cad(p.price / Math.max(p.sqft, 1))} / sq ft`,
          caption: owned ? "Value estimate · sample data" : "Purchase price · sample data",
        }
      : null;

  const specs = [
    { icon: Scaling, text: `${num(p.sqft)} sq ft` },
    { icon: BedDouble, text: plural(p.beds, "bedroom", "bedrooms") },
    { icon: Bath, text: plural(p.baths, "bathroom", "bathrooms") },
    { icon: Building2, text: plural(p.units, "unit", "units") },
    { icon: CalendarDays, text: `Built ${p.yearBuilt}` },
  ];

  return (
    <section className="on-dark relative isolate flex min-h-[min(100svh,940px)] overflow-hidden bg-night text-white">
      <ViewTransition name={`photo-${p.id}`} share="morph" default="none">
        <div className="absolute inset-0">
          <Image
            src={p.photo}
            alt={`${TYPE_LABEL[p.type]} in ${p.neighbourhood} (illustrative photo)`}
            fill
            preload
            sizes="100vw"
            className="object-cover"
          />
        </div>
      </ViewTransition>
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,14,13,0.76)_0%,rgba(15,14,13,0.44)_30%,rgba(15,14,13,0.6)_62%,rgba(15,14,13,0.9)_100%)]"
      />

      <div className="wrap relative flex w-full flex-col justify-end pb-[clamp(28px,4vw,48px)] pt-[128px] md:pt-[176px]">
        <Reveal y={12}>
          <Breadcrumb crumbs={[{ label: "Home", href: "/" }, { label: "CRM", href: "/crm" }, { label: p.neighbourhood }]} />
        </Reveal>

        <Reveal y={12} delay={0.05} className="mt-5 flex flex-wrap gap-2">
          <span className={TAG}>{TYPE_LABEL[p.type]}</span>
          <span className={TAG}>{STRATEGY_LABEL[p.strategy]}</span>
          {owned ? <span className={TAG}>In my portfolio</span> : null}
          {lease ? (
            <span className={TAG}>
              {lease.permission === "verified" ? (
                <ShieldCheck className="h-4 w-4 text-bronze-3" strokeWidth={1.8} aria-hidden />
              ) : (
                <ShieldAlert className="h-4 w-4 text-bronze-3" strokeWidth={1.8} aria-hidden />
              )}
              {lease.permission === "verified" ? "Consent verified" : "Consent not verified"}
            </span>
          ) : null}
        </Reveal>

        <div className="mt-6 grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <Words as="h1" lines={[{ text: p.title }]} className="h-page max-w-[18ch] text-balance" delay={0.1} />
            <Reveal delay={0.35}>
              <p className="mt-6 flex items-start gap-3 text-[clamp(1rem,1.25vw,1.15rem)] leading-snug text-white/90">
                <MapPin className="mt-0.5 h-5 w-5 flex-none text-bronze-3" strokeWidth={1.6} aria-hidden />
                <span>
                  {p.locationLabel} · {p.city}
                  <span className="sr-only"> (approximate location)</span>
                </span>
              </p>
            </Reveal>
          </div>

          {price ? (
            <Reveal delay={0.4} className="lg:text-right">
              <p className="figure text-[clamp(2.1rem,3.6vw,3.3rem)] font-light leading-none">
                {price.main}
                {price.unit ? <span className="ml-2 text-[0.45em] font-normal text-white/80">{price.unit}</span> : null}
              </p>
              <p className="mt-3 text-[1.02rem] text-white/85">{price.sub}</p>
              <p className="mt-1 text-[0.8125rem] text-white/60">{price.caption}</p>
            </Reveal>
          ) : null}
        </div>

        <div aria-hidden className="mt-8 h-px bg-white/25" />

        <Reveal delay={0.5} className="mt-6 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[1.02rem] text-white/95">
            {specs.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5">
                <Icon className="h-5 w-5 flex-none text-bronze-3" strokeWidth={1.5} aria-hidden />
                {text}
              </li>
            ))}
          </ul>
          <HeroActions propertyId={p.id} nickname={p.nickname} />
        </Reveal>
      </div>
    </section>
  );
}
