# Turnover

A three-person hackathon project for a voice-powered rental investment and
property management assistant. Repository: https://github.com/collective0/x26hackathon-promptengineers

## Current implementation

Next.js app with a public landing placeholder and a working sample property /
budget planner at `/dashboard`. The property and planning APIs return actual
calculations using three fictional properties and itemized sample upgrades.
Phone voice mode at `/dashboard/voice` takes a spoken or typed budget and returns
the property, improvement, all-in cost, annual ROI range and cash left. Both
desktop MCP tools and the phone planner use the same sample calculations.

## Start locally

Use Node.js 24 and npm 11:

```sh
npm ci
npm run dev
```

Open [phone voice mode](http://127.0.0.1:3000/dashboard/voice) on this computer.
Tap **Try $10,000** or ask “Which upgrade gives me the best ROI on $10,000?”
For a physical phone, open the app at a trusted HTTPS address reachable by that
phone. Keyboard input and the sample button also work when speech is unavailable.
The [desktop VoiceOS setup prompt](integrations/voiceos/README.md) uses the
MCP address on the same computer as the server.

## Phone microphone

The live demo can transcribe short recordings on its host. Start a
[Whisper.cpp server](https://github.com/ggml-org/whisper.cpp/tree/master/examples/server)
with an English model on `127.0.0.1:3017`, then set
`TURNOVER_WHISPER_PORT=3017` before starting Turnover. Turnover accepts mono PCM
clips up to 20 seconds and sends them to that loopback service. Without this
setting, the phone page can use browser speech recognition where available.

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

Each teammate clones this repository on their own machine, reads their brief,
and works on their assigned branch. The files in this checkout are not necessarily
published to GitHub yet; obtain the shared foundation commit before starting.

## Integration status

The supplied hackathon brief calls for a web app integrating VoiceOS. Its
supported integration method and judging eligibility still need confirmation
from the organizers. Typed input may be used to develop the core flow, but must
not be presented as a working VoiceOS integration. Ray-Ban support is a separate
mobile/hardware integration and is a later milestone.
