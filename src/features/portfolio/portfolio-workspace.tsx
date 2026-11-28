"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { MAX_PROPERTIES, amenityKeys, portfolioPropertySchema, upgradeSchema, type PortfolioProperty } from "@/contracts/portfolio";
import { amenityLabels } from "@/lib/planning/amenity-upgrades";
import type { BudgetPlan, PlanningObjective } from "@/contracts/turnover";
import { generateBudgetPlan } from "@/lib/planning/budget-plan";
import { portfolioCatalogue } from "@/lib/planning/portfolio";
import { readPortfolio, savePortfolio, usePortfolio } from "./portfolio-storage";

const cad = new Intl.NumberFormat("en-CA", { currency: "CAD", style: "currency" });
const money = (cents: number) => cad.format(cents / 100);
const inputClass = "mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2";
const buttonClass = "rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50";
const cardClass = "rounded-xl border border-slate-300 bg-white p-5";
const fieldCents = (form: FormData, field: string) => Math.round(Number(form.get(field)) * 100);

function MoneyField({ name, children, cents, required = false }: { name: string; children: string; cents?: number; required?: boolean }) {
  return <label>{children}<input className={inputClass} name={name} type="number" min="0" step="0.01" max="1000000" inputMode="decimal"
    defaultValue={cents === undefined ? "" : cents / 100} placeholder="0.00" required={required} /></label>;
}

function PropertyForm({ property, onSave, onCancel }: { property?: PortfolioProperty; onSave: (next: PortfolioProperty) => void; onCancel: () => void }) {
  const [strategy, setStrategy] = useState<PortfolioProperty["strategy"]>(property?.strategy ?? "buy-to-rent");
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const address = String(fields.get("address") ?? "").trim();
    const city = String(fields.get("city") ?? "").trim();
    const moved = property && (property.address !== address || property.city !== city);
    const areaText = String(fields.get("areaIndex") ?? "").trim();
    const areaIndex = Number(areaText);
    const keptArea = property?.area && property.area.index === areaIndex && !(moved && property.area.source === "openstreetmap") ? property.area : undefined;
    const area = areaText === "" ? undefined : keptArea ?? { index: areaIndex, source: "user" as const, observedAt: new Date().toISOString() };
    const condition = String(fields.get("condition") ?? "");
    const parsed = portfolioPropertySchema.safeParse({
      id: property?.id ?? crypto.randomUUID(),
      address,
      city,
      bedrooms: Number(fields.get("bedrooms")),
      strategy,
      subletPermission: strategy === "lease-to-sublet" && fields.get("permission") === "on",
      monthlyRentCents: fieldCents(fields, "rent"),
      monthlyMaintenanceCents: fieldCents(fields, "maintenance"),
      monthlyOtherCostCents: fieldCents(fields, "other"),
      monthlyPaymentCents: fieldCents(fields, "payment"),
      observedAt: new Date().toISOString(),
      coordinates: property?.address === address && property.city === city ? property.coordinates : undefined,
      upgrades: property?.upgrades ?? [],
      amenities: fields.getAll("amenity").map(String),
      ...(condition ? { condition } : {}),
      ...(area ? { area } : {}),
    });
    if (!parsed.success) { setError("Check the address, city, monthly figures and an area score from 0 to 100."); return; }
    onSave(parsed.data);
  }
  return <form onSubmit={submit} className={`${cardClass} space-y-4`} aria-label={property ? "Edit property" : "Add property"}>
    <h2 className="text-xl font-semibold">{property ? "Edit property" : "Add a real property"}</h2>
    <label>Street address and unit<input name="address" className={inputClass} defaultValue={property?.address} maxLength={100} required /></label>
    <div className="grid gap-4 sm:grid-cols-3">
      <label>City in Ontario<input name="city" className={inputClass} defaultValue={property?.city} maxLength={60} required /></label>
      <label>Bedrooms<input name="bedrooms" type="number" min="0" max="8" className={inputClass} defaultValue={property?.bedrooms ?? 2} required /></label>
      <label>Strategy<select className={inputClass} value={strategy} onChange={(event) => setStrategy(event.target.value as PortfolioProperty["strategy"])}>
        <option value="buy-to-rent">Own or buy to rent</option><option value="lease-to-sublet">Lease to sublet</option>
      </select></label>
    </div>
    {strategy === "lease-to-sublet" && <label className="block"><input type="checkbox" name="permission" defaultChecked={property?.subletPermission} /> I have confirmed written permission to sublet and make improvements</label>}
    <div className="grid gap-4 sm:grid-cols-2">
      <MoneyField name="rent" cents={property?.monthlyRentCents} required>Monthly rent received</MoneyField>
      <MoneyField name="maintenance" cents={property?.monthlyMaintenanceCents} required>Monthly maintenance</MoneyField>
      <MoneyField name="other" cents={property?.monthlyOtherCostCents}>Other monthly costs</MoneyField>
      <MoneyField name="payment" cents={property?.monthlyPaymentCents}>Monthly mortgage or head lease</MoneyField>
    </div>
    <fieldset className="rounded-lg border border-slate-300 p-3">
      <legend className="px-1 font-semibold">Amenities the unit has now</legend>
      <div className="grid gap-2 sm:grid-cols-3">{amenityKeys.map((key) => <label key={key} className="flex items-center gap-2">
        <input type="checkbox" name="amenity" value={key} defaultChecked={property?.amenities?.includes(key)} /> {amenityLabels[key]}</label>)}</div>
      <p className="mt-2 text-sm text-slate-600">Turnover estimates the return on adding each missing amenity.</p>
    </fieldset>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Condition<select name="condition" className={inputClass} defaultValue={property?.condition ?? ""}>
        <option value="">Not recorded</option><option value="dated">Dated</option><option value="average">Average</option><option value="updated">Recently updated</option>
      </select></label>
      <label>Area quality (0–100)<input name="areaIndex" type="number" min="0" max="100" step="1" className={inputClass} defaultValue={property?.area?.index ?? ""} placeholder="Use Score area" /></label>
    </div>
    {error && <p role="alert" className="text-red-800">{error}</p>}
    <div className="flex gap-3"><button className={buttonClass}>Save property</button><button type="button" className="underline" onClick={onCancel}>Cancel</button></div>
  </form>;
}

