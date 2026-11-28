# Wiring VoiceOS to this app

This note is for whoever builds the VoiceOS side. The front end is already
shaped so that no part of it needs to change: **every view is a URL, and every
number on screen comes from a pure function you can call directly.**

## What VoiceOS appears to be (verify before relying on it)

Research during the build, from the vendor's own docs and from other teams'
public repositories, points to VoiceOS being a **desktop voice assistant**
(Mac, Windows also claimed) with two modes: dictation, and an "Agent Mode"
that calls tools. Third-party code plugs in as an **MCP server**, registered
either as a remote Streamable-HTTP URL or as a local launch command.

What that means for us:

- There is **no browser SDK, no REST API and no URL scheme into VoiceOS**, so
  nothing of VoiceOS runs inside the page.
- VoiceOS cannot push into an already-open tab. It speaks the answer, draws a
  card in its own UI, and can **open an https link in the default browser**.
- Dictation types into whatever field has focus, so the ask bar on the home
  page and the assistant input already accept spoken questions with zero
  integration work.

**None of this is confirmed with the organisers or the vendor.** Spend the
first few minutes registering a one-tool MCP server by URL and by launch
command before building anything on top of either route. Do not `npm install
voiceos` — that package is an unrelated 2024 telephony client.

## The contract: deep links

These are the URLs the in-app assistant already uses. Have each MCP tool
return its answer as JSON **and** one of these links for the card to open.

| Intent | URL |
| --- | --- |
| Plan a budget | `/crm/planner?budget=10000&goal=roi` (`goal` = `roi`, `payback`, `uplift`) |
| Save the scenario | `/crm/planner?budget=10000&goal=roi&save=1` |
| Compare properties | `/crm/compare?ids=annex-duplex,leslieville-semi,junction-triplex` |
| Open a property | `/crm/<slug>` |
| What is missing from an estimate | `/crm/<slug>?focus=missing#cash-flow` |
| Track comparable listings | `/crm/<slug>?track=1#rent` |
| Browse | `/crm?view=portfolio` · `?view=opportunities` · `?strategy=lease-sublet` · `?q=<text>` · `?sort=cashflow` |

Slugs and ids are the same string; they are listed in
`src/lib/data/properties.ts` (`annex-duplex`, `leslieville-semi`,
`junction-triplex`, `danforth-detached`, `liberty-condo`,
`eglinton-townhouse`, `scarborough-bungalow`, `kensington-mixed`,
`church-wellesley-sublet`, `harbord-house-sublet`). Each property also has a
`nickname` ("the Annex duplex") — use those in tool descriptions and spoken
answers, because that is how a person refers to them.

## Where the answers come from

Do not reimplement any of this. Import it:

```ts
import { PROPERTIES, findProperty, ownedProperties } from "@/lib/data";
import { DEFAULT_ASSUMPTIONS, cashFlow, cashFlowRange, planBudget, upgradeEconomics, leaseScenarios } from "@/lib/finance";
```

`planBudget(PROPERTIES, 10000, "roi", DEFAULT_ASSUMPTIONS)` returns exactly
what the planner page shows, including the chosen combination and the cost,
uplift, payback and ROI ranges. These are synchronous, dependency-free
functions — they run just as happily inside a tool handler.

Suggested first three tools, which cover the demo:

1. `list_properties` — portfolio and opportunities with rent and cash-flow ranges.
2. `get_property_numbers` — one property: rent range, cash-flow statement, what is missing from the estimate.
3. `rank_upgrades_for_budget` — the budget question, returning the plan plus the planner URL.

All three are read-only, so VoiceOS will not interrupt with a confirmation
card. Anything that writes (saving a scenario) will.

## Two things to get right

- **Put every number you want spoken in the tool's JSON result.** The agent
  narrates from the JSON, not from the card, so a figure that only exists in a
  card cannot be said out loud.
- **Keep tools fast.** Everything here is in-memory and returns in
  milliseconds; do not add a model call inside a tool handler.

## If the MCP route does not land in time

The app still demonstrates the voice journey on its own: the ask bar and the
assistant accept dictation, run the same ranking logic, and navigate. Say
plainly in the demo which half is wired, rather than implying the desktop
agent is driving it.
