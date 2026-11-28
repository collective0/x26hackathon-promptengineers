import { discoveryQuery, marketNames, markets, type DiscoveryQuery, type DiscoveryResult, type RentalListing, type SavedLeadEvaluation } from "../../contracts/discovery.ts";
import type { PortfolioProperty } from "../../contracts/portfolio.ts";
import { ValidationError } from "../planning/budget-plan.ts";
import type { VoiceAnswer } from "../voice/property-question.ts";

const statsApi = "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods";
const statsSource = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=4610009201";
const money = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
const cad = (cents: number) => money.format(cents / 100);
type StatPoint = { refPer?: string; value?: number | null; symbolCode?: number; releaseTime?: string };

async function lookupRent(query: DiscoveryQuery): Promise<DiscoveryResult["benchmark"]> {
  const unit = query.housing === "house" ? query.bedrooms + 4 : query.bedrooms + 1;
  const coordinate = `${markets[query.city].geography}.${unit}.1.0.0.0.0.0.0.0`;
  const response = await fetch(statsApi, {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([{ productId: 46100092, coordinate, latestN: 2 }]),
  });
  if (!response.ok) throw new Error("Statistics Canada data is unavailable.");
  const series: Array<{ status?: string; object?: { vectorDataPoint?: StatPoint[] } }> = await response.json();
  const latest = series[0]?.object?.vectorDataPoint?.toSorted((a, b) => String(b.refPer).localeCompare(String(a.refPer)))[0];
  if (series[0]?.status !== "SUCCESS" || typeof latest?.value !== "number" || latest.value <= 0 || !latest.refPer) return null;
  const quarter = `Q${Math.ceil(Number(latest.refPer.slice(5, 7)) / 3)} ${latest.refPer.slice(0, 4)}`;
  return { monthlyCents: Math.round(latest.value * 100), quarter, release: latest.releaseTime?.slice(0, 10) ?? "", caution: Boolean(latest.symbolCode), source: statsSource };
}

type ProviderListing = {
  mlsNumber?: string;
  listPrice?: number | string;
  address?: { streetNumber?: string; streetName?: string; streetSuffix?: string; streetDirection?: string; unitNumber?: string; city?: string; state?: string };
  details?: { numBedrooms?: number | string };
};

async function fetchListings(query: DiscoveryQuery, kind: RentalListing["kind"], key: string): Promise<ProviderListing[]> {
  const url = new URL("https://api.repliers.io/listings");
  url.search = new URLSearchParams({ city: query.city, type: kind, status: "A", resultsPerPage: "6", minBedrooms: String(query.bedrooms) }).toString();
  const response = await fetch(url, {
    method: "POST", signal: AbortSignal.timeout(8000), cache: "no-store", redirect: "error",
    headers: { "Content-Type": "application/json", "REPLIERS-API-KEY": key },
    body: "{}",
  });
  if (!response.ok) throw new Error("The listing provider rejected this search.");
  const data = await response.json();
  if (!Array.isArray(data.listings)) throw new Error("The listing provider returned an unsupported response.");
  return data.listings.slice(0, 6);
}

