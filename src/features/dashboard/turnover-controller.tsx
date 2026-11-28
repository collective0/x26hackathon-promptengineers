"use client";

import { useEffect, useRef, useState } from "react";
import { TurnoverDashboardView } from "@/components/dashboard/turnover-dashboard-view";
import type { BudgetPlan, BudgetPlanRequest, BudgetPlanResponse, PropertiesResponse, PropertySummary, RequestStatus, TurnoverDashboardViewProps } from "@/contracts/turnover";

export function TurnoverController({ initialRequest, initialPlan, initialError }: {
  initialRequest: BudgetPlanRequest; initialPlan: BudgetPlan | null; initialError: string | null;
}) {
  const [properties, setProperties] = useState<PropertySummary[]>([]);
  const [propertiesStatus, setPropertiesStatus] = useState<RequestStatus>("loading");
  const [propertiesError, setPropertiesError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [request, setRequest] = useState(initialRequest);
  const [plan, setPlan] = useState(initialPlan);
  const [planStatus, setPlanStatus] = useState<RequestStatus>(initialPlan ? "success" : initialError ? "error" : "idle");
  const [planError, setPlanError] = useState(initialError);
  const sequence = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  const submitting = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/properties", { signal: abort.signal, cache: "no-store" });
        const body: PropertiesResponse = await response.json();
        if (!response.ok || !body.ok) throw new Error(body.ok ? "Properties could not be loaded." : body.error.message);
        if (abort.signal.aborted) return;
        setProperties(body.data.properties); setPropertiesStatus("success");
      } catch (error) {
        if (abort.signal.aborted) return;
        setPropertiesError(error instanceof Error ? error.message : "Properties could not be loaded."); setPropertiesStatus("error");
      }
    }
    void load();
    return () => abort.abort();
  }, [reload]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  function changeRequest(next: BudgetPlanRequest) {
    sequence.current += 1; activeRequest.current?.abort(); submitting.current = false;
    setRequest(next); setPlan(null); setPlanStatus("idle"); setPlanError(null);
  }

  async function submit() {
    if (submitting.current) return;
    if (!Number.isSafeInteger(request.budgetCents) || request.budgetCents < 1 || request.budgetCents > 100000000 || !request.propertyIds.length) {
      setPlanError("Enter a budget from CAD 0.01 to CAD 1,000,000 and select at least one property."); setPlanStatus("error"); return;
    }
    submitting.current = true;
    const id = ++sequence.current;
    const abort = new AbortController(); activeRequest.current = abort;
    setPlan(null); setPlanError(null); setPlanStatus("loading");
    try {
      const response = await fetch("/api/budget-plan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request), signal: abort.signal,
      });
      const body: BudgetPlanResponse = await response.json();
      if (!response.ok || !body.ok) throw new Error(body.ok ? "The plan could not be generated." : body.error.message);
      if (id !== sequence.current || abort.signal.aborted) return;
      setPlan(body.data); setPlanStatus("success");
    } catch (error) {
      if (id !== sequence.current || abort.signal.aborted) return;
      setPlanError(error instanceof Error ? error.message : "The plan could not be generated. Please retry."); setPlanStatus("error");
    } finally { if (id === sequence.current) submitting.current = false; }
  }

  const viewProps: TurnoverDashboardViewProps = {
    properties, propertiesStatus, propertiesError, request, plan, planStatus, planError,
    voice: { availability: "unconfigured", status: "idle", transcript: "", error: null },
    onBudgetChange: (budgetCents) => changeRequest({ ...request, budgetCents }),
    onToggleProperty: (propertyId) => changeRequest({ ...request, propertyIds: request.propertyIds.includes(propertyId) ? request.propertyIds.filter((id) => id !== propertyId) : [...request.propertyIds, propertyId] }),
    onSubmit: () => { void submit(); },
    onRetryProperties: () => { setPropertiesStatus("loading"); setPropertiesError(null); setReload((value) => value + 1); },
    onStartVoice: () => {}, onStopVoice: () => {},
  };
  // Presentation belongs to the app UI teammate; effects and requests stay here.
  return (
    <>
      <label htmlFor="planning-objective" className="mt-8 block font-semibold">What should the budget optimize?</label>
      <select id="planning-objective" className="mt-2 rounded-lg border border-slate-400 bg-white p-3"
        value={request.objective ?? "annual-income"}
        onChange={(event) => changeRequest({ ...request, objective: event.target.value === "highest-roi" ? "highest-roi" : "annual-income" })}>
        <option value="highest-roi">Highest annual return per dollar spent</option>
        <option value="annual-income">Largest annual net income increase</option>
      </select>
      <TurnoverDashboardView {...viewProps} />
    </>
  );
}
