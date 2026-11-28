# Web app UI teammate — refine the working app (Codex or Claude)

Read AGENTS.md, PROJECT.md, docs/team/START_HERE.md and src/contracts/turnover.ts.
This brief applies to either Codex or Claude. Work on `codex/app-ui` in your own clone.

## Your job

Refine the actual property and budget workspace at `/dashboard`. You are NOT
redesigning the public website. The website teammate owns `/`. Rayan owns app
functionality, state, APIs, calculations, integration and VoiceOS.

## Only edit these paths

- `src/components/dashboard/**`
- `public/dashboard/**`
- `docs/product/**` for product notes, demo and UI QA

The real component already exists and is connected:
`src/components/dashboard/turnover-dashboard-view.tsx`.
Preserve the named export `TurnoverDashboardView` and the
`TurnoverDashboardViewProps` imported from `@/contracts/turnover`.
Refine that existing component instead of creating another dashboard.

Do not edit the dashboard route, controller, API, fixtures, calculations,
contracts, VoiceOS, global CSS/layout, dependencies or landing page. Keep styling
in owned Tailwind classes or CSS Modules. Request shared changes through Rayan.

## Interface that must remain stable

The controller supplies properties, propertiesStatus, propertiesError, request,
planStatus, plan, planError and voice. It also supplies onBudgetChange,
onToggleProperty, onSubmit, onRetryProperties, onStartVoice and onStopVoice.
Read the actual contract for exact signatures. Keep API calls, state effects,
calculations and provider calls in Rayan's controller. No duplicate API client.
Budget callback values are integer CAD cents; 10000 dollars is 1000000 cents.

## Refinement tasks

1. Inspect the current working view and preserve its behavior while improving layout.
2. Make property selection and the CAD budget the main actions.
3. Present rent, operating costs, financing/head lease and cash-flow estimates clearly.
4. Show the proposed work, full cost breakdown, remaining budget, estimated annual
   income improvement, estimated return, payback, evidence and assumptions.
5. Preserve independent property loading/error/empty states and plan states.
6. Preserve retry, duplicate-submit protection, clear invalid-input feedback,
   selected checkboxes, input editing, and stale-result handling.
7. Keep every fictional value visibly labeled as sample data. The sublet example
   has unverified permission and is excluded by the backend; explain that clearly.
8. Keep keyboard support, focus, field labels, accessible status/error messages,
   readable contrast and phone/desktop layouts.
9. The voice connection is external through the VoiceOS desktop app. Do not add a
   pretend microphone or show listening unless the controller supplies ready state.
10. Coordinate the visual language with the website teammate without editing `/`.

## Current behavior and limits

The backend and dashboard calculate from three fictional properties. VoiceOS
connector code exists locally, but the user's VoiceOS app is not connected yet.
A connector result includes a URL that reproduces the plan in the browser;
it does not automatically update an already open tab. No live listings, glasses,
contractors, saved plans, valuation or automatic tenant selection are implemented.

## Git, testing and handoff

Obtain the shared published main commit first. Inspect git status, preserve
changes, and start codex/app-ui from current main. Use npm ci and npm run dev.
Edit only owned paths. Stage explicit files; do not reset, force-push, change the
shared contract, or overwrite another owner's work. Synchronize via origin/main.
Push/open a PR when your human authorizes it; Rayan coordinates merges.

Run npm run lint, npm run typecheck and npm run build. In the browser test the
actual API flow, narrow/wide layouts, changed budget, deselection, empty result
and errors. Distinguish fixture checks from real integration checks.
Handoff: branch/commit, changed files, supported states, checks/screenshots,
integration requests, known defects and an honest short demo narrative.
