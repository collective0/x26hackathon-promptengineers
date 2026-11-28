import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { Compare } from "@/components/crm/compare/compare";
import { CompareSkeleton } from "@/components/crm/compare/compare-skeleton";
import { parseCompareIds } from "@/components/crm/compare/query";
import { PageHero } from "@/components/ui/page-hero";
import { SAMPLE_SOURCE, getProperties } from "@/lib/data";

export const metadata: Metadata = {
  title: "Compare",
  description:
    "Put up to three properties side by side: estimated rent, cash flow, cap rate, cash invested and the upgrade with the strongest estimated return. Sample data, shown as ranges.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ComparePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHero
        image="/images/hero/crm.jpg"
        crumbs={[{ label: "Home", href: "/" }, { label: "CRM", href: "/crm" }, { label: "Compare" }]}
        title={[{ text: "Side by side," }, { text: "line by line.", bold: true }]}
        subtitle="The same measures for each property, so the differences are easy to read: what it earns, what it costs to hold, and what is still missing from the estimate."
      />
      <Suspense
        fallback={
          <ViewTransition exit="slide-down" default="none">
            <CompareSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="slide-up" default="none">
          <CompareData searchParams={searchParams} />
        </ViewTransition>
      </Suspense>
    </>
  );
}

/** Reads the address and every property at request time, inside the Suspense boundary. */
async function CompareData({ searchParams }: { searchParams: SearchParams }) {
  const [properties, query] = await Promise.all([getProperties(), searchParams]);
  return (
    <Compare properties={properties} linkedIds={parseCompareIds(query)} source={properties[0]?.source ?? SAMPLE_SOURCE} />
  );
}
