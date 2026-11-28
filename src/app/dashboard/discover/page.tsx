import Link from "next/link";
import { discoveryQuery, marketNames } from "@/contracts/discovery";
import { OpportunityCalculator } from "@/features/discovery/opportunity-calculator";
import { findRentalMarket } from "@/lib/discovery/rentals";

const field = "mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2";

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = discoveryQuery.safeParse({
    city: params.city ?? "Toronto",
    bedrooms: typeof params.bedrooms === "string" && params.bedrooms ? Number(params.bedrooms) : 2,
    housing: params.housing,
    strategy: params.strategy,
    maintenancePct: typeof params.maintenancePct === "string" && params.maintenancePct ? Number(params.maintenancePct) : 5,
  });
  const result = params.city && query.success ? await findRentalMarket(query.data) : null;
  const cad = (cents: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(cents / 100);
  return <main className="mx-auto max-w-4xl space-y-5 px-5 py-9">
    <Link href="/dashboard" className="font-semibold underline">Dashboard</Link>
    <h1 className="text-3xl font-bold">Find rental opportunities</h1>
    <form className="grid gap-4 rounded-xl border border-slate-300 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3" action="/dashboard/discover" aria-label="Search market">
      <label>Nearby city<select className={field} name="city" defaultValue={query.data?.city ?? "Toronto"}>{marketNames.map((city) => <option key={city}>{city}</option>)}</select></label>
      <label>Unit type<select className={field} name="housing" defaultValue={query.data?.housing ?? "apartment"}><option value="apartment">Apartment or condo</option><option value="house">House</option></select></label>
      <label>Bedrooms<select className={field} name="bedrooms" defaultValue={query.data?.bedrooms ?? 2}><option value="0">Studio</option><option value="1">1</option><option value="2">2</option><option value="3">3 or more</option></select></label>
      <label>Strategy<select className={field} name="strategy" defaultValue={query.data?.strategy ?? "both"}><option value="both">Buy or lease</option><option value="buy-to-rent">Buy to rent</option><option value="lease-to-sublet">Lease to sublet</option></select></label>
      <label>Maintenance reserve (% of rent)<input className={field} name="maintenancePct" type="number" min="0" max="100" step="0.1" defaultValue={query.data?.maintenancePct ?? 5} required /></label>
      <button className="self-end justify-self-start rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Search market</button>
    </form>
    {!query.success && <p role="alert">{query.error.issues[0]?.message}</p>}
    {result && <>
      <section className="space-y-3 rounded-xl border border-slate-300 bg-white p-5">
        <h2 className="text-xl font-semibold">{result.query.city} rent benchmark</h2>
        {result.benchmark ? <>
          <p className="text-2xl font-semibold">{cad(result.benchmark.monthlyCents)} per month</p>
          <p>{result.benchmark.quarter} average asking rent · {cad(result.monthlyMaintenanceCents ?? 0)} estimated maintenance at {result.query.maintenancePct}% of rent</p>
          <p className="text-sm text-slate-700">Compare the benchmark with the unit’s condition, location and lease terms.{result.benchmark.caution ? " Statistics Canada marks this figure for use with caution." : ""} <a href={result.benchmark.source} target="_blank" rel="noreferrer" className="underline">Statistics Canada source</a></p>
        </> : <p>The public rent benchmark is unavailable for this search. Enter a comparable rent below.</p>}
        <div className="flex flex-wrap gap-4">
          {result.query.strategy !== "lease-to-sublet" && <a className="font-semibold underline" href={result.links.sale} target="_blank" rel="noreferrer">Current homes for sale ↗</a>}
          {result.query.strategy !== "buy-to-rent" && <a className="font-semibold underline" href={result.links.lease} target="_blank" rel="noreferrer">Current homes for lease ↗</a>}
        </div>
        <p className="text-sm text-slate-700">{result.listingStatus === "source-links" ? "These links open live REALTOR.ca listings. A licensed feed is required to display listing records here."
          : result.listingStatus === "unavailable" ? "The listing feed is unavailable. Use the live listing links while it reconnects."
            : result.listings.length ? "Active listings from the connected provider." : "The connected listing search returned no matches."}</p>
      </section>
      <OpportunityCalculator key={JSON.stringify(result.query)} market={result} />
    </>}
  </main>;
}
