# Three people, one repository: Codex and Claude handoff

The model does not decide the role. Give either Codex or Claude the matching
brief below. Keep the public website separate from the interface of the web app.

| Person | Owns | Branch | Agent brief |
| --- | --- | --- | --- |
| Rayan | App functionality, controller/state, calculations, API, VoiceOS and integration | `codex/app-functionality` | `RAYAN.md` |
| Website teammate | Public marketing website at `/` | `codex/website` | `WEBSITE.md` |
| Web app UI teammate | Refines the actual property/budget workspace at `/dashboard` | `codex/app-ui` | `APP_UI_PRODUCT.md` |

## Give this to the website teammate's Codex or Claude

> Read AGENTS.md, PROJECT.md, and docs/team/WEBSITE.md. You own the public website,
> not the application dashboard. Work only in the listed website-owned paths on
> codex/website. Preserve the /dashboard CTA and use the existing app. Report
> shared-file requests rather than editing them. Inspect the current Git state,
> then implement your brief and run the listed checks.

## Give this to the web app UI teammate's Codex or Claude

> Read AGENTS.md, PROJECT.md, and docs/team/APP_UI_PRODUCT.md. You are refining the
> UI of the working web app at /dashboard, not the public website. The existing
> TurnoverDashboardView is already connected to Rayan's controller. Refine that
> component and its owned assets/styles while preserving its props, export, path,
> callbacks and functional states. Work on codex/app-ui. Do not edit controllers,
> APIs, calculations, VoiceOS, shared types, config or the public website. Inspect
> the current Git state, then implement your brief and run the listed checks.

## Before anyone starts

The shared foundation and current functionality must be committed and pushed to
`main` first. Files existing on Rayan's machine does not mean they are on GitHub.
Check the current shared commit, then use separate clones on your own machines:

```sh
git clone https://github.com/collective0/x26hackathon-promptengineers.git
cd x26hackathon-promptengineers
git switch main
git pull --ff-only origin main
git switch -c codex/website
npm ci
npm run dev
```

The app UI teammate substitutes `codex/app-ui`; Rayan uses
`codex/app-functionality`. If your branch already exists, switch to it instead of
recreating it. Never switch multiple teammates' branches in the same checkout.

## The collision prevention rules

1. Each person edits only owned paths. Rayan owns all common files and contracts.
2. Website: `src/app/page.tsx`, `src/components/landing/**`, `public/landing/**`.
3. App UI: `src/components/dashboard/**`, `public/dashboard/**`, `docs/product/**`.
4. Backend: dashboard route, `src/features/**`, `src/app/api/**`, `src/lib/**`,
   `src/contracts/**`, `integrations/**`, `tests/**`, `scripts/**`, configuration.
5. Keep local styles in owned CSS Modules or Tailwind classes. Request global
   token/dependency changes from Rayan. Do not rename shared props or endpoints.
6. At handoff list changed files, checks, screenshots if applicable, and any
   required shared change. Push your role branch/open a PR when your human
   authorizes it. Rayan merges reviewed changes; do not push directly to main.
7. Fetch/merge current `origin/main` regularly and coordinate conflicts. Never
   force-push, reset, discard another owner's work, or stage unrelated changes.

## Shared interfaces and real implementation

- Types: `src/contracts/turnover.ts`.
- Existing UI: named `TurnoverDashboardView` export from
  `src/components/dashboard/turnover-dashboard-view.tsx`.
- Existing controller: `src/features/dashboard/turnover-controller.tsx`.
- Working API: `GET /api/properties`; `POST /api/budget-plan`.
- The sample portfolio and calculated plans are fictional, clearly labeled data.
- VoiceOS connector is local MCP; its protocol/API test is separate from a real
  VoiceOS speech/native-card acceptance test. Do not promise a browser microphone.
- No live scraping, Ray-Ban capture, contractor connection or tenant screening is
  implemented. Keep public messaging honest about roadmap versus working features.