function AreaScore({ property, onSave }: { property: PortfolioProperty; onSave: (next: PortfolioProperty) => void }) {
  const [status, setStatus] = useState("");
  async function score() {
    setStatus("Counting nearby transit, groceries, schools, parks, pharmacies and cafés…");
    try {
      const response = await fetch("/api/area-quality", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: property.address, city: property.city, ...(property.coordinates ? { coordinates: property.coordinates } : {}) }) });
      const body = await response.json();
      if (!body.ok) { setStatus(body.error?.message ?? "The area lookup failed."); return; }
      onSave({ ...readPortfolio().find((item) => item.id === property.id) ?? property, area: body.data.area, coordinates: property.coordinates ?? body.data.coordinates });
      setStatus("");
    } catch { setStatus("The area lookup failed. Check your connection."); }
  }
  const counts = property.area?.counts;
  return <div className="mt-2">
    <p>Area quality {property.area ? `${property.area.index}/100` : "not scored"}
      {counts && <span className="text-slate-600"> · {counts.rapidTransit} rail stations, {counts.busStops} bus stops, {counts.groceries} groceries, {counts.schools} schools, {counts.parks} parks, {counts.pharmacies} pharmacies, {counts.cafes} cafés within 800 m (OpenStreetMap)</span>}
      {" "}<button type="button" className="underline" onClick={score}>Score area</button></p>
    {status && <p role="status" className="text-slate-700">{status}</p>}
  </div>;
}

function UpgradeForm({ property, onSave }: { property: PortfolioProperty; onSave: (next: PortfolioProperty) => void }) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const result = upgradeSchema.safeParse({
      id: crypto.randomUUID(), title: fields.get("title"),
      materialsCents: fieldCents(fields, "materials"), laborCents: fieldCents(fields, "labor"),
      otherCostCents: fieldCents(fields, "other"), monthlyBenefitCents: fieldCents(fields, "benefit"),
    });
    if (!result.success) { setError("Enter an upgrade name and a positive one-time cost."); return; }
    onSave({ ...property, upgrades: [...property.upgrades, result.data] });
    form.reset();
    setError("");
  }
  return <form onSubmit={submit} className="mt-3 space-y-3" aria-label={`Add upgrade for ${property.address}`}>
    <label>Upgrade name<input name="title" maxLength={100} className={inputClass} required placeholder="Seal windows and doors" /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <MoneyField name="materials">Materials</MoneyField><MoneyField name="labor" required>Labor</MoneyField>
      <MoneyField name="other">Other one-time costs</MoneyField><MoneyField name="benefit" required>Expected monthly net benefit</MoneyField>
    </div>
    <p className="text-sm text-slate-600">Enter rent gains plus savings, after any added monthly expenses.</p>
    {error && <p role="alert" className="text-red-800">{error}</p>}
    <button className={buttonClass}>Save upgrade</button>
  </form>;
}

