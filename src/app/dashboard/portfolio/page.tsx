import Link from "next/link";
import { PortfolioWorkspace } from "@/features/portfolio/portfolio-workspace";

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const budget = typeof params.budgetCents === "string" ? Number(params.budgetCents) : 0;
  return <main className="mx-auto max-w-4xl space-y-5 px-5 py-9">
    <Link href="/dashboard" className="font-semibold underline">Dashboard</Link>
    <h1 className="text-3xl font-bold">Your rental portfolio</h1>
    <PortfolioWorkspace initialBudget={Number.isSafeInteger(budget) ? budget : 0}
      initialIds={typeof params.propertyIds === "string" ? params.propertyIds.split(",") : []}
      objective={params.objective === "annual-income" ? "annual-income" : "highest-roi"} />
  </main>;
}
