import { ChartNoAxesColumn } from "lucide-react";
import type { Property } from "@/contracts/property";
import { Reveal } from "@/components/ui/reveal";
import { ConfidenceDots, SourceNote } from "@/components/ui/source-note";
import { mid } from "@/lib/finance";
import { cad, cadRange, km, num, shortDate } from "@/lib/format";
import { SectionHead } from "./section-head";
import { TrackingToggle } from "./tracking-toggle";

const DOT = "absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-white";
const TH = "label whitespace-nowrap px-4 py-4 text-[0.7rem] text-mute first:pl-5 last:pr-5";
const TD = "whitespace-nowrap px-4 py-4 text-right tabular-nums text-ink-2 last:pr-5";

/** Rent estimate: the range as a bar, the comparables behind it as dots and as a table. */
export function RentSection({ property: p }: { property: Property }) {
  const { range, comparables, confidence } = p.rent;
  const midpoint = mid(range);

  // The estimate always sits in the middle of the axis, so its three labels never collide.
  const span = Math.max(range.high - range.low, range.high * 0.02, 50);
  const lo = range.low - span * 0.3;
  const hi = range.high + span * 0.3;
  const at = (v: number) => Math.min(Math.max(((v - lo) / (hi - lo)) * 100, 1.5), 98.5);
  const onAxis = (v: number) => v >= lo && v <= hi;

  // Listings for a single unit or room cannot share an axis with a whole-property estimate.
  const sameScale = comparables.some((c) => onAxis(c.rent));
  const rents = comparables.map((c) => c.rent);
  const compLow = Math.min(...rents);
  const compHigh = Math.max(...rents);
  const compAt = (v: number) => 3 + ((v - compLow) / Math.max(compHigh - compLow, 1)) * 94;

  const ticks = [
    { value: range.low, label: "Low" },
    { value: midpoint, label: "Midpoint" },
    { value: range.high, label: "High" },
  ];

  const summary = [
    `Estimated rent ${cad(range.low)} to ${cad(range.high)} a month, midpoint ${cad(midpoint)}.`,
    p.currentRent ? `Collected today: ${cad(p.currentRent)}.` : "",
    comparables.length
      ? `${comparables.length} comparable listings ask ${cad(compLow)} to ${cad(compHigh)} a month.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section id="rent" aria-labelledby="rent-title">
      <SectionHead
        id="rent-title"
        icon={<ChartNoAxesColumn strokeWidth={1.8} aria-hidden />}
        eyebrow="Rent estimate"
        title={
          <>
            What nearby listings say <b>it could rent for</b>
          </>
        }
      >
        A range built from comparable listings, not a promise. The midpoint is only a reference for the
        calculations below.
      </SectionHead>

      <Reveal delay={0.1} className="card mt-8 p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div>
            <p className="note">Estimated rent per month{p.units > 1 ? `, all ${p.units} units` : ""}</p>
            <p className="figure mt-1 text-[clamp(1.7rem,3vw,2.3rem)] leading-tight text-ink">{cadRange(range, 50)}</p>
            <p className="note mt-2 flex items-center gap-2">
              <ConfidenceDots level={confidence} />
              {confidence.charAt(0).toUpperCase() + confidence.slice(1)} confidence
            </p>
          </div>
          <TrackingToggle propertyId={p.id} />
        </div>

        <div role="img" aria-label={summary} className={`relative mx-1 mb-[72px] ${p.currentRent ? "mt-[92px]" : "mt-10"}`}>
          <div className="relative h-3 rounded-full bg-mist">
            <div
              className="absolute inset-y-0 rounded-full [background-image:var(--metal-deep)]"
              style={{ left: `${at(range.low)}%`, width: `${at(range.high) - at(range.low)}%` }}
            />
            {ticks.map((t) => (
              <span
                key={t.label}
                className="absolute top-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-ink/60"
                style={{ left: `${at(t.value)}%` }}
              />
            ))}
            {sameScale
              ? comparables.map((c) => (
                  <span
                    key={c.id}
                    title={`${c.label}: ${cad(c.rent)} a month`}
                    className={`${DOT} ${onAxis(c.rent) ? "" : "border-dashed opacity-60"}`}
                    style={{ left: `${at(c.rent)}%` }}
                  />
                ))
              : null}
            {p.currentRent ? (
              <>
                <span
                  className="absolute bottom-1/2 h-10 w-0.5 -translate-x-1/2 bg-ink"
                  style={{ left: `${at(p.currentRent)}%` }}
                />
                <span
                  className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-2 ring-white"
                  style={{ left: `${at(p.currentRent)}%` }}
                />
              </>
            ) : null}
          </div>

          {p.currentRent ? (
            <div
              className="absolute bottom-full mb-9 w-32 text-center"
              style={{ left: `clamp(0px, calc(${at(p.currentRent)}% - 4rem), calc(100% - 8rem))` }}
            >
              <p className="figure text-[1.05rem] leading-none text-ink">{cad(p.currentRent)}</p>
              <p className="note mt-1.5 leading-none">Collected today</p>
            </div>
          ) : null}

          {ticks.map((t) => (
            <div
              key={t.label}
              className="absolute top-full mt-5 w-24 -translate-x-1/2 text-center"
              style={{ left: `${at(t.value)}%` }}
            >
              <p className="figure text-[1.05rem] leading-none text-ink">{cad(t.value)}</p>
              <p className="note mt-1.5 leading-none">{t.label}</p>
            </div>
          ))}
        </div>

        <ul className="note flex flex-wrap gap-x-6 gap-y-2">
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-2 w-6 rounded-full [background-image:var(--metal-deep)]" />
            Estimated range
          </li>
          {p.currentRent ? (
            <li className="flex items-center gap-2">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-ink" />
              Collected today
            </li>
          ) : null}
          {sameScale ? (
            <li className="flex items-center gap-2">
              <span aria-hidden className="h-3 w-3 rounded-full border-2 border-ink bg-white" />
              Comparable listing, asking rent
            </li>
          ) : null}
        </ul>

        {!sameScale && comparables.length ? (
          <div className="mt-8 border-t border-line pt-6">
            <p className="label text-[0.72rem] text-mute">Comparable listings, on their own scale</p>
            <p className="note mt-3 max-w-[40rem]">
              Each listing below is for one unit or room, not the whole property, so it cannot sit on the bar above.
              The estimate combines them across the property.
            </p>
            <div aria-hidden className="relative mx-1 mt-7 h-px bg-line">
              {comparables.map((c) => (
                <span
                  key={c.id}
                  title={`${c.label}: ${cad(c.rent)} a month`}
                  className={DOT}
                  style={{ left: `${compAt(c.rent)}%` }}
                />
              ))}
            </div>
            <div className="mt-4 flex justify-between gap-4">
              <p>
                <span className="figure block text-[1.05rem] leading-none text-ink">{cad(compLow)}</span>
                <span className="note mt-1.5 block leading-none">Lowest asking</span>
              </p>
              <p className="text-right">
                <span className="figure block text-[1.05rem] leading-none text-ink">{cad(compHigh)}</span>
                <span className="note mt-1.5 block leading-none">Highest asking</span>
              </p>
            </div>
          </div>
        ) : null}
      </Reveal>

      {comparables.length ? (
        <Reveal delay={0.1} className="mt-6">
          <div
            role="region"
            aria-label="Comparable listings, scroll sideways for more columns"
            tabIndex={0}
            className="overflow-x-auto rounded-card border border-line"
          >
            <table className="w-full min-w-max border-collapse text-left text-[0.92rem]">
              <caption className="sr-only">Comparable listings used for the rent estimate</caption>
              <thead>
                <tr className="bg-mist">
                  <th scope="col" className={TH}>
                    Listing
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Beds
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Baths
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Sq ft
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Asking rent
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Distance
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Listed
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparables.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <th scope="row" className="whitespace-nowrap py-4 pl-5 pr-4 text-left font-normal text-ink">
                      {c.label}
                    </th>
                    <td className={TD}>{c.beds}</td>
                    <td className={TD}>{c.baths}</td>
                    <td className={TD}>{num(c.sqft)}</td>
                    <td className={`${TD} figure text-ink`}>{cad(c.rent)}</td>
                    <td className={TD}>{km(c.distanceKm)}</td>
                    <td className={TD}>{shortDate(c.listedOn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      ) : null}

      <SourceNote
        className="mt-4"
        source={{ ...p.source, date: p.rent.asOf }}
        confidence={confidence}
        disclaimer
      />
      <p className="note mt-1.5">Asking rents are what was advertised, not what a tenant agreed to pay.</p>
    </section>
  );
}
