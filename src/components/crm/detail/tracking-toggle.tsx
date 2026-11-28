"use client";

import { Radar } from "lucide-react";
import { useTracking } from "@/lib/store";

/** Shows whether nearby comparable listings are being tracked, with a switch. */
export function TrackingToggle({ propertyId }: { propertyId: string }) {
  const { has, toggle } = useTracking();
  const tracked = has(propertyId);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span aria-live="polite">
        {tracked ? (
          <span className="tag tag-good">
            <Radar className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            Tracking comparables
          </span>
        ) : null}
      </span>
      <button type="button" onClick={() => toggle(propertyId)} className="btn btn-sm btn-outline btn-pill">
        {tracked ? "Stop tracking" : "Track comparables"}
      </button>
    </div>
  );
}
