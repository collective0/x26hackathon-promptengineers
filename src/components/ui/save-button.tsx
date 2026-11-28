"use client";

import { Heart } from "lucide-react";
import { useSaved } from "@/lib/store";

type Props = {
  propertyId: string;
  label: string;
  className?: string;
};

/** Heart toggle that saves a property to the browser-side shortlist. */
export function SaveButton({ propertyId, label, className }: Props) {
  const { has, toggle } = useSaved();
  const saved = has(propertyId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from saved` : `Save ${label}`}
      onClick={() => toggle(propertyId)}
      className={`grid h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-[0_2px_10px_rgba(0,0,0,0.12)] transition-transform duration-500 ease-out-soft hover:scale-105 active:scale-95 ${className ?? ""}`}
    >
      <Heart
        className="h-4 w-4 transition-colors duration-500"
        strokeWidth={1.8}
        fill={saved ? "#8f6a43" : "none"}
        color={saved ? "#8f6a43" : "currentColor"}
      />
    </button>
  );
}
