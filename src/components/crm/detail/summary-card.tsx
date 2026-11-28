"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Property } from "@/contracts/property";
import { cashFlow, cashFlowRange } from "@/lib/finance";
import { cad, cadRange, cadSignedRange } from "@/lib/format";
import { useAssumptions } from "./assumptions";
import { TONE_TEXT, flowTone, pctSpan } from "./figures";

type Props = {
  property: Property;
  /** Server-rendered source line, shown under the figures. */
  children?: ReactNode;
};

/** Sticky summary. Follows the assumptions edited in the cash-flow section. */
export function SummaryCard({ property: p, children }: Props) {
  const { assumptions, edited } = useAssumptions();
  const flow = cashFlowRange(p, assumptions);
  const atLow = cashFlow(p, assumptions, p.rent.range.low);
  const atHigh = cashFlow(p, assumptions, p.rent.range.high);
  const capRate =
    atLow.capRatePct !== undefined && atHigh.capRatePct !== undefined
      ? pctSpan(atLow.capRatePct, atHigh.capRatePct)
      : null;
  const cashOnCash =
    atLow.cashOnCashPct !== undefined && atHigh.cashOnCashPct !== undefined
      ? pctSpan(atLow.cashOnCashPct, atHigh.cashOnCashPct)
      : null;
  const lease = p.strategy === "lease-sublet" ? p.headLease : undefined;
  const canPlan = p.status === "owned" && p.upgrades.length > 0;

  return (
    <aside aria-labelledby="summary-title" className="card p-6 shadow-card lg:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 id="summary-title" className="label text-ink">
          At a glance
        </h2>
        <span className="tag tag-sand h-6 px-2.5 text-[0.65rem]">{edited ? "Your assumptions" : "Sample data"}</span>
      </div>

      <dl className="mt-6">
        <div>
          <dt className="note">Estimated rent / month</dt>
          <dd className="figure mt-1 text-[1.6rem] leading-tight text-ink">{cadRange(p.rent.range, 50)}</dd>
        </div>
        <div className="mt-5 border-t border-line pt-5">
          <dt className="note">Estimated cash flow / month</dt>
          <dd className={`figure mt-1 text-[1.6rem] leading-tight ${TONE_TEXT[flowTone(flow)]}`}>
            {cadSignedRange(flow, 10)}
          </dd>
        </div>
        {capRate || cashOnCash || lease ? (
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5">
            {capRate ? (
              <div>
                <dt className="note">Cap rate</dt>
                <dd className="figure mt-1 text-[1.1rem] text-ink">{capRate}</dd>
              </div>
            ) : null}
            {cashOnCash ? (
              <div>
                <dt className="note">Cash-on-cash</dt>
                <dd className="figure mt-1 text-[1.1rem] text-ink">{cashOnCash}</dd>
              </div>
            ) : null}
            {lease ? (
              <div>
                <dt className="note">Head-lease rent</dt>
                <dd className="figure mt-1 text-[1.1rem] text-ink">{cad(lease.monthlyRent)} / mo</dd>
              </div>
            ) : null}
          </div>
        ) : null}
      </dl>

      {lease ? (
        <p className={`tag mt-5 ${lease.permission === "verified" ? "tag-good" : "tag-warn"}`}>
          {lease.permission === "verified" ? (
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          )}
          {lease.permission === "verified" ? "Consent verified" : "Consent not verified"}
        </p>
      ) : null}

      {children ? <div className="mt-5 border-t border-line pt-4">{children}</div> : null}

      <div className="mt-6 grid gap-2.5">
        {canPlan ? (
          <Link href="/crm/planner?budget=10000" transitionTypes={["nav-forward"]} className="btn btn-metal w-full">
            Plan a budget
            <ArrowUpRight strokeWidth={1.8} aria-hidden />
          </Link>
        ) : null}
        <Link href="/crm" transitionTypes={["nav-back"]} className="btn btn-outline w-full">
          <ArrowLeft strokeWidth={1.8} aria-hidden />
          Back to CRM
        </Link>
      </div>
    </aside>
  );
}
