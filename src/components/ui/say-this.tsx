"use client";

import { AudioLines } from "lucide-react";
import { askAssistant } from "@/lib/assistant/bus";

type Props = {
  /** The exact phrase VoiceOS is wired to understand. */
  phrase: string;
  className?: string;
  tone?: "light" | "dark";
};

/**
 * A phrase the portfolio answers out loud. Shown beside the section it
 * controls, so every part of the site states what you can say to it. Pressing
 * it runs the same request in the browser assistant.
 */
export function SayThis({ phrase, className, tone = "light" }: Props) {
  const dark = tone === "dark";
  return (
    <button
      type="button"
      onClick={() => askAssistant({ text: phrase })}
      className={`group inline-flex max-w-full items-center gap-2.5 rounded-full border py-2 pl-3 pr-4 text-left transition-colors duration-500 ease-soft ${
        dark
          ? "border-white/25 text-white/85 hover:border-bronze-3 hover:text-white"
          : "border-line text-ink-2 hover:border-bronze-2 hover:text-ink"
      } ${className ?? ""}`}
    >
      <AudioLines
        className={`h-4 w-4 flex-none transition-transform duration-500 group-hover:scale-110 ${dark ? "text-bronze-3" : "text-bronze"}`}
        strokeWidth={1.8}
        aria-hidden
      />
      <span className="truncate text-[0.875rem] leading-snug">
        <span className="sr-only">Say to VoiceOS: </span>&ldquo;{phrase}&rdquo;
      </span>
    </button>
  );
}
