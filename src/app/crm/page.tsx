import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { CrmBrowser } from "@/components/crm/list/crm-browser";
import { CrmSkeleton, ListSkeleton } from "@/components/crm/list/list-skeleton";
import { PortfolioSummary } from "@/components/crm/list/portfolio-summary";
import { PageHero } from "@/components/ui/page-hero";
import { SourceNote } from "@/components/ui/source-note";
import { NEIGHBOURHOODS, SAMPLE_SOURCE, getProperties } from "@/lib/data";

export const metadata: Metadata = {
  title: "CRM",
  description:
    "Every property you own, are analyzing or are watching, with an estimated rent range and monthly cash flow for each. Sample data for Toronto.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CrmPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHero
        image="/images/hero/crm.jpg"
        crumbs={[{ label: "Home", href: "/" }, { label: "CRM" }]}
        title={[{ text: "Your portfolio," }, { text: "property by property.", bold: true }]}
        subtitle="Track what you own and what you are still weighing up, with an estimated rent range and monthly cash flow for every property."
      />
      <Suspense
        fallback={
          <ViewTransition exit="slide-down" default="none">
            <CrmSkeleton />
          </ViewTransition>
        }
      >
        <CrmContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CrmContent({ searchParams }: { searchParams: SearchParams }) {
  // Views and filters are applied in the browser from the query string (see
  // CrmBrowser). The query is still awaited here so this boundary always
  // renders per request and a deep link arrives already filtered in the HTML.
  const [properties] = await Promise.all([getProperties(), searchParams]);

  return (
    <ViewTransition enter="slide-up" default="none">
      <div>
        <PortfolioSummary properties={properties} source={SAMPLE_SOURCE} />
        {/* useSearchParams needs its own boundary so the summary above never waits on it. */}
        <Suspense fallback={<ListSkeleton />}>
          <CrmBrowser
            properties={properties}
            neighbourhoods={NEIGHBOURHOODS}
            sourceNote={
              <SourceNote
                source={SAMPLE_SOURCE}
                disclaimer
                className="mt-12 flex-nowrap! items-start! [&>svg]:mt-[3px]"
              />
            }
          />
        </Suspense>
      </div>
    </ViewTransition>
  );
}
