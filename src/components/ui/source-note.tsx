import { Info } from "lucide-react";
import type { Confidence, SourceRef } from "@/contracts/property";
import { shortDate } from "@/lib/format";

const CONFIDENCE_LABEL: Record<Confidence, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

type Props = {
  source: SourceRef;
  confidence?: Confidence;
  className?: string;
  /** Adds the standing reminder that figures are estimates. */
  disclaimer?: boolean;
};

/** One line under any figure: where it came from, when, and how sure we are. */
export function SourceNote({ source, confidence, className, disclaimer }: Props) {
  return (
    <p className={`note flex flex-wrap items-center gap-x-2 gap-y-1 ${className ?? ""}`}>
      <Info className="h-3.5 w-3.5 flex-none text-bronze" strokeWidth={1.8} aria-hidden />
      <span>
        {source.kind === "sample" ? "Sample data" : source.label} · as of {shortDate(source.date)}
        {confidence ? ` · ${CONFIDENCE_LABEL[confidence]}` : ""}
        {disclaimer ? " · Estimate for planning, not an appraisal" : ""}
      </span>
    </p>
  );
}

export function ConfidenceDots({ level }: { level: Confidence }) {
  const filled = level === "high" ? 3 : level === "medium" ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={CONFIDENCE_LABEL[level]}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i < filled ? "bg-bronze" : "bg-line"}`} />
      ))}
    </span>
  );
}
