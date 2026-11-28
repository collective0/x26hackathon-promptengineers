"use client";

import { useState } from "react";
import type { TurnoverDashboardViewProps } from "@/contracts/turnover";

const money = (cents: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(cents / 100);
const range = (value: { lowCents: number; highCents: number }) => `${money(value.lowCents)}–${money(value.highCents)}`;

export function TurnoverDashboardView(props: TurnoverDashboardViewProps) {
  const [budgetText, setBudgetText] = useState(String(props.request.budgetCents / 100));
  const busy = props.planStatus === "loading";
  return (
    <div className="mt-8 space-y-8">
      <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
        Sample portfolio: all properties, costs and income estimates are fictional. No live listings or contractor quotes are connected.
      </p>
      <section aria-labelledby="portfolio-title">
        <h2 id="portfolio-title" className="text-2xl font-bold">Choose properties</h2>
        {props.propertiesStatus === "loading" ? <p role="status">Loading properties…</p> : null}
        {props.propertiesError ? <div role="alert"><p>{props.propertiesError}</p><button className="underline" onClick={props.onRetryProperties}>Retry loading properties</button></div> : null}
        {props.propertiesStatus === "success" && !props.properties.length ? <p>No properties are available.</p> : null}
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {props.properties.map((property) => (
            <label key={property.id} className="block rounded-xl border border-slate-300 bg-white p-5">
              <span className="flex items-center gap-3 font-bold"><input type="checkbox" checked={props.request.propertyIds.includes(property.id)} onChange={() => props.onToggleProperty(property.id)} disabled={busy} />{property.name}</span>
              <span className="mt-2 block text-sm text-slate-600">{property.location}</span>
              <span className="mt-2 block">{property.strategy === "buy-to-rent" ? "Buy to rent" : "Lease to sublet"}</span>
              <span className="mt-3 block">Est. monthly rent: {range(property.estimatedMonthlyRent)}</span>
              <span className="mt-2 block">Est. monthly operating costs: {range(property.estimatedMonthlyOperatingCosts)}</span>
              <span className="mt-2 block">Financing / head lease: {range(property.estimatedMonthlyFinancingOrLeaseCost)}</span>
              <span className="mt-2 block font-semibold">Est. monthly cash flow: {range(property.estimatedMonthlyCashFlow)}</span>
              {property.subletPermission === "unverified" ? <span className="mt-3 block text-sm text-amber-900">Permission unverified; excluded from improvement plans.</span> : null}
            </label>
          ))}
        </div>
      </section>
      <form className="rounded-xl border border-slate-300 bg-white p-6" onSubmit={(event) => { event.preventDefault(); props.onSubmit(); }}>
        <h2 className="text-2xl font-bold">Plan your improvement budget</h2>
        <label htmlFor="budget" className="mt-4 block font-semibold">Available budget (CAD)</label>
        <input id="budget" name="budget" inputMode="decimal" value={budgetText} disabled={busy} required
          className="mt-2 block w-full max-w-sm rounded-lg border border-slate-400 p-3"
          aria-describedby="budget-help"
          onChange={(event) => {
            const text = event.target.value; setBudgetText(text);
            props.onBudgetChange(/^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : 0);
          }} />
        <p id="budget-help" className="mt-2 text-sm text-slate-600">Enter an amount up to CAD 1,000,000, with at most two decimal places.</p>
        <button type="submit" disabled={busy || props.propertiesStatus !== "success"} className="mt-5 rounded-lg bg-blue-800 px-5 py-3 font-semibold text-white disabled:opacity-50">
          {busy ? "Comparing improvements…" : "Generate improvement plan"}
        </button>
        <p className="mt-4 text-sm text-slate-600">VoiceOS uses a separate desktop connector. Browser microphone input is not connected.</p>
        {props.planError ? <p role="alert" className="mt-4 text-red-800">{props.planError}</p> : null}
        <p role="status" className="mt-3">{busy ? "Calculating a sample plan." : props.planStatus === "success" ? "Your sample improvement plan is ready." : ""}</p>
      </form>
      {props.plan ? <section aria-labelledby="plan-title" className="space-y-5">
        <h2 id="plan-title" className="text-2xl font-bold">Your sample improvement plan</h2>
        <p><strong>{money(props.plan.totalCostCents)} allocated</strong> · {money(props.plan.unallocatedCents)} remaining</p>
        <p>{props.plan.explanation}</p>
        {props.plan.recommendations.map((item) => <article key={item.id} className="rounded-xl border border-slate-300 bg-white p-6">
          <h3 className="text-xl font-bold">{item.title}</h3>
          <p className="mt-1 text-slate-600">{props.properties.find((p) => p.id === item.propertyId)?.name ?? item.propertyId}</p>
          <p className="mt-3">{item.rationale}</p>
          <dl className="mt-4 grid grid-cols-2 gap-2">
            {([
              ["Materials", item.costs.materialsCents], ["Labor", item.costs.laborCents], ["Permits", item.costs.permitsCents],
              ["Contingency", item.costs.contingencyCents], ["Lost rent", item.costs.lostRentCents], ["Total", item.costs.totalCents],
            ] as const).map(([label, amount]) => <div key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="font-semibold">{money(amount)}</dd></div>)}
          </dl>
          <p className="mt-4">Estimated annual net income increase: {range(item.estimatedAnnualNetIncomeIncrease)}</p>
          <p>Estimated annual return on upgrade cost: {item.estimatedAnnualReturnPercent.low}%–{item.estimatedAnnualReturnPercent.high}%</p>
          <p>Estimated payback: {item.estimatedPaybackMonths ? `${item.estimatedPaybackMonths.low}–${item.estimatedPaybackMonths.high} months` : "Not established"}</p>
          <details className="mt-4"><summary className="cursor-pointer font-semibold">Assumptions and evidence</summary>
            <ul className="mt-3 list-disc space-y-2 pl-5">{item.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul>
            {item.sources.map((source) => <p className="mt-3 text-sm" key={source.label}>{source.label} · {source.observedAt.slice(0, 10)}</p>)}
          </details>
        </article>)}
        <ul className="list-disc space-y-2 pl-5 text-slate-700">{props.plan.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul>
      </section> : null}
    </div>
  );
}
