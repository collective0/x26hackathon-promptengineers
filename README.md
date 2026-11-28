# Turnover

A three-person hackathon project for a voice-powered rental investment and
property management assistant. Repository: https://github.com/collective0/x26hackathon-promptengineers

## Try the MVP

Open the [live workspace](https://x26hackathon-promptengineers.vercel.app/dashboard).

- **Portfolio and voice.** Use **Add address** in the CRM to save an Ontario property and its figures. Open **Voice Agent** from the CRM menu or **Ask about this property** from an address to preselect it. Add upgrade quotes with materials, labor and estimated net benefit to compare returns. The CRM, quote planner, calendar and web voice agent use the same records in this browser.
- **Rental search.** Select a nearby city and unit size or ask by voice. Turnover fetches the latest published Statistics Canada asking rent and applies an editable maintenance reserve. Use current REALTOR.ca listing searches and compare a candidate’s price, expenses and monthly cash flow. A licensed Repliers feed can populate listing cards when `REPLIERS_API_KEY` is configured.
- **Calendar and documents.** Connect a Google or Outlook iCal subscription or import an `.ics` file. Select a rental event to start a payment reminder, prefilled unsigned Ontario standard lease or Form N4 preparation worksheet. Enter the tenant and confirm the dates and ledger before downloading. Drafts require review before signature or service.

## Start locally

Use Node.js 24 and npm 11:

```sh
npm ci
npm run dev
```

Open [phone voice mode](http://127.0.0.1:3000/dashboard/voice) on this computer.
Tap **Try sample plan** to explore an example, or ask “Which upgrade gives me the best ROI on $10,000?” after saving your properties and quotes.
For a physical phone, open the app at a trusted HTTPS address reachable by that
phone. Keyboard input and the sample button also work when speech is unavailable.
The [desktop VoiceOS setup](integrations/voiceos/README.md) uses the public MCP
URL. Turn on spoken replies in VoiceOS Agent Mode to hear its answers.

## Phone microphone

The Vercel app transcribes short English clips on the device, with a one-time
model download on first use. Browser speech synthesis reads the answer. A local
demo can transcribe recordings on its host. Start a
[Whisper.cpp server](https://github.com/ggml-org/whisper.cpp/tree/master/examples/server)
with an English model on `127.0.0.1:3017`, then set
`TURNOVER_WHISPER_PORT=3017` before starting Turnover. Turnover accepts mono PCM
clips up to 20 seconds and sends them to that loopback service.

```sh
npm run lint
npm run typecheck
npm run build
npm test
```

## Team handoff

- [Rayan: functionality and integration](docs/team/RAYAN.md)
- [Website teammate](docs/team/WEBSITE.md)
- [App UI and product teammate](docs/team/APP_UI_PRODUCT.md)
- [Shared project plan and contracts](PROJECT.md)
- [VoiceOS integration research](docs/VOICEOS_RESEARCH.md)
- [Codex and Claude team kickoff](docs/team/START_HERE.md)
- [VoiceOS connector setup](integrations/voiceos/README.md)

Clone the shared GitHub repository and check out the branch assigned to your role.

## Integration status

The supplied hackathon brief calls for a web app integrating VoiceOS. Its
supported integration method and judging eligibility still need confirmation
from the organizers. Typed input may be used to develop the core flow, but must
not be presented as a working VoiceOS integration. Ray-Ban support is a separate
mobile/hardware integration and is a later milestone.
