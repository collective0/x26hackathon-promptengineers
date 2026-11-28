# TurnOver

A voice-powered rental investment and property management assistant for small
landlords. Find an opportunity, see the cash flow behind it, and ask where a
fixed budget is estimated to return the most.

Built for Terminal X26, running on a hand-made sample dataset for Toronto.

## Running it

Needs Node 20.9 or newer (the build runs on Node 24 / npm 11).

```bash
npm ci
npm run dev
```

Then open http://localhost:3000.

For the real thing, including page transitions, prefetching and the
card-to-hero photo morph, use a production build — these do not run in dev:

```bash
npm run build && npm start
```

Checks:

```bash
npm run lint
npm run typecheck
```

## The journey

| Route | What it is |
| --- | --- |
| `/` | The public site: what TurnOver does, how it works, and the first question |
| `/crm` | Every property, filtered by pipeline stage, strategy or neighbourhood |
| `/crm/[slug]` | One property: rent estimate, editable cash flow, local demand, lease scenarios, costed upgrades |
| `/crm/planner` | "I have $10,000 to improve my portfolio" — ranked options with payback and return |
| `/crm/compare` | Up to three properties side by side |
| `/credits` | Photography and data sources |

Filters, the budget and the comparison selection all live in the URL, so every
view can be linked to — including by a voice tool. See
[`docs/VOICEOS.md`](docs/VOICEOS.md).

## How it is put together

```
src/
  app/            routes; one root layout holds the header, footer and assistant
  components/
    home/         home page sections, including the first-visit intro
    crm/          list, detail, planner and compare
    site/         header, footer, logo, providers
    ui/           shared pieces: property card, page hero, reveals, source notes
    assistant/    the floating assistant
  contracts/      the data types every component depends on
  lib/
    data/         sample dataset and the async accessors pages call
    finance.ts    all money maths, as pure functions
    format.ts     currency, ranges, dates, distances
    store.ts      saved, compare, scenarios and tracking, in localStorage
```

Two rules worth keeping:

- **Pages never import the dataset directly.** They call `getProperties`,
  `getProperty` and friends from `src/lib/data`, so swapping in a real API is
  a change to that one module.
- **All arithmetic lives in `src/lib/finance.ts`** as pure functions, so the
  same numbers can be produced by a page, a route handler or a voice tool.

Stack: Next.js 16 App Router with Cache Components, React 19, TypeScript in
strict mode, Tailwind CSS 4, `motion` for animation, Lenis for scrolling,
`lucide-react` for icons.

## Honesty rules the UI follows

These are deliberate, and the copy depends on them:

- Rent, cash flow and returns are shown as **ranges**, never a single promised
  number, and always labelled as estimates on sample data.
- Every figure carries a source and a date, and a confidence where we have one.
- Assumptions (vacancy, rates, reserves, contingency) are visible and editable.
- Values are **not an appraisal** and nothing here is financial advice.
- A lease-and-sublet opportunity is treated as **not viable until the owner's
  written consent is verified**.
- The product organises a rental business. It does **not** rank, score or
  profile tenants, and neighbourhood statistics describe a market, never an
  applicant. This follows the Office of the Privacy Commissioner of Canada's
  guidance on [privacy in the landlord and tenant relationship](https://www.priv.gc.ca/en/privacy-topics/landlords-and-tenants/privacy-in-the-landlord-and-tenant-relationship/).

## What is real and what is not

Real: every calculation, every interaction, the filters, the planner's ranking
search, saved scenarios, and the deep links.

Not yet real: the dataset is hand-made (ten illustrative Toronto properties,
not listings); there are no accounts, no database and no live listings feed;
and the VoiceOS integration is not wired — the in-app assistant interprets
requests locally in the browser. The photographs show unrelated Toronto
buildings and are credited on `/credits`.

## Data and photography

Map geometry is derived from the City of Toronto's Neighbourhoods dataset,
used under the Open Government Licence – Toronto. Photographs come from
Wikimedia Commons under CC0, CC BY and CC BY-SA licences and are credited
individually on `/credits`, as those licences require.
