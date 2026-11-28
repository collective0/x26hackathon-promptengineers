# Connect Turnover to VoiceOS

## Use your CRM in desktop VoiceOS

1. Open **Connect VoiceOS** from the CRM, then choose **Create VoiceOS connection**. This syncs the properties, quotes and rental events in this browser to the private workspace.
2. In VoiceOS, add a custom app using the listed **MCP URL**. Add a header named `Authorization` and paste the copied value including `Bearer`.
3. In Agent Mode, ask **“Use Turnover to find the best upgrade for $1,000 CAD, including labor and cash left.”** The Turnover widget shows the result and opens the itemized plan in the CRM.

Try **“I have $3,000 left over. Which upgrade on which property gives the best ROI?”** Turnover compares your saved quotes with estimates for each property's missing amenities. The estimates are scaled to the unit's rent, bedrooms, condition and **area quality index**, which counts nearby OpenStreetMap transit, groceries, schools, parks, pharmacies and cafés. Record amenities when you edit a property, and use **Score area** to add the index. The widget shows the best upgrade, its labor, ROI, cash left and the next-best options.

Try **“Find sublet leads near me and tell me the rent I could charge and the maintenance”**. `find_rentals` compares each saved lead with the Statistics Canada asking rent for its own unit size and ranks them by monthly spread. Set `REPLIERS_API_KEY` on the deployment to add active listings.

Try **“Find homes to buy or lease near my London property and estimate rent and maintenance”** or **“Find my next lease signing and prepare its lease draft.”** Import a rental .ics calendar in **Documents**, or connect a Google Calendar or Outlook iCal feed to refresh it when VoiceOS asks. VoiceOS can also open a prefilled N4 preparation worksheet for review of recorded overdue rent.

Edits made in the paired browser sync to VoiceOS. Use **Sync now** to retry a failed sync, **Replace VoiceOS key** to revoke the prior key, or **Disconnect** to remove VoiceOS access and the synced copy. Use the paired CRM browser to open a detailed plan or download a prepared form. Desktop VoiceOS can read its replies aloud when **Spoken replies** is enabled.

On Vercel, connect a **private Blob store** to the web project. The connection sets `BLOB_STORE_ID` for Vercel OIDC authentication. For a single local server, set `TURNOVER_VOICEOS_DATA_DIR` to a private directory before starting Turnover.

## Sample integration

Use the published HTTPS address to connect from any device. For a local connection on the same computer as desktop VoiceOS, start Turnover with Node 24 and npm 11.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3000
```

## Connect in Apps → Custom → Create

Paste the MCP URL by itself to import the existing tools. Use `https://x26hackathon-promptengineers.vercel.app/api/voiceos/mcp` for the published demo or `http://127.0.0.1:3000/api/voiceos/mcp` for the same computer as the local server. Exact Windows screens depend on the installed build. [VoiceOS Studio quickstart](https://docs.voiceos.com/integrations/quickstart)

If Studio asks for a description, use the following with your MCP URL.

> Connect Turnover to the existing MCP server at [MCP URL]. When I ask where to invest a CAD budget, call `plan_improvements` with `budgetCad` in dollars and `objective` set to `highest-roi`. Use `list_properties` if you need property IDs. Tell me the property, upgrade, cost including labor, estimated annual ROI range and remaining cash. Identify the estimates as sample data and include the dashboard link.

In the preview, ask **“I have $10,000. Which property upgrade has the best ROI and what would I have left?”** The sample answer is window and door sealing at Maple Duplex. The work costs $1,450 CAD including $600 labor, with an estimated 24.83–41.38% annual return on the upgrade cost and $8,550 left. The dashboard link includes the budget, properties and objective.

Try **“Find two-bedroom properties to buy or lease near London, Ontario. Use Turnover for the latest asking rent and maintenance estimate, then find current listings with source links.”** The `find_rentals` tool returns the market and source links. VoiceOS can use web search for active listings when the licensed feed is absent. Enable **Spoken replies** in VoiceOS Agent Mode to hear answers. [VoiceOS spoken replies](https://www.voiceos.com/use-cases/writing-with-low-vision)

Open the web voice page for ROI calculations against the real property figures and quotes saved in that browser.

For an HTTPS reverse proxy or tunnel, start the production app with `TURNOVER_PUBLIC_ORIGIN` set to the exact HTTPS origin, with no trailing slash. Leave the public Host header intact. The connector uses that origin for the dashboard link and checks incoming Origin headers. On Vercel, the project and deployment hostnames are recognized from the platform's system variables.

## Install from folder

If the installed client offers **Install from folder**, run `npm ci --prefix integrations/voiceos` from the project root. Select `integrations/voiceos`, which contains the manifest and a Node 24 stdio server. Keep the Turnover app running. **Local Turnover URL** defaults to `http://127.0.0.1:3000`. [Build with code](https://docs.voiceos.com/integrations/build-with-code)

## Verify

With Turnover running, `npm run voiceos:verify` uses a real MCP client on both transports. It lists the tools, runs both planning objectives, compares each result with the REST API, checks the dashboard link and checks error handling. Spoken invocation and native card rendering can be verified in the VoiceOS preview.