export async function findRentalMarket(input: unknown): Promise<DiscoveryResult> {
  const parsed = discoveryQuery.safeParse(input);
  if (!parsed.success) throw new ValidationError(parsed.error.issues[0]?.message ?? "Choose a supported Ontario city and unit size.");
  const query = parsed.data;
  const root = `https://www.realtor.ca/on/${markets[query.city].slug}`;
  const links = { sale: `${root}/real-estate`, lease: `${root}/rentals` };
  const key = process.env.REPLIERS_API_KEY;
  const kinds: RentalListing["kind"][] = query.strategy === "both" ? ["sale", "lease"]
    : [query.strategy === "buy-to-rent" ? "sale" : "lease"];
  const [rent, provider] = await Promise.all([
    lookupRent(query).catch(() => null),
    key ? Promise.all(kinds.map(async (kind) => ({ kind, listings: await fetchListings(query, kind, key) }))).catch(() => null) : null,
  ]);
  const monthRent = rent?.monthlyCents ?? null;
  const maintenance = monthRent === null ? null : Math.round(monthRent * query.maintenancePct / 100);
  const listings = provider?.flatMap(({ kind, listings }) => listings.flatMap((listing): RentalListing[] => {
    const address = listing.address;
    const price = Number(listing.listPrice);
    if (!listing.mlsNumber || !address?.streetName || !Number.isFinite(price) || price <= 0 || price > 100_000_000) return [];
    const street = [address.streetNumber, address.streetName, address.streetSuffix, address.streetDirection].filter(Boolean).join(" ");
    const label = [address.unitNumber ? `${street} #${address.unitNumber}` : street, address.city ?? query.city].join(", ");
    const askingCents = Math.round(price * 100);
    // Apply the benchmark only to listings with the selected bedroom count.
    const rooms = Number(listing.details?.numBedrooms);
    const comparable = query.bedrooms === 3 ? rooms >= 3 : rooms === query.bedrooms;
    return [{ id: listing.mlsNumber, address: label, kind, askingCents, url: links[kind],
      monthlyRentCents: comparable ? monthRent : null, monthlyMaintenanceCents: comparable ? maintenance : null,
      leaseSpreadCents: kind === "lease" && comparable && monthRent !== null && maintenance !== null ? monthRent - maintenance - askingCents : null }];
  })) ?? [];
  return { query, fetchedAt: new Date().toISOString(), benchmark: rent, monthlyMaintenanceCents: maintenance,
    listingStatus: key ? provider ? "live" : "unavailable" : "source-links", links, listings };
}

/**
 * Compares saved properties in one city with the Statistics Canada asking rent
 * for their own unit size. Uses one benchmark request per distinct size.
 */
export async function evaluateSavedLeads(
  properties: PortfolioProperty[], city: DiscoveryQuery["city"], maintenancePct = 5,
  known?: { bedrooms: number; housing: DiscoveryQuery["housing"]; benchmark: DiscoveryResult["benchmark"] },
): Promise<SavedLeadEvaluation[]> {
  const local = properties.filter((property) => normalize(property.city) === normalize(city));
  const benchmarks = new Map<number, Promise<DiscoveryResult["benchmark"]>>();
  if (known && known.housing === "apartment") benchmarks.set(known.bedrooms, Promise.resolve(known.benchmark));
  const benchmarkFor = (bedrooms: number) => {
    const size = Math.min(bedrooms, 3);
    if (!benchmarks.has(size)) {
      benchmarks.set(size, lookupRent({ city, bedrooms: size, housing: "apartment", strategy: "both", maintenancePct }).catch(() => null));
    }
    return benchmarks.get(size)!;
  };
  const rows = await Promise.all(local.map(async (property): Promise<SavedLeadEvaluation> => {
    const benchmark = await benchmarkFor(property.bedrooms);
    const marketRentCents = benchmark?.monthlyCents ?? null;
    const recorded = property.monthlyMaintenanceCents > 0;
    const maintenance = recorded ? property.monthlyMaintenanceCents
      : marketRentCents === null ? null : Math.round(marketRentCents * maintenancePct / 100);
    return {
      propertyId: property.id, address: property.address, bedrooms: property.bedrooms, strategy: property.strategy,
      subletPermission: property.strategy === "buy-to-rent" ? "not-applicable" : property.subletPermission ? "verified" : "unverified",
      marketRentCents, benchmarkQuarter: benchmark?.quarter ?? null,
      monthlyPaymentCents: property.monthlyPaymentCents,
      monthlyMaintenanceCents: maintenance, maintenanceBasis: recorded ? "recorded" : "reserve",
      monthlyOtherCostCents: property.monthlyOtherCostCents,
      monthlySpreadCents: marketRentCents === null || maintenance === null ? null
        : marketRentCents - property.monthlyPaymentCents - maintenance - property.monthlyOtherCostCents,
      areaQualityIndex: property.area?.index ?? null,
    };
  }));
  return rows.sort((a, b) => (b.monthlySpreadCents ?? -Infinity) - (a.monthlySpreadCents ?? -Infinity));
}

function normalize(text: string) { return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }

