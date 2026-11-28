"use client";

import { Check, Copy, Globe, Terminal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMounted } from "@/lib/use-mounted";

/**
 * The connect panel. The server address is read from the browser, because the
 * address VoiceOS has to be given is whatever this page is being served from:
 * localhost during a rehearsal, the deployment on stage.
 */

const PLACEHOLDER_ORIGIN = "https://this-site";

function CopyButton({ value, label, ready }: { value: string; label: string; ready: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Only clears the pending reset; nothing is set from an effect.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), 2400);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-disabled={!ready}
      aria-label={`Copy ${label}`}
      className="btn btn-outline btn-sm flex-none"
    >
      {state === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Press ⌘C" : "Copy"}</span>
    </button>
  );
}

function CodeRow({ value, label, ready }: { value: string; label: string; ready: boolean }) {
  return (
    <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-line bg-mist px-4 py-3">
      <code
        className={`min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-display text-[0.9rem] tracking-[-0.01em] text-ink no-scrollbar ${
          ready ? "" : "text-soft"
        }`}
      >
        {value}
      </code>
      <CopyButton value={value} label={label} ready={ready} />
    </div>
  );
}

export function ConnectPanel() {
  const mounted = useMounted();
  const origin = mounted ? window.location.origin : PLACEHOLDER_ORIGIN;
  const url = `${origin}/api/mcp`;
  const command = `npx -y mcp-remote ${url}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="card p-7">
        <p className="label text-soft">Server URL</p>
        <CodeRow value={url} label="the server URL" ready={mounted} />
        <p className="note mt-4">
          {mounted
            ? "Read from this page's address, so it is the address VoiceOS needs. Streamable HTTP, JSON-RPC 2.0, protocol 2025-06-18."
            : "Reading this page's address… Streamable HTTP, JSON-RPC 2.0, protocol 2025-06-18."}
        </p>
        <hr className="hairline my-7" />
        <p className="text-mute">
          All five tools are read-only, so VoiceOS can run them without stopping to confirm anything. There is no
          authentication on the prototype: the dataset is a public sample, and nothing on this server writes.
        </p>
      </div>

      <div className="grid gap-6">
        <div className="card p-7">
          <p className="eyebrow">
            <Globe aria-hidden />
            Route A · remote URL
          </p>
          <h3 className="h-card mt-4">Add it as a remote MCP server</h3>
          <p className="mt-3 text-mute">
            Paste the URL where VoiceOS asks for a Streamable-HTTP server. Nothing to install, and the laptop can use
            the deployed app.
          </p>
          <CodeRow value={url} label="the remote server URL" ready={mounted} />
        </div>

        <div className="card p-7">
          <p className="eyebrow">
            <Terminal aria-hidden />
            Route B · local command
          </p>
          <h3 className="h-card mt-4">Or register a launch command</h3>
          <p className="mt-3 text-mute">
            If VoiceOS only takes a local stdio server, this bridges one to the URL above. Node is the only
            requirement.
          </p>
          <CodeRow value={command} label="the local launch command" ready={mounted} />
        </div>

        <p className="note">
          Confirm the exact menu path inside the VoiceOS app before the demo: the vendor&rsquo;s own documentation
          gives two different routes to the MCP settings, so trust the app over any write-up, including this one.
        </p>
      </div>
    </div>
  );
}
