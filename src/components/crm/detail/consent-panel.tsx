import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { HeadLease } from "@/contracts/property";
import { Reveal } from "@/components/ui/reveal";
import { cad } from "@/lib/format";

/** Lease-and-sublet only: nothing is treated as permitted until consent is verified. */
export function ConsentPanel({ lease }: { lease: HeadLease }) {
  const verified = lease.permission === "verified";
  return (
    <section id="consent" aria-labelledby="consent-title">
      <Reveal className={`card p-6 sm:p-8 ${verified ? "" : "border-[#ecd2ab] bg-[#fdf8f0]"}`}>
        <p className={`tag ${verified ? "tag-good" : "tag-warn"}`}>
          {verified ? (
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          )}
          {verified ? "Consent verified" : "Consent not verified"}
        </p>
        <h2 id="consent-title" className="h-section mt-5 max-w-[22ch] text-balance text-[clamp(1.6rem,2.6vw,2.2rem)]">
          {verified ? (
            <>
              The owner&rsquo;s consent to sublet <b>is verified</b>
            </>
          ) : (
            <>
              Subletting here <b>is not confirmed yet</b>
            </>
          )}
        </h2>
        <p className="mt-4 max-w-[44rem] text-[1.02rem] text-ink-2">
          {verified
            ? "Written consent from the owner is on record for this head lease. Keep a copy with the lease, and check the building's own rules before furnishing."
            : "Subletting needs the owner's written consent. Treat this as not viable until it is verified."}
        </p>
        <dl className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
          <div>
            <dt className="note">Head-lease rent</dt>
            <dd className="figure mt-1 text-[1.15rem] text-ink">{cad(lease.monthlyRent)} / mo</dd>
          </div>
          <div>
            <dt className="note">Head-lease term</dt>
            <dd className="figure mt-1 text-[1.15rem] text-ink">{lease.termMonths} months</dd>
          </div>
          <div>
            <dt className="note">Furnishing budget</dt>
            <dd className="figure mt-1 text-[1.15rem] text-ink">{cad(lease.furnishingBudget)}</dd>
          </div>
        </dl>
      </Reveal>
    </section>
  );
}
