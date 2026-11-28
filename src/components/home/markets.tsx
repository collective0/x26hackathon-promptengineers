"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Building2, GraduationCap, TrainFront } from "lucide-react";
import { useMemo, useState } from "react";
import type { DemandAnchor, Property } from "@/contracts/property";
import { EASE_OUT, Reveal, Words } from "@/components/ui/reveal";
import { SayThis } from "@/components/ui/say-this";
import { DEMAND_ANCHORS, PROPERTIES } from "@/lib/data/properties";
import geo from "@/lib/data/toronto-dots.json";
import { STATUS_LABEL, TYPE_LABEL, haversineKm, km } from "@/lib/format";
import { crmHref } from "@/lib/links";

/**
 * The demand map: Toronto drawn as a field of dots (from the City's open
 * neighbourhood boundaries), the sample properties as pins, and arcs from the
 * selected property to the transit, campuses and employment nearest to it.
 */

const W = geo.width;
const H = geo.height;
const { lonMin, latMax, lat0, k } = geo.projection;
const COS = Math.cos((lat0 * Math.PI) / 180);
const DOTS = geo.dots as number[][];

const project = (lat: number, lng: number) => ({ x: (lng - lonMin) * COS * k, y: (latMax - lat) * k });

/** Index of the neighbourhood polygon a point falls in, via its nearest dot. */
function neighbourhoodIndex(x: number, y: number) {
  let best = -1;
  let bestD = Infinity;
  for (const [dx, dy, i] of DOTS) {
    const d = (dx - x) ** 2 + (dy - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

const PINS = PROPERTIES.map((p) => {
  const pos = project(p.lat, p.lng);
  return { property: p, ...pos, hood: neighbourhoodIndex(pos.x, pos.y) };
});

const ANCHORS = DEMAND_ANCHORS.map((a) => ({ anchor: a, ...project(a.lat, a.lng) }));

const dotsPath = (pick: (hood: number) => boolean) =>
  DOTS.filter((d) => pick(d[2]))
    .map((d) => `M${d[0]} ${d[1]}h0`)
    .join("");

const KIND_ICON = { transit: TrainFront, campus: GraduationCap, employment: Building2 } as const;
const KIND_LABEL = { transit: "Transit", campus: "Campus", employment: "Employment" } as const;

function nearestAnchors(p: Property, n: number) {
  return ANCHORS.map((a) => ({ ...a, km: haversineKm(p, a.anchor) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

/** A gentle arc between two points, bowed to one side. */
function arc(x1: number, y1: number, x2: number, y2: number) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const bow = 0.24;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${(mx - dy * bow).toFixed(1)} ${(my + dx * bow - Math.hypot(dx, dy) * 0.08).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

const pctX = (x: number) => `${(x / W) * 100}%`;
const pctY = (y: number) => `${(y / H) * 100}%`;

export function Markets() {
  const [activeId, setActiveId] = useState(PINS[0].property.id);
  const active = PINS.find((p) => p.property.id === activeId) ?? PINS[0];
  const near = useMemo(() => nearestAnchors(active.property, 3), [active]);
  const nearest = near[0];

  const basePath = useMemo(() => dotsPath((h) => h !== active.hood), [active.hood]);
  const hotPath = useMemo(() => dotsPath((h) => h === active.hood), [active.hood]);

  const bearing = (Math.atan2(nearest.x - active.x, -(nearest.y - active.y)) * 180) / Math.PI;
  const walkMin = Math.max(1, Math.round((nearest.km / 5) * 60));
  const origin = PINS[0];

  return (
    <section id="markets" className="overflow-hidden bg-mist py-[clamp(56px,6vw,84px)]">
      <div className="wrap grid items-center gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <Words
            className="h-section"
            lines={[{ text: "Every property," }, { text: "in its corner of the GTA.", bold: true }]}
          />
          <Reveal delay={0.2}>
            <p className="lead mt-6 max-w-[30rem]">
              Ten sample properties across the GTA, each measured against the transit, campuses and jobs around it.
              Ask about any of them by name.
            </p>
          </Reveal>

          <Reveal delay={0.3} className="mt-9">
            <Link
              href={crmHref("/planner")}
              className="group relative block aspect-[4/3] max-w-[400px] overflow-hidden rounded-card bg-night"
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={active.property.id}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.06, filter: "blur(10px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(8px)" }}
                  transition={{ duration: 0.9, ease: EASE_OUT }}
                >
                  <Image
                    src={active.property.photo}
                    alt={`${TYPE_LABEL[active.property.type]} in ${active.property.neighbourhood} (illustrative photo)`}
                    fill
                    sizes="(min-width: 1024px) 34vw, 92vw"
                    className="object-cover transition-transform duration-[1400ms] ease-out-soft group-hover:scale-[1.04]"
                  />
                </motion.div>
              </AnimatePresence>
              <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_45%,rgba(0,0,0,0.72)_100%)]" />
              <span className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4 text-white">
                <span>
                  <span className="block font-display text-[1.6rem] font-normal leading-tight">{active.property.neighbourhood}</span>
                  <span className="mt-1 block text-[0.95rem] text-white/85">
                    {TYPE_LABEL[active.property.type]} · {STATUS_LABEL[active.property.status]}
                  </span>
                </span>
                <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-white text-ink transition-transform duration-700 ease-out-soft group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </span>
              </span>
            </Link>
          </Reveal>

          <Reveal delay={0.35} className="mt-6">
            <SayThis phrase="How far is the Annex duplex from the subway?" />
          </Reveal>
          <Reveal delay={0.4} className="mt-4">
            <div className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Choose a property">
              {PINS.map(({ property }) => (
                <button
                  key={property.id}
                  type="button"
                  className="chip h-9 flex-none px-3.5 text-[0.8125rem]"
                  aria-pressed={property.id === activeId}
                  onClick={() => setActiveId(property.id)}
                >
                  {property.neighbourhood}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <div>
          <motion.div
            className="relative mx-auto w-full max-w-[620px]"
            style={{ aspectRatio: `${W} / ${H}` }}
            initial={{ clipPath: `circle(9% at ${pctX(origin.x)} ${pctY(origin.y)})`, opacity: 0.6 }}
            whileInView={{ clipPath: `circle(150% at ${pctX(origin.x)} ${pctY(origin.y)})`, opacity: 1 }}
            viewport={{ once: true, margin: "0px 0px -22% 0px" }}
            transition={{ duration: 2.1, ease: EASE_OUT }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label="Dotted map of Toronto showing the sample properties and nearby transit, campuses and employment">
              <path d={basePath} stroke="#1f1e1c" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" fill="none" />
              <motion.path
                key={`hot-${active.hood}`}
                d={hotPath}
                stroke="#8f6a43"
                strokeWidth={6.5}
                strokeLinecap="round"
                fill="none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, ease: EASE_OUT }}
              />
              <text x={W * 0.56} y={H * 0.93} textAnchor="middle" fontSize="13" letterSpacing="5" fill="#8a857c" fontFamily="var(--font-montserrat)" fontWeight={500}>
                LAKE ONTARIO
              </text>

              {near.map((a, i) => (
                <motion.path
                  key={`${active.property.id}-${a.anchor.id}`}
                  d={arc(active.x, active.y, a.x, a.y)}
                  stroke="#b8936a"
                  strokeWidth={i === 0 ? 1.6 : 1.1}
                  strokeOpacity={i === 0 ? 0.95 : 0.5}
                  fill="none"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 1.25, delay: 0.1 + i * 0.16, ease: [0.65, 0, 0.35, 1] }}
                />
              ))}

              {ANCHORS.map((a) => {
                const on = near.some((n) => n.anchor.id === a.anchor.id);
                return (
                  <g key={a.anchor.id} opacity={on ? 1 : 0.4}>
                    <circle cx={a.x} cy={a.y} r={on ? 6.5 : 5} fill="#f4f4f3" stroke="#8f6a43" strokeWidth={1.6} />
                    <circle cx={a.x} cy={a.y} r={1.8} fill="#8f6a43" />
                  </g>
                );
              })}
            </svg>

            {/* anchor labels */}
            {near.slice(0, 1).map((a) => (
              <motion.span
                key={`label-${active.property.id}-${a.anchor.id}`}
                className="label pointer-events-none absolute whitespace-nowrap text-[0.62rem] text-bronze"
                style={{ left: pctX(a.x), top: pctY(a.y), transform: "translate(11px, -50%)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.7 }}
              >
                {a.anchor.short}
              </motion.span>
            ))}

            {/* property pins */}
            {PINS.map((pin) => {
              const on = pin.property.id === activeId;
              return (
                <button
                  key={pin.property.id}
                  type="button"
                  onClick={() => setActiveId(pin.property.id)}
                  onMouseEnter={() => setActiveId(pin.property.id)}
                  aria-pressed={on}
                  aria-label={`${pin.property.neighbourhood}: ${TYPE_LABEL[pin.property.type]}`}
                  className="group absolute z-10 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                  style={{ left: pctX(pin.x), top: pctY(pin.y), zIndex: on ? 20 : 10 }}
                >
                  {on ? <span className="absolute h-4 w-4 animate-pulse-ring rounded-full bg-bronze-2/70" /> : null}
                  <span
                    className={`relative block rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.25)] transition-all duration-500 ease-out-soft ${
                      on ? "h-[15px] w-[15px] bg-ink" : "h-3 w-3 bg-bronze-2 group-hover:scale-125"
                    }`}
                  />
                  <span
                    className={`label pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-[7px] text-[0.66rem] shadow-[0_2px_10px_rgba(0,0,0,0.1)] transition-all duration-500 ease-out-soft ${
                      on ? "bg-ink text-white opacity-100" : "bg-white text-ink opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    }`}
                  >
                    {pin.property.neighbourhood}
                  </span>
                </button>
              );
            })}
          </motion.div>

          <Reveal delay={0.25} className="mt-8 flex flex-col items-center gap-6 sm:flex-row sm:justify-center sm:gap-9">
            <div className="relative grid h-[92px] w-[92px] flex-none place-items-center rounded-full bg-white shadow-card" aria-hidden>
              <span className="absolute inset-[7px] rounded-full border border-line" />
              <motion.span
                className="absolute h-[62px] w-[10px]"
                animate={{ rotate: bearing }}
                transition={{ type: "spring", stiffness: 60, damping: 13 }}
              >
                <span className="absolute left-1/2 top-0 h-1/2 w-[3px] -translate-x-1/2 rounded-full bg-[linear-gradient(180deg,#a47c52,#e3c8a4)]" />
                <span className="absolute bottom-0 left-1/2 h-1/2 w-[3px] -translate-x-1/2 rounded-full bg-ink/80" />
              </motion.span>
              <span className="relative h-2.5 w-2.5 rounded-full border-2 border-white bg-bronze" />
            </div>
            <div className="text-center sm:text-left" aria-live="polite">
              <p className="label flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.78rem] text-mute sm:justify-start">
                {active.property.neighbourhood}
                <span aria-hidden>→</span>
                {nearest.anchor.short}
              </p>
              <p className="figure mt-2 text-[2.1rem] font-light leading-none text-ink">{km(nearest.km)}</p>
              <p className="mt-2 text-mute">About {walkMin} min on foot, est. · straight-line distance</p>
            </div>
            <ul className="flex flex-col gap-2.5 border-line sm:border-l sm:pl-9">
              {near.map((a) => {
                const Icon = KIND_ICON[a.anchor.kind as DemandAnchor["kind"]];
                return (
                  <li key={a.anchor.id} className="flex items-center gap-3 text-[0.9rem] text-ink-2">
                    <Icon className="h-4 w-4 flex-none text-bronze" strokeWidth={1.8} aria-hidden />
                    <span>
                      {a.anchor.short} <span className="text-soft">· {KIND_LABEL[a.anchor.kind]} · {km(a.km)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Reveal>
          <p className="note mt-7 text-center">
            Map drawn from City of Toronto neighbourhood boundaries (Open Government Licence – Toronto). Pins mark approximate locations of sample properties.
          </p>
        </div>
      </div>
    </section>
  );
}
