# Website teammate — public website (Codex or Claude)

Read AGENTS.md, PROJECT.md, and docs/team/START_HERE.md. This brief applies to
both Codex and Claude. Work on `codex/website` in your own clone.

## Your job

Build the public introduction at `/`. You own the website, not the web app UI.
Explain Turnover's rental property and improvement-budget workflow, then link to
`/dashboard` with Next Link. The other teammate refines that workspace's UI.

## Only edit these paths

- `src/app/page.tsx`
- `src/components/landing/**`
- `public/landing/**`

Keep styles local to your components with Tailwind or CSS Modules. Do not edit
global CSS, layout, shared types, package files, dashboard UI, controllers, APIs,
VoiceOS integration, calculations, or the other teammate's assets. Ask Rayan for
shared changes; do not rename routes or create a second app.

## Build tasks

1. Replace the existing landing placeholder with a clear, responsive introduction.
2. Explain the concrete user: a rental owner comparing where to spend a budget.
3. Show the workflow: choose properties, enter a budget, review an itemized plan.
4. Make the main CTA `Open workspace`, linking to `/dashboard`.
5. Coordinate visual style with the app UI teammate, who owns the dashboard.
6. Replace outdated placeholder status copy with accurate feature claims.
7. Check mobile/desktop layout, keyboard focus, headings, contrast and the CTA.

## Accurate product status

The property API, budget planner and dashboard work with fictional sample data.
The local VoiceOS MCP connector is implemented on our side. Actual installation,
speech input and native cards in the user's VoiceOS app still need testing.
There is no live listing feed, scraping, professional valuation, glasses capture,
saved portfolio, contractor connection, tenant ranking or guaranteed ROI.
Label illustrative examples and use numbers agreed with Rayan. No invented
customer counts, measured savings, testimonials or real-looking quotes.

## Git and checks

Obtain the shared published main commit before starting. Files on Rayan's machine
are not automatically on GitHub. Inspect git status and preserve changes.
Create/switch to codex/website from current main; use npm ci and npm run dev.
Commit only explicit owned paths. Coordinate common-file requests through Rayan.
Fetch/merge origin/main regularly; never reset, force-push or discard another
person's work. Push/open a PR when your human authorizes it; Rayan merges.

Run npm run lint, npm run typecheck and npm run build. Test the browser and CTA.
Handoff: branch/commit, changed files, checks, screenshots, verified copy claims,
and any required shared change. Keep secrets out of the repository.
