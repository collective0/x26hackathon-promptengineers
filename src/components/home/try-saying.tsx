"use client";

import { Mic } from "lucide-react";
import { Orb } from "@/components/assistant/orb";
import { askAssistant } from "@/lib/assistant/bus";
import { SUGGESTIONS } from "@/lib/assistant/intents";

/** A row of example requests. Each one runs in the assistant when pressed. */
export function TrySaying() {
  return (
    <div className="rounded-card bg-night p-8 text-white sm:p-10">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-14">
        <div className="flex items-center gap-5 lg:w-[340px] lg:flex-none">
          <Orb size={64} />
          <div>
            <p className="eyebrow text-bronze-3">
              <Mic strokeWidth={1.8} />
              Things you can say
            </p>
            <p className="mt-3 font-display text-[1.45rem] font-light leading-snug tracking-[-0.012em]">
              One assistant for <span className="font-medium">the whole portfolio.</span>
            </p>
          </div>
        </div>
        <ul className="flex flex-1 flex-wrap gap-2.5">
          {SUGGESTIONS.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => askAssistant({ text: s })}
                className="rounded-full border border-white/25 px-5 py-3 text-left text-[0.95rem] leading-snug text-white/90 transition-colors duration-500 ease-soft hover:border-bronze-3 hover:text-white"
              >
                “{s}”
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-8 border-t border-white/15 pt-5 text-[0.8125rem] leading-relaxed text-white/60">
        Voice preview. Requests are answered from the sample dataset in your browser. The VoiceOS connection is being
        wired to the same views.
      </p>
    </div>
  );
}
