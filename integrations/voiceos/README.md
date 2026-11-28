# Connect Turnover to VoiceOS

Use the published HTTPS address to connect from any device. For a local connection on the same computer as desktop VoiceOS, start Turnover with Node 24 and npm 11.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3000
```

## Connect in Apps → Custom → Create

Paste the MCP URL by itself to import the existing tools. Use `https://<your-host>/api/voiceos/mcp` for the published demo or `http://127.0.0.1:3000/api/voiceos/mcp` for the same computer as the local server. The read-only sample connector runs without an API key. Exact Windows screens depend on the installed build. [VoiceOS Studio quickstart](https://docs.voiceos.com/integrations/quickstart)

If Studio asks for a description, use the following with your MCP URL.

> Connect Turnover to the existing MCP server at [MCP URL]. When I ask where to invest a CAD budget, call `plan_improvements` with `budgetCad` in dollars and `objective` set to `highest-roi`. Use `list_properties` if you need property IDs. Tell me the property, upgrade, cost including labor, estimated annual ROI range and remaining cash. Identify the estimates as sample data and include the dashboard link.

In the preview, ask **“I have $10,000. Which property upgrade has the best ROI and what would I have left?”** The sample answer is window and door sealing at Maple Duplex. The work costs $1,450 CAD including $600 labor, with an estimated 24.83–41.38% annual return on the upgrade cost and $8,550 left. The dashboard link includes the budget, properties and objective.

For an HTTPS reverse proxy or tunnel, start the production app with `TURNOVER_PUBLIC_ORIGIN` set to the exact HTTPS origin, with no trailing slash. Leave the public Host header intact. The connector uses that origin for the dashboard link and checks incoming Origin headers. On Vercel, the project and deployment hostnames are recognized from the platform's system variables.

## Install from folder

If the installed client offers **Install from folder**, run `npm ci --prefix integrations/voiceos` from the project root. Select `integrations/voiceos`, which contains the manifest and a Node 24 stdio server. Keep the Turnover app running. **Local Turnover URL** defaults to `http://127.0.0.1:3000`. [Build with code](https://docs.voiceos.com/integrations/build-with-code)

## Verify

With Turnover running, `npm run voiceos:verify` uses a real MCP client on both transports. It lists the tools, runs both planning objectives, compares each result with the REST API, checks the dashboard link and checks error handling. Spoken invocation and native card rendering can be verified in the VoiceOS preview.
