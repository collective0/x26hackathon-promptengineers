import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function PropertyNotFound() {
  return (
    <section className="on-dark relative isolate flex min-h-[min(100svh,760px)] overflow-hidden bg-night text-white">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(60%_60%_at_78%_18%,rgba(184,147,106,0.22)_0%,rgba(19,19,18,0)_70%)]"
      />
      <div className="wrap relative flex w-full flex-col justify-end pb-[clamp(48px,7vw,96px)] pt-[176px]">
        <p className="eyebrow text-bronze-3">
          <SearchX strokeWidth={1.8} aria-hidden />
          Property not found
        </p>
        <h1 className="h-page mt-6 max-w-[16ch] text-balance">
          This property is <b>not in the sample dataset</b>
        </h1>
        <p className="mt-6 max-w-[38rem] text-[clamp(1rem,1.3vw,1.2rem)] leading-relaxed text-white/85">
          The link may be out of date, or the property was removed. Every property we can estimate is listed in the
          CRM.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/crm" transitionTypes={["nav-back"]} className="btn btn-metal btn-lg">
            <ArrowLeft strokeWidth={1.8} aria-hidden />
            Back to CRM
          </Link>
          <Link href="/" className="btn btn-outline btn-lg">
            Home
          </Link>
        </div>
      </div>
    </section>
  );
}
