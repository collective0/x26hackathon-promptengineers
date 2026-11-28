import type { Metadata } from "next";
import { ArrowDown, ArrowRight, Braces, Mic, Plug, TriangleAlert, Volume2, Waypoints } from "lucide-react";
import type { ComponentType } from "react";
import { PageHero } from "@/components/ui/page-hero";
import { Reveal } from "@/components/ui/reveal";
import { TOOLS } from "@/lib/mcp/tools";
import { ConnectPanel } from "./connect";
import { TryPhrases } from "./try-it";

export const metadata: Metadata = {
  title: "VoiceOS",
  description:
    "TurnOver exposes its portfolio numbers as MCP tools. Register the server in VoiceOS and the desktop assistant can read your rents, cash flow and renovation plan out loud, then open the page behind the answer.",
};

type Icon = ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;

const STEPS: Array<{ icon: Icon; step: string; title: string; body: string }> = [
  {
    icon: Mic,
    step: "01",
    title: "You speak to VoiceOS",
    body: "VoiceOS lives in the Mac notch. In agent mode you ask in your own words — “I have ten thousand dollars, which of my properties should I improve?” — and it decides which tool answers that.",
  },
  {
    icon: Plug,
    step: "02",
    title: "VoiceOS calls a TurnOver tool",
    body: "VoiceOS is the MCP client; this app is the server. It posts JSON-RPC 2.0 to /api/mcp, the handler runs the same finance functions the pages run, and the answer comes back in milliseconds. No model call, no database.",
  },
  {
    icon: Volume2,
    step: "03",
    title: "It speaks the answer and opens the page",
    body: "Every result carries a spoken sentence with the real figures in it, because the agent narrates from the JSON and cannot read a number off a card. Alongside it comes an https link to the page that shows the same numbers.",
  },
];

/** One box in the request flow. */
function FlowNode({
  kicker,
  title,
  body,
  tone = "light",
}: {
  kicker: string;
  title: string;
  body: string;
  tone?: "light" | "dark";
}) {
  return (
    <div
      className={`flex flex-col gap-2 rounded-[12px] border p-5 ${
        tone === "dark" ? "border-transparent bg-night text-white" : "border-line bg-white"
      }`}
    >
      <p className={`label ${tone === "dark" ? "text-bronze-3" : "text-bronze"}`}>{kicker}</p>
      <p className={`font-display text-[1.02rem] leading-snug ${tone === "dark" ? "text-white" : "text-ink"}`}>
        {title}
      </p>
      <p className={`text-[0.875rem] leading-relaxed ${tone === "dark" ? "text-white/70" : "text-mute"}`}>{body}</p>
    </div>
  );
}

/** The connector between two boxes: sideways on a wide screen, down on a narrow one. */
function FlowArrow({ label }: { label: string }) {
  return (
    <div className="flex flex-row items-center justify-center gap-2 py-1 md:flex-col md:py-0">
      <ArrowDown className="h-4 w-4 flex-none text-bronze-2 md:hidden" strokeWidth={2} aria-hidden />
      <ArrowRight className="hidden h-4 w-4 flex-none text-bronze-2 md:block" strokeWidth={2} aria-hidden />
      <span className="note text-center text-[0.75rem] uppercase tracking-[0.1em] text-soft md:max-w-[9ch]">
        {label}
      </span>
    </div>
  );
}

