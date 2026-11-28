# Turnover agent instructions

Read `PROJECT.md` and your matching brief in `docs/team/` before editing.
Use this repository; do not scaffold a second app. Preserve existing changes.

- Rayan: functionality, controllers, APIs, integrations, shared contracts/configuration.
- Website teammate: `/`, `src/components/landing/**`, `public/landing/**`.
- App UI/product teammate: `src/components/dashboard/**`, `public/dashboard/**`, `docs/product/**`.
- Detailed ownership, contracts, branch rules, and present implementation status are in `PROJECT.md`.
- Use Node 24, npm 11, TypeScript, Next.js App Router, and the installed Tailwind setup.
- Read relevant installed Next.js guides in `node_modules/next/dist/docs/` before writing framework code.
- Do not invent VoiceOS SDKs/endpoints, claim fixtures are live listings, or claim an integration works before verifying it.
- Keep secrets out of source, documentation, logs, and browser bundles.
- Run lint, typecheck, and build before handoff. Record incomplete checks honestly.
- Do not spawn agents or delegate work unless the user explicitly requests it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
