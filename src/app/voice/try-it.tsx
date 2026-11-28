"use client";

import { AudioLines } from "lucide-react";
import { askAssistant } from "@/lib/assistant/bus";

/**
 * The same phrases the tools document, run against the in-page assistant.
 * It uses the same pure functions as the MCP tools, so what it answers here
 * is what VoiceOS will say once the desktop app is pointed at this server.
 */
export function TryPhrases({ phrases }: { phrases: string[] }) {
  return (
    <ul className="mt-10 flex flex-wrap gap-3">
      {phrases.map((phrase) => (
        <li key={phrase}>
          <button
            type="button"
            onClick={() => askAssistant({ text: phrase })}
            className="group flex max-w-full items-start gap-2.5 rounded-[12px] border border-line bg-white px-4 py-3 text-left text-[0.9rem] leading-snug text-ink-2 transition-colors duration-500 ease-soft hover:border-bronze-2 hover:text-ink"
          >
            <AudioLines
              className="mt-0.5 h-4 w-4 flex-none text-bronze transition-transform duration-500 group-hover:scale-110"
              strokeWidth={1.8}
              aria-hidden
            />
            <span>
              <span className="sr-only">Ask the assistant: </span>&ldquo;{phrase}&rdquo;
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