export default function VoicePage() {
  const phrases = TOOLS.flatMap((t) => t.examples);

  return (
    <>
      <PageHero
        image="/images/hero/planner.jpg"
        crumbs={[{ label: "Home", href: "/" }, { label: "VoiceOS" }]}
        title={[{ text: "Your portfolio," }, { text: "connected to VoiceOS.", bold: true }]}
        subtitle="TurnOver publishes its numbers as MCP tools. Point the VoiceOS desktop assistant at this server and it can say what your portfolio is doing, in dollars, then open the page the figures came from."
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="tag tag-outline">Streamable HTTP</span>
          <span className="tag tag-outline">{TOOLS.length} read-only tools</span>
          <span className="tag tag-outline">MCP 2025-06-18</span>
        </div>
      </PageHero>

      {/* 1 — How it works -------------------------------------------------- */}
      <section id="how" className="section bg-white">
        <div className="wrap">
          <Reveal>
            <p className="eyebrow">
              <Waypoints aria-hidden />
              How it works
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="h-section mt-6 max-w-[24ch] text-balance">
              One round trip, <b>no second app.</b>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead mt-6 max-w-[46rem]">
              Nothing of VoiceOS runs inside this page and nothing of this page runs inside VoiceOS. They meet at one
              address, over MCP, and the only things that cross it are a question and some JSON.
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="card mt-12 p-6 md:p-8">
              <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                <FlowNode
                  kicker="Desktop"
                  title="You, out loud"
                  body="A question in plain words, into the VoiceOS notch."
                />
                <FlowArrow label="Agent mode" />
                <FlowNode
                  kicker="MCP client"
                  title="VoiceOS picks a tool"
                  body="It reads tools/list, chooses one, and fills in the arguments."
                />
                <FlowArrow label="JSON-RPC over HTTP" />
                <FlowNode
                  kicker="MCP server"
                  title="POST /api/mcp"
                  body="This app runs the same pure functions the pages use."
                  tone="dark"
                />
              </div>

              <div className="mt-6 rounded-[12px] border border-dashed border-line bg-mist p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <p className="label flex items-center gap-2 text-bronze md:w-[11rem] md:flex-none">
                    <Braces className="h-4 w-4" strokeWidth={2} aria-hidden />
                    What comes back
                  </p>
                  <div className="min-w-0 flex-1">
                    <code className="block overflow-x-auto whitespace-nowrap font-display text-[0.875rem] text-ink-2 no-scrollbar">
                      {
                        '{ "spoken": "With $10,000, put it into in-suite laundry at the Annex duplex…", "url": "/planner?budget=10000&goal=roi", "totals": { … } }'
                      }
                    </code>
                    <p className="note mt-3">
                      VoiceOS speaks <span className="text-ink-2">spoken</span>, so every figure that matters is a
                      sentence, not a chart. It can then open <span className="text-ink-2">url</span> in the browser,
                      which is how the screen catches up with the voice.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          <ol className="mt-14 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.step} delay={0.1 + i * 0.08}>
                <li>
                  <div className="flex items-center gap-4">
                    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-sand text-bronze">
                      <s.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className="label text-soft">{s.step}</span>
                  </div>
                  <h3 className="h-card mt-5">{s.title}</h3>
                  <p className="mt-3 text-mute">{s.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 2 — Connect it ---------------------------------------------------- */}
      <section id="connect" className="section bg-mist">
        <div className="wrap">
          <Reveal>
            <p className="eyebrow">
              <Plug aria-hidden />
              Connect it
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="h-section mt-6 max-w-[26ch] text-balance">
              Two ways in. <b>Both take a minute.</b>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead mt-6 max-w-[46rem]">
              VoiceOS accepts either a remote Streamable-HTTP URL or a local launch command. Register whichever one its
              build offers; the tools are identical either way.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="mt-12">
            <ConnectPanel />
          </Reveal>
        </div>
      </section>

      {/* 3 — The tools ----------------------------------------------------- */}
      <section id="tools" className="section bg-white">
        <div className="wrap">
          <Reveal>
            <p className="eyebrow">
              <Braces aria-hidden />
              The tools
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="h-section mt-6 max-w-[26ch] text-balance">
              Five calls that <b>answer in numbers.</b>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead mt-6 max-w-[46rem]">
              This list is generated from the server itself, so it cannot drift from what VoiceOS is offered. Every one
              is read-only and returns in milliseconds.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {TOOLS.map((t, i) => (
              <Reveal key={t.name} delay={0.08 + (i % 3) * 0.06}>
                <article className="card flex h-full flex-col p-7">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="h-card">{t.title}</h3>
                    <span className="tag tag-sand flex-none">Read-only</span>
                  </div>
                  <code className="mt-3 font-display text-[0.8125rem] tracking-[0.02em] text-bronze">{t.name}</code>
                  <p className="mt-4 text-mute">{t.blurb}</p>
                  <p className="label mt-7 text-soft">Inputs</p>
                  <p className="note mt-2">{t.inputHint}</p>
                  <p className="label mt-6 text-soft">Say</p>
                  <ul className="mt-3 space-y-2 text-[0.9rem] leading-snug text-ink-2">
                    {t.examples.map((e) => (
                      <li key={e} className="border-l border-line pl-3">
                        &ldquo;{e}&rdquo;
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4 — Try it here --------------------------------------------------- */}
      <section id="try" className="section bg-mist">
        <div className="wrap">
          <Reveal>
            <p className="eyebrow">
              <Mic aria-hidden />
              Try it here
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="h-section mt-6 max-w-[26ch] text-balance">
              Same phrases, <b>without the headset.</b>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead mt-6 max-w-[46rem]">
              These run against the assistant in this page, which calls the same functions as the MCP tools. It is the
              dress rehearsal for what VoiceOS will say.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <TryPhrases phrases={phrases} />
          </Reveal>
        </div>
      </section>

      {/* 5 — Honest status ------------------------------------------------- */}
      <section className="bg-white pb-[clamp(72px,9vw,128px)]">
        <div className="wrap">
          <Reveal>
            <div className="card flex flex-col gap-4 p-7 md:flex-row md:items-start md:gap-6 md:p-8">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#f8ead6] text-warn">
                <TriangleAlert className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="h-card">Where this actually stands</h2>
                  <span className="tag tag-warn">Not yet demonstrated end to end</span>
                </div>
                <p className="mt-4 max-w-[62rem] text-mute">
                  The tool layer is live and callable: the endpoint above answers <code>initialize</code>,{" "}
                  <code>tools/list</code> and <code>tools/call</code> over JSON-RPC 2.0, and every figure it returns
                  comes from the same functions that render these pages. What has not happened yet is the other half —
                  the desktop VoiceOS app has to be pointed at this URL, and that round trip has not been shown working
                  on this machine. Until it has, treat the voice half as unproven and say so in the demo rather than
                  implying the assistant is driving.
                </p>
                <p className="note mt-4 max-w-[62rem]">
                  Figures are indicative estimates from a small sample Toronto dataset, for planning only. Not listings,
                  not an appraisal, not financial advice.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
