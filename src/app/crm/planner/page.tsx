import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { Planner } from "@/components/crm/planner/planner";
import { PlannerSkeleton } from "@/components/crm/planner/planner-skeleton";
import { parsePlannerQuery } from "@/components/crm/planner/query";
import { PageHero } from "@/components/ui/page-hero";
import { SAMPLE_SOURCE, getProperties } from "@/lib/data";

export const metadata: Metadata = {
  title: "Budget planner",
  description:
    "Give TurnOver a renovation budget and see which upgrade, on which of your properties, is estimated to return the most. Sample data, shown as ranges.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function PlannerPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHero
        image="/images/hero/planner.jpg"
        crumbs={[{ label: "Home", href: "/" }, { label: "CRM", href: "/crm" }, { label: "Planner" }]}
        title={[{ text: "Where should" }, { text: "the next dollar go?", bold: true }]}
        subtitle="Name a budget and TurnOver costs every upgrade across the properties you own, then shows the combination estimated to do the most with it."
      />
      <Suspense
        fallback={
          <ViewTransition exit="slide-down" default="none">
            <PlannerSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="slide-up" default="none">
          <PlannerData searchParams={searchParams} />
        </ViewTransition>
      </Suspense>
    </>
  );
}

/** Reads the address and the portfolio at request time, inside the Suspense boundary. */
async function PlannerData({ searchParams }: { searchParams: SearchParams }) {
  const [properties, query] = await Promise.all([getProperties(), searchParams]);
  const linked = parsePlannerQuery(query);
  return (
    <Planner
      properties={properties}
      budget={linked.budget}
      goal={linked.goal}
      saveRequested={linked.save}
      source={properties.find((p) => p.status === "owned")?.source ?? SAMPLE_SOURCE}
    />
  );
}
