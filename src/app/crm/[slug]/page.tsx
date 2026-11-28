import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { DetailBody } from "@/components/crm/detail/detail-body";
import { DetailHero } from "@/components/crm/detail/detail-hero";
import { BodySkeleton, HeroSkeleton } from "@/components/crm/detail/detail-skeleton";
import { PROPERTIES, findProperty, getDemandAnchors, getProperty } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROPERTIES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const property = findProperty(slug);
  if (!property) return { title: "Property not found" };
  return {
    title: property.title,
    description: `Estimated rent, cash flow and upgrade options for ${property.nickname} in ${property.neighbourhood}, ${property.city}. Sample data: estimates for planning, not an appraisal.`,
  };
}

/**
 * The hero only needs the slug, so it is part of the prerendered page and the
 * card photo can morph straight into it. The numbers below stream in behind
 * their own skeleton.
 */
export default function PropertyPage({ params }: Props) {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero params={params} />
      </Suspense>
      <Suspense
        fallback={
          <ViewTransition exit="slide-down" default="none">
            <BodySkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="slide-up" default="none">
          <Body params={params} />
        </ViewTransition>
      </Suspense>
    </>
  );
}

async function Hero({ params }: Props) {
  const { slug } = await params;
  const property = findProperty(slug);
  if (!property) notFound();
  return <DetailHero property={property} />;
}

async function Body({ params }: Props) {
  const { slug } = await params;
  const [property, anchors] = await Promise.all([getProperty(slug), getDemandAnchors()]);
  if (!property) notFound();
  return <DetailBody property={property} anchors={anchors} />;
}