export async function answerDiscoveryQuestion(input: string, properties: PortfolioProperty[]): Promise<VoiceAnswer | null> {
  const question = normalize(input);
  const namedCity = marketNames.find((name) => ` ${question} `.includes(` ${normalize(name)} `));
  const nearby = /\b(?:nearby|near me|around me|around here|in my area|in the area)\b/.test(question);
  const search = /\b(?:look(?:ing)? for|look up|find|search|show|available|listings?|opportunit\w*)\b/.test(question);
  const market = /\b(?:rents?|renting|rentals?|propert(?:y|ies|ys)|homes?|apartments?|condos?|houses?|units?|listings?|opportunit\w*)\b/.test(question);
  const buy = /\b(?:buy\w*|purchas\w*|for sale)\b/.test(question);
  const lease = /\b(?:sublett?\w*|sub ?leas\w*|lease|leasing)\b/.test(question);
  const portfolioRequest = /\b(?:my|our|saved|sample|demo|existing)\s+(?:portfolio|propert(?:y|ies)|rentals?)\b/.test(question)
    || properties.some((property) => ` ${question} `.includes(` ${normalize(property.address)} `));
  if (portfolioRequest || /\b(?:upgrades?|improv\w*|renovat\w*)\b/.test(question)
      || !(market || buy || (lease && search))
      || !(nearby || buy || lease || (namedCity && /\b(?:rents?|renting|rentals?)\b/.test(question))
        || (search && /\b(?:rentals?|listings?|opportunit\w*)\b/.test(question)))) return null;
  const city = namedCity
    ?? marketNames.find((name) => normalize(name) === normalize(properties[0]?.city ?? ""));
  if (!city) return { text: "Which Ontario city should I look in? Try asking for two-bedroom properties to buy or sublet near London.", dashboardPath: "/dashboard/discover" };
  const parsedBeds = /\b(studio|zero|one|two|three|\d+)\s*(?:bed(?:room)?s?\b|$)/.exec(question)?.[1];
  const wordCount: Record<string, number> = { studio: 0, zero: 0, one: 1, two: 2, three: 3 };
  const rooms = parsedBeds ? wordCount[parsedBeds] ?? Number(parsedBeds) : properties[0]?.bedrooms ?? 2;
  const housing = /\b(?:house|houses|detached)\b/.test(question) ? "house" : "apartment";
  const bedrooms = Math.min(3, Math.max(housing === "house" ? 2 : 0, rooms));
  const strategy = buy === lease ? "both" : buy ? "buy-to-rent" : "lease-to-sublet";
  const results = await findRentalMarket({ city, bedrooms, housing, strategy });
  const params = new URLSearchParams({ city, bedrooms: String(bedrooms), housing, strategy });
  const benchmark = results.benchmark && results.monthlyMaintenanceCents !== null
    ? `The ${results.benchmark.quarter} average asking rent in ${city} was ${cad(results.benchmark.monthlyCents)} per month. Set aside about ${cad(results.monthlyMaintenanceCents)} per month using a 5 percent maintenance reserve.`
    : `The public rent benchmark for that unit type in ${city} is unavailable. Enter a rent estimate from comparable listings.`;
  const leads = await evaluateSavedLeads(properties.filter((property) => strategy === "both" || property.strategy === strategy), city, 5,
    { bedrooms, housing, benchmark: results.benchmark });
  const lead = leads.find((item) => item.monthlySpreadCents !== null);
  const leadText = lead ? ` Of your saved ${leads.length === 1 ? "lead" : `${leads.length} leads`} in ${city}, ${lead.address} has the widest monthly spread: about ${cad(lead.marketRentCents!)} market rent against ${cad(lead.monthlyPaymentCents)} in payments and ${cad(lead.monthlyMaintenanceCents!)} maintenance, leaving ${cad(lead.monthlySpreadCents!)}.` : "";
  const listing = results.listings[0];
  const next = listing
    ? `One current match is ${listing.address}, asking ${cad(listing.askingCents)}${listing.kind === "lease" ? " per month" : ""}. Open the results for costs and sources.`
    : results.listingStatus === "live" ? "This search returned no matching listings."
      : "Open the results for current listing searches and to compare a candidate’s actual price.";
  return { text: `${benchmark}${leadText} ${next}${lease ? " Confirm written permission to sublet before entering an agreement." : ""}`,
    dashboardPath: `/dashboard/discover?${params}` };
}
