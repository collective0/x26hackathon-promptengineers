# Turnover handoff for Claude

## Start here

Use the existing `collective0/x26hackathon-promptengineers` repo and the latest `main`. Read [AGENTS.md](../AGENTS.md) for team ownership and checks. Continue in Turnover's existing Next.js app.

- [Live CRM](https://x26hackathon-promptengineers.vercel.app/dashboard)
- [Connect VoiceOS](https://x26hackathon-promptengineers.vercel.app/dashboard/voiceos)
- [CRM and voice branch merge](https://github.com/collective0/x26hackathon-promptengineers/commit/5e397ffe7d8b916c8018bd586d5694f2092c8666)
- [Deployed VoiceOS workspace and widget](https://github.com/collective0/x26hackathon-promptengineers/commit/ec7558d28d6be04c7afc98ae14f08e5fd139430c)

## What works

1. **Saved-property ROI.** Add an address and monthly figures, then add an itemized upgrade quote. The planner compares eligible upgrades within a CAD budget and reports labor, total cost, estimated annual ROI and cash left. Figures come from the saved quotes and their expected monthly benefits.
2. **Nearby rentals.** Search supported Ontario cities for purchases and leases to investigate. The app fetches Statistics Canada asking-rent benchmarks and calculates a labeled maintenance assumption. The licensed Repliers feed supplies inline active listings when `REPLIERS_API_KEY` is configured. Otherwise, the app supplies current listing search links.
3. **Calendar documents.** Import an .ics file or connect a supported Google Calendar or Outlook iCal link. Events can prefill rent reminders, Ontario standard lease drafts and N4 preparation worksheets. The last workflow requires review of the actual overdue ledger. The monthly-rent form uses a 14-day minimum after planned hand delivery for the proposed termination date.

The **CRM Voice Agent** runs from `/dashboard/voice` and `/api/voice`. It reads the browser's saved properties and uses browser speech playback. The **VoiceOS desktop widget** is a separate entry point. VoiceOS calls Turnover's private MCP tools, displays its result card and can speak the result with **Spoken replies** enabled.

## VoiceOS setup and data flow

- From the live CRM, open **Connect VoiceOS** and choose **Create VoiceOS connection**. Copy the indicated MCP URL and the complete `Authorization` header value into a URL-based custom app in desktop VoiceOS.
- The paired endpoint is `/api/voiceos/workspace/mcp`. It uses a read-only workspace key. It exposes `list_properties`, `plan_improvements`, `find_rentals`, `list_calendar_events` and `prepare_rental_document`. The earlier `/api/voiceos/mcp` endpoint uses the sample portfolio for planning.
- Browser edits go through [portfolio-store.js](../public/dashboard/portfolio-store.js), [calendar-store.js](../public/dashboard/calendar-store.js) and [voiceos-sync.js](../public/dashboard/voiceos-sync.js). The browser pairs and syncs at `/api/voiceos/workspace` with an HTTP-only owner cookie. Its first-party GET returns the synced property count and update timestamp.
- The Vercel web project has a private Montréal Blob store linked through `BLOB_STORE_ID` and Vercel OIDC. For single-server local development, set `TURNOVER_VOICEOS_DATA_DIR` to a private directory. Keep the owner cookie, VoiceOS key and private calendar links out of Git and logs.
- [workspace-tools.ts](../src/lib/voice/workspace-tools.ts) reuses the existing planner, rental lookup and draft generator. [connector.mjs](../integrations/voiceos/connector.mjs) registers the tools and [result-widget.mjs](../integrations/voiceos/result-widget.mjs) renders the sandboxed HTML card. See [VoiceOS widget docs](https://docs.voiceos.com/integrations/widgets) and the [repo setup guide](../integrations/voiceos/README.md).

## Ten real rental leads entered

On November 28, 2026, the user's live CRM browser was populated with the 10 Toronto listings below. All addresses, bedroom counts, asking rents and head-lease amounts were checked after a reload. Another open CRM tab also showed all 10. These are lease-to-sublet **leads with unverified permission**. Each advertised starting rent was entered as a rent comparison and the head-lease amount. Listing availability and price can change. Maintenance and improvement quotes require separate figures.

| Address | Bedrooms | Advertised CAD/month | Public source |
| --- | ---: | ---: | --- |
| 77 Keewatin Ave. | Studio | $2,039 | [Greenwin](https://www.greenwin.ca/apartments-for-rent/77-keewatin-ave) |
| 88 Erskine Ave. | 1 | $1,749 | [Greenwin](https://www.greenwin.ca/apartments-for-rent/88-erskine-ave) |
| 133 Erskine Ave. | 2 | $2,500 | [Greenwin](https://www.greenwin.ca/apartments-for-rent/133-erskine-ave) |
| 2788 Keele St. | Studio | $1,598 | [Greenwin](https://www.greenwin.ca/apartments-for-rent/2788-keele-st) |
| 10 Ionview Rd. | 1 | $1,649 | [Greenwin](https://www.greenwin.ca/apartments-for-rent/10-ionview-rd) |
| 77 Huntley St. | 1 | $1,810 | [RPM](https://www.rpmsi.ca/property/huntley-apartments-77-huntley/) |
| 141 Davisville Ave. | 2 | $2,525 | [RPM](https://www.rpmsi.ca/property/davisville-village-apartments-141-davisville/) |
| 111 Davisville Ave. | 1 | $1,935 | [RPM](https://www.rpmsi.ca/property/davisville-village-apartments-111-davisville/) |
| 33 Davisville Ave. | 1 | $1,895 | [RPM](https://www.rpmsi.ca/property/davisville-village-apartments-33-davisville/) |
| 10 San Romanoway | 2 | $2,395 | [RPM](https://www.rpmsi.ca/property/san-romanoway-apartments-10-san-romanoway/) |

These records live in the user's browser. This table is also a recovery reference if the next session opens a different browser. Check for the saved addresses before entering them again.

## First follow-up

1. **Reconcile VoiceOS sync safely.** The CRM showed all 10 new leads. The paired workspace still reported **3 synced properties** on its last check, with an update timestamp of `2026-11-28T19:37:00.912Z`. The addresses of those three have not been verified. Check whether automatic sync finished and compare the cloud copy with the browser's saved records. **Sync now** writes the browser portfolio snapshot, so preserve any cloud-only records before doing that. Keep the existing key during diagnosis.
2. **Verify the installed VoiceOS app.** Ask “Use Turnover to list my saved properties and their monthly rent” using the paired app. Confirm its data includes 77 Huntley at $1,810 per month. Then check a rental-search widget and its CRM link. With an eligible property and a verified quote, test “Which upgrade has the best ROI for $1,000 CAD, including labor and cash left?” New listing leads have unverified sublet permission, so they are ineligible for improvements until the relevant permission and quote exist.
3. **Keep drafts in review.** Test a lease or rent reminder from an imported event. Confirm the N4 link opens the worksheet with the intended date and property, then enter verified ledger details before generating the worksheet.

## Verification completed

Node 24 and npm 11. `npm test` passed 24 tests, and lint, typecheck, production build and the sample HTTP and stdio checks passed. On Vercel, an isolated test verified private access, a $1,000 ROI query with $420 labor and $360 remaining, live rent and maintenance lookup, calendar-based drafts, CRM edit sync, workspace isolation and key revocation. The custom widget rendered and its link worked in a sandbox test. An acceptance test in the installed VoiceOS app is still pending.
