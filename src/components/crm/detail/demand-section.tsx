import { BriefcaseBusiness, Compass, GraduationCap, TrainFront } from "lucide-react";
import type { DemandAnchor, DemandAnchorKind, Property } from "@/contracts/property";
import { Reveal } from "@/components/ui/reveal";
import { SourceNote } from "@/components/ui/source-note";
import { haversineKm, km, pct } from "@/lib/format";
import { SectionHead } from "./section-head";

const KIND: Record<DemandAnchorKind, { label: string; icon: typeof TrainFront }> = {
  transit: { label: "Transit", icon: TrainFront },
  campus: { label: "Campus", icon: GraduationCap },
  employment: { label: "Employment", icon: BriefcaseBusiness },
};

const WALK_KMH = 5;

function walkTime(distanceKm: number) {
  const minutes = Math.max(Math.round((distanceKm / WALK_KMH) * 60), 1);
  return minutes < 90 ? `${minutes} min` : `${(minutes / 60).toFixed(1)} h`;
}

/** What the surrounding market looks like. Describes the area, never a person. */
export function DemandSection({ property: p, anchors }: { property: Property; anchors: DemandAnchor[] }) {
  const nearest = anchors
    .map((a) => ({ ...a, distance: haversineKm(p, a) }))
    .sort((x, y) => x.distance - y.distance)
    .slice(0, 4);

  return (
    <section id="demand" aria-labelledby="demand-title">
      <SectionHead
        id="demand-title"
        icon={<Compass strokeWidth={1.8} aria-hidden />}
        eyebrow="Local demand"
        title={
          <>
            The market <b>around the property</b>
          </>
        }
      >
        {p.demand.notes}
      </SectionHead>

      <Reveal delay={0.1} className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="card p-6">
          <p className="note">Zone vacancy rate</p>
          <p className="figure mt-2 text-[2.2rem] leading-none text-ink">{pct(p.demand.vacancyPct)}</p>
          <p className="note mt-3">Share of rental homes in the zone sitting empty. Lower usually means a faster lease-up.</p>
        </div>
        <div className="card p-6">
          <p className="note">Walk to transit</p>
          <p className="figure mt-2 text-[2.2rem] leading-none text-ink">
            {p.demand.walkToTransitMin} <span className="text-[0.5em] font-normal text-mute">min</span>
          </p>
          <p className="note mt-3">To the nearest frequent stop or station from the approximate location.</p>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="mt-4">
        <h3 className="sr-only">Nearest demand anchors</h3>
        <ul className="grid gap-4 sm:grid-cols-2">
          {nearest.map((a) => {
            const Icon = KIND[a.kind].icon;
            return (
              <li key={a.id} className="card flex items-start gap-4 p-5">
                <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-sand text-bronze">
                  <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="label text-[0.68rem] text-bronze">{KIND[a.kind].label}</p>
                  <p className="mt-2 text-[1rem] leading-snug text-ink">{a.name}</p>
                  <p className="note mt-1.5">
                    {km(a.distance)} in a straight line · est. {walkTime(a.distance)} walk
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Reveal>

      <p className="mt-6 max-w-[44rem] text-[0.95rem] text-mute">
        These describe the market around the property. They are never used to judge an applicant.
      </p>
      <SourceNote className="mt-3" source={p.source} />
      <p className="note mt-1.5">Walking times are est. at {WALK_KMH} km/h over the straight-line distance; real routes are longer.</p>
    </section>
  );
}
