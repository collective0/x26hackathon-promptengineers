"use client";

import { Calculator, Check, Scale } from "lucide-react";
import { SaveButton } from "@/components/ui/save-button";
import { useCompare } from "@/lib/store";

/** Hero buttons: jump to the statement, queue for comparison, save. */
export function HeroActions({ propertyId, nickname }: { propertyId: string; nickname: string }) {
  const { has, toggle } = useCompare();
  const comparing = has(propertyId);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <a href="#cash-flow" className="btn btn-outline btn-pill">
        <Calculator strokeWidth={1.8} aria-hidden />
        Run the numbers
      </a>
      <button
        type="button"
        aria-pressed={comparing}
        title={comparing ? "Remove from the comparison" : "Add to the comparison (up to three)"}
        onClick={() => toggle(propertyId)}
        className="btn btn-outline btn-pill aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink"
      >
        {comparing ? <Check strokeWidth={2} aria-hidden /> : <Scale strokeWidth={1.8} aria-hidden />}
        Compare
      </button>
      <SaveButton
        propertyId={propertyId}
        label={nickname}
        className="h-12! w-12! border border-white/50 bg-transparent! text-white! shadow-none! aria-[pressed=false]:hover:bg-white/10! aria-pressed:border-white aria-pressed:bg-white! aria-pressed:text-ink!"
      />
    </div>
  );
}
