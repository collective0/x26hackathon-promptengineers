# Rayan — functionality, backend and VoiceOS (Codex or Claude)

Read AGENTS.md, PROJECT.md, docs/team/START_HERE.md and the actual contracts.
Work on codex/app-functionality once the shared main foundation is published.
Use your own clone; preserve existing work. You coordinate reviewed merges.

## Your role

Own runtime behavior, data flow, calculations, APIs, integration, tests and
shared configuration. The website teammate owns the public `/` website; the
app UI teammate refines the working `/dashboard` view. Do not mix those roles.

## Your files

- src/app/api/** and src/app/dashboard/**
- src/features/**, src/lib/**, src/contracts/**
- integrations/**, tests/** and scripts/**
- package.json, package-lock.json, root configuration and environment examples
- src/app/layout.tsx, src/app/globals.css, AGENTS.md, CLAUDE.md and PROJECT.md

Coordinate common-file requests. Leave src/components/landing/** and
src/components/dashboard/** to their respective teammates after this baseline.

## Implemented foundation

GET /api/properties returns three explicitly fictional sample properties.
POST /api/budget-plan validates runtime JSON and produces a costed sample plan.
The planner compares the small fixed catalogue by conservative annual ROI or
conservative annual net gain. It forbids conflicting kitchen options and excludes
unverified sublet permission. Money is CAD cents. Sources and assumptions remain visible.

TurnoverController owns API calls, property selection, request state, validation,
retry and stale-result handling. TurnoverDashboardView is already connected and
is the UI teammate's refinement surface. Preserve that boundary and contract.

## VoiceOS status

The local Streamable HTTP MCP endpoint at `/api/voiceos/mcp` and the standalone
stdio connector in `integrations/voiceos` expose `list_properties` and
`plan_improvements`. They share the web planner, convert CAD dollars to integer
cents, and return card payloads and a reproducible dashboard link. The phone MVP
at `/dashboard/voice` uses browser microphone levels and browser transcription.
Local protocol verification and real VoiceOS speech/native-card acceptance are
separate checks. See integrations/voiceos/README.md and docs/VOICEOS_RESEARCH.md.

Use the desktop provider's tool contract and label browser speech separately.
Keep real VoiceOS testing
pending until observed. No live listing feed or external credentials are used.

## Remaining responsibilities

1. Finish and record lint, typecheck, tests, build, API/MCP and browser verification.
2. Give the user exact connector installation steps and distinguish host-side
   setup from what our protocol tests prove.
3. Publish the shared baseline when authorized so teammates can clone one commit.
4. Keep contracts stable while both teammates work; land shared changes separately.
5. Add authorized real data and persistence only after this flow works.

## Checks and Git

Run npm test, npm run lint, npm run typecheck, npm run build. With the app running,
run npm run voiceos:verify and verify the browser -> API -> result flow.
Never claim the VoiceOS speech test passed based only on a protocol handshake.

Use explicit staging, focused commits and own role branch. Do not reset changes,
force-push, overwrite teammate files or switch multiple collaborators' branches
inside one directory. Fetch/merge origin/main regularly and coordinate conflicts.
Only you change dependencies/shared files; use npm and its generated lockfile.
Keep secrets out of source and browser bundles. Do not provision paid services,
rank housing applicants, scrape gossip boards or infer damage from tenant identity.

Handoff records branch/commit, changed files, tests, observed results, limitations,
provider status and teammate integration dependencies.