export function PortfolioWorkspace({ initialBudget, initialIds, objective }: { initialBudget: number; initialIds: string[]; objective: PlanningObjective }) {
  const properties = usePortfolio();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [budget, setBudget] = useState(initialBudget > 0 ? String(initialBudget / 100) : "1000");
  const [selection, setSelection] = useState({ budgetCents: initialBudget, ids: initialIds });
  const plan = useMemo<BudgetPlan | null>(() => {
    const ids = properties.filter((p) => selection.ids.length === 0 || selection.ids.includes(p.id)).map((p) => p.id);
    if (!ids.length || selection.budgetCents <= 0 || selection.budgetCents > 100000000) return null;
    return generateBudgetPlan({ budgetCents: selection.budgetCents, propertyIds: ids, objective }, portfolioCatalogue(properties));
  }, [properties, selection, objective]);

  function save(next: PortfolioProperty) {
    const current = readPortfolio();
    const existing = current.find((item) => item.id === next.id);
    try {
      savePortfolio(existing ? current.map((item) => item.id === next.id ? next : item) : [...current, next]);
      setEditing(null);
      setError("");
    } catch { setError("The browser couldn’t save this change. Check device storage and the portfolio limit."); }
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-slate-700">Saved on this browser. Enter amounts in CAD.</p>
      {editing === null && properties.length < MAX_PROPERTIES && <button className={buttonClass} onClick={() => setEditing("new")}>Add property</button>}
    </div>
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {editing === "new" && <PropertyForm onSave={save} onCancel={() => setEditing(null)} />}
    {properties.length === 0 && editing === null && <p>Add an address, monthly rent and costs, then add an upgrade quote to compare returns.</p>}
    {properties.map((property) => editing === property.id ?
      <PropertyForm key={property.id} property={property} onSave={save} onCancel={() => setEditing(null)} /> :
      <section id={`property-${property.id}`} key={property.id} className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h2 className="text-xl font-semibold">{property.address}</h2><p className="text-slate-600">{property.city}, Ontario</p></div>
          <button className="underline" onClick={() => setEditing(property.id)}>Edit property</button>
        </div>
        <p className="mt-3">Rent {money(property.monthlyRentCents)} · Maintenance {money(property.monthlyMaintenanceCents)} · Monthly cash flow {money(property.monthlyRentCents - property.monthlyMaintenanceCents - property.monthlyOtherCostCents - property.monthlyPaymentCents)}</p>
        <AreaScore property={property} onSave={save} />
        <p className="mt-1 text-slate-700">{property.amenities ? `Amenities: ${property.amenities.map((key) => amenityLabels[key]).join(", ") || "none recorded"}` : "Edit the property to record its current amenities and get upgrade estimates."}</p>
        {property.strategy === "lease-to-sublet" && !property.subletPermission && <p>Confirm written permission to include this property in upgrade plans.</p>}
        {property.upgrades.map((upgrade) => <div key={upgrade.id} className="mt-3 border-t border-slate-200 pt-3">
          <strong>{upgrade.title}</strong> · {money(upgrade.materialsCents + upgrade.laborCents + upgrade.otherCostCents)} total · {money(upgrade.laborCents)} labor · {money(upgrade.monthlyBenefitCents)} monthly benefit
        </div>)}
        {property.upgrades.length < 10 && <details className="mt-4"><summary className="cursor-pointer font-semibold">Add upgrade quote</summary><UpgradeForm property={property} onSave={save} /></details>}
      </section>)}
    {properties.length > 0 && <section className={`${cardClass} space-y-4`}>
      <h2 className="text-xl font-semibold">Best upgrade for the cash you have left</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
        event.preventDefault();
        setSelection({ ids: [], budgetCents: Math.round(Number(budget) * 100) });
      }}>
        <label>Budget in CAD<input className={inputClass} value={budget} onChange={(event) => setBudget(event.target.value)} type="number" min="0.01" max="1000000" step="0.01" required /></label>
        <button className={buttonClass}>Run comparison</button>
        <Link href="/dashboard/voice" className="self-center underline">Ask by voice</Link>
      </form>
      {plan && <div aria-live="polite" className="space-y-2">
        <p className="text-lg font-semibold">{money(plan.unallocatedCents)} left from your budget</p>
        {plan.recommendations.map((item) => <div key={item.id}>
          <h3 className="font-semibold">{item.title} at {item.propertyName}</h3>
          <p>{money(item.costs.totalCents)} total including {money(item.costs.laborCents)} labor · {item.estimatedAnnualReturnPercent.low}% estimated annual ROI · {money(item.estimatedAnnualNetIncomeIncrease.lowCents)} annual net gain · {item.basis === "estimate" ? "estimate" : "your quote"}</p>
          <p className="text-sm text-slate-600">{item.rationale}</p>
        </div>)}
        {!!plan.alternatives?.length && <div><h3 className="mt-3 font-semibold">Next best</h3><ul className="list-disc pl-5">{plan.alternatives.map((item) => <li key={item.id}>
          {item.title} at {item.propertyName}: {money(item.costs.totalCents)} including {money(item.costs.laborCents)} labor · {item.estimatedAnnualReturnPercent.low}% a year · {item.basis === "estimate" ? "estimate" : "your quote"}</li>)}</ul></div>}
        <p className="text-sm text-slate-600">{plan.limitations.join(" ")}</p>
        <p>{plan.explanation}</p>
      </div>}
    </section>}
  </div>;
}
