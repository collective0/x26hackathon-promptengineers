import Link from "next/link";
import { redirect } from "next/navigation";
import { TurnoverController } from "@/features/dashboard/turnover-controller";
import { getSampleProperties } from "@/lib/fixtures/properties";
import { generateBudgetPlan, validateBudgetRequest } from "@/lib/planning/budget-plan";
import type { BudgetPlan, BudgetPlanRequest } from "@/contracts/turnover";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  if (params.budgetCents === undefined && params.propertyIds === undefined && params.objective === undefined) {
    redirect("/dashboard/turnover-dashboard.html");
  }
  let initialRequest: BudgetPlanRequest = { budgetCents: 1000000, propertyIds: getSampleProperties().map((p) => p.id), objective: "highest-roi" };
  let initialPlan: BudgetPlan | null = null;
  let initialError: string | null = null;
  try {
    initialRequest = validateBudgetRequest({ budgetCents: typeof params.budgetCents === "string" ? Number(params.budgetCents) : NaN,
      propertyIds: typeof params.propertyIds === "string" ? params.propertyIds.split(",") : [], objective: params.objective });
    initialPlan = generateBudgetPlan(initialRequest);
  } catch { initialError = "That plan link contains invalid inputs. Enter a budget and select properties to generate a new plan."; }
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <Link className="font-semibold text-blue-800 underline" href="/dashboard">Back to CRM</Link>
      <p className="mt-10 font-semibold text-blue-800">PROPERTY WORKSPACE</p>
      <h1 className="mt-3 text-4xl font-bold">Your next property decision, organized.</h1>
      <p className="mt-5 max-w-2xl text-lg text-slate-700">
        Compare improvement options across your properties, including labor and
        materials, before deciding where to spend your budget.
      </p>
      <nav className="mt-5 flex flex-wrap items-center gap-4" aria-label="Turnover workspace">
        <Link href="/dashboard/voice" className="rounded-full bg-slate-900 px-5 py-3 font-semibold text-white">Open phone voice mode</Link>
        <Link href="/dashboard/portfolio" className="font-semibold underline">Manage properties</Link>
        <Link href="/dashboard/discover" className="font-semibold underline">Find rentals</Link>
        <Link href="/dashboard/documents" className="font-semibold underline">Calendar and documents</Link>
      </nav>
      <TurnoverController key={`${initialRequest.budgetCents}:${initialRequest.propertyIds.join(",")}:${initialRequest.objective}`} initialRequest={initialRequest} initialPlan={initialPlan} initialError={initialError} />
    </main>
  );
}
