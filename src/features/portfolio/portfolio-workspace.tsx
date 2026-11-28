"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { MAX_PROPERTIES, portfolioPropertySchema, upgradeSchema, type PortfolioProperty } from "@/contracts/portfolio";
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
    });
    if (!parsed.success) { setError("Check the address, city and monthly figures."); return; }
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
    {error && <p role="alert" className="text-red-800">{error}</p>}
    <div className="flex gap-3"><button className={buttonClass}>Save property</button><button type="button" className="underline" onClick={onCancel}>Cancel</button></div>
  </form>;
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
        {property.strategy === "lease-to-sublet" && !property.subletPermission && <p>Confirm written permission to include this property in upgrade plans.</p>}
        {property.upgrades.map((upgrade) => <div key={upgrade.id} className="mt-3 border-t border-slate-200 pt-3">
          <strong>{upgrade.title}</strong> · {money(upgrade.materialsCents + upgrade.laborCents + upgrade.otherCostCents)} total · {money(upgrade.laborCents)} labor · {money(upgrade.monthlyBenefitCents)} monthly benefit
        </div>)}
        {property.upgrades.length < 10 && <details className="mt-4"><summary className="cursor-pointer font-semibold">Add upgrade quote</summary><UpgradeForm property={property} onSave={save} /></details>}
      </section>)}
    {properties.length > 0 && <section className={`${cardClass} space-y-4`}>
      <h2 className="text-xl font-semibold">Compare upgrade returns</h2>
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
          <p>{money(item.costs.totalCents)} total including {money(item.costs.laborCents)} labor · {item.estimatedAnnualReturnPercent.low}% estimated annual ROI · {money(item.estimatedAnnualNetIncomeIncrease.lowCents)} annual net gain</p>
        </div>)}
        <p>{plan.explanation}</p>
      </div>}
    </section>}
  </div>;
}
