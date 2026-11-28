import Link from "next/link";
import { Suspense, ViewTransition } from "react";
import { ArrowUpRight } from "lucide-react";
import { Carousel } from "@/components/ui/carousel";
import { PropertyCard, PropertyCardSkeleton } from "@/components/ui/property-card";
import { Reveal, Words } from "@/components/ui/reveal";
import { SourceNote } from "@/components/ui/source-note";
import { SAMPLE_SOURCE, getProperties } from "@/lib/data";

const CARD = "w-[min(82vw,380px)] flex-none snap-start";

export function Featured() {
  return (
    <section className="section overflow-hidden bg-white">
      <div className="wrap">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Words className="h-section" lines={[{ text: "Featured" }, { text: "opportunities", bold: true }]} />
            <Reveal delay={0.15}>
              <p className="lead mt-4">
                Your portfolio first, then what you are watching. Rent and cash flow are shown as ranges.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <Link href="/crm" className="link-arrow">
              All properties
              <span className="btn btn-orb">
                <ArrowUpRight strokeWidth={1.8} />
              </span>
            </Link>
          </Reveal>
        </div>

        <div className="mt-12">
          <Suspense
            fallback={
              <ViewTransition exit="slide-down" default="none">
                <div className="flex gap-7 overflow-hidden">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className={CARD}>
                      <PropertyCardSkeleton />
                    </div>
                  ))}
                </div>
              </ViewTransition>
            }
          >
            <ViewTransition enter="slide-up" default="none">
              <FeaturedRow />
            </ViewTransition>
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function FeaturedRow() {
  const properties = await getProperties();
  const ordered = [...properties].sort((a, b) => Number(b.status === "owned") - Number(a.status === "owned")).slice(0, 8);
  return (
    <>
      <Carousel label="Featured properties">
        {ordered.map((p) => (
          <div key={p.id} className={CARD}>
            <PropertyCard property={p} sizes="(min-width: 640px) 380px, 82vw" />
          </div>
        ))}
      </Carousel>
      <SourceNote source={SAMPLE_SOURCE} disclaimer className="mt-6" />
    </>
  );
}
