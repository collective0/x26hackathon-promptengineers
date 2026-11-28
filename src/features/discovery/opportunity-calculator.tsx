"use client";

import { useState, type FormEvent } from "react";
import type { DiscoveryResult, RentalListing } from "@/contracts/discovery";

const money = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const cad = (value: number) => money.format(value);
const input = "mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2";

export function OpportunityCalculator({ market }: { market: DiscoveryResult }) {
  const startingStrategy = market.query.strategy === "lease-to-sublet" ? "lease" : "sale";
  const [kind, setKind] = useState<RentalListing["kind"]>(startingStrategy);
  const [asking, setAsking] = useState("");
  const [estimate, setEstimate] = useState<{ month: number; rent: number; maintenance: number; grossYield: number | null } | null>(null);

  function select(listing: RentalListing) {
    setKind(listing.kind);
    setAsking(String(listing.askingCents / 100));
    setEstimate(null);
    document.getElementById("candidate-asking")?.focus();
  }

  function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const rent = Number(values.get("rent"));
    const maintenance = Number(values.get("maintenance"));
    const other = Number(values.get("other"));
    const price = Number(asking);
    setEstimate({
      month: rent - maintenance - other - (kind === "lease" ? price : 0),
      rent,
      maintenance,
      grossYield: kind === "sale" && price > 0 ? 100 * rent * 12 / price : null,
    });
  }

  return <>
    {market.listings.length > 0 && <section className="space-y-3">
      <h2 className="text-xl font-semibold">Current listing matches</h2>
      {market.listings.map((listing) => <article key={`${listing.kind}:${listing.id}`} className="rounded-xl border border-slate-300 bg-white p-4">
        <h3 className="font-semibold">{listing.address}</h3>
        <p>{listing.kind === "sale" ? "Sale" : "Lease"} · {cad(listing.askingCents / 100)}{listing.kind === "lease" ? " per month" : ""} · MLS {listing.id}</p>
        {listing.leaseSpreadCents !== null && <p>{cad(listing.leaseSpreadCents / 100)} estimated monthly spread after the head lease and maintenance reserve</p>}
        <div className="mt-2 flex gap-4"><button onClick={() => select(listing)} className="font-semibold underline">Compare this listing</button>
          <a href={listing.url} target="_blank" rel="noreferrer" className="underline">Find MLS number on REALTOR.ca</a></div>
      </article>)}
    </section>}
    <section className="space-y-4 rounded-xl border border-slate-300 bg-white p-5">
      <h2 className="text-xl font-semibold">Compare a listing</h2>
      <p className="text-slate-700">Use the actual asking price and your own monthly costs to evaluate a candidate.</p>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={compare} onChange={() => setEstimate(null)}>
        <label>Strategy<select className={input} value={kind} onChange={(event) => {
          setKind(event.target.value === "lease" ? "lease" : "sale");
          setAsking("");
        }}><option value="sale">Buy to rent</option><option value="lease">Lease to sublet</option></select></label>
        <label>{kind === "sale" ? "Purchase price" : "Monthly head lease"} (CAD)<input className={input} id="candidate-asking" type="number" min="0.01" max="100000000" step="0.01" value={asking} onChange={(e) => setAsking(e.target.value)} required /></label>
        <label>Expected monthly rent (CAD)<input className={input} type="number" min="0" max="100000" step="0.01" name="rent" defaultValue={market.benchmark ? market.benchmark.monthlyCents / 100 : ""} required /></label>
        <label>Monthly maintenance (CAD)<input className={input} type="number" min="0" max="100000" step="0.01" name="maintenance" defaultValue={market.monthlyMaintenanceCents === null ? "" : market.monthlyMaintenanceCents / 100} required /></label>
        <label>{kind === "sale" ? "Other costs including monthly financing" : "Other monthly costs"} (CAD)<input className={input} type="number" min="0" max="100000" step="0.01" name="other" defaultValue={0} required /></label>
        <button className="self-end justify-self-start rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Calculate monthly cash flow</button>
      </form>
      {kind === "lease" && <p className="text-sm text-slate-700">Confirm written sublet permission, permitted rent and lease terms before proceeding.</p>}
      {estimate && <div aria-live="polite" className="rounded-lg bg-slate-100 p-4">
        <p className="font-semibold">Estimated monthly cash flow {cad(estimate.month)}</p>
        <p>Monthly rent {cad(estimate.rent)} · Maintenance {cad(estimate.maintenance)}</p>
        {estimate.grossYield !== null && <p>Gross annual rent yield before expenses {estimate.grossYield.toFixed(2)}%</p>}
      </div>}
    </section>
  </>;
}
