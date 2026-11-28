import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import manifest from "./voiceos.integration.json" with { type: "json" };
import previews from "./voiceos.integration.preview.json" with { type: "json" };
import { validateBaseUrl } from "./connector.mjs";

const base = validateBaseUrl(process.env.TURNOVER_BASE_URL || "http://127.0.0.1:3000");
const directPortfolio = await (await fetch(new URL("/api/properties", base))).json();
assert.equal(directPortfolio.ok, true);
const ids = directPortfolio.data.properties.map((p) => p.id);

async function verify(label, transport) {
  const client = new Client({ name: "turnover-verifier", version: "0.1.0" });
  async function call(name, args) {
    const result = await client.callTool({ name, arguments: args });
    assert.notEqual(result.isError, true, JSON.stringify(result.content));
    const data = JSON.parse(result.content.find((item) => item.type === "text").text);
    assert.equal(data.dataMode, "sample");
    assert.equal(data._voiceos_glance.blocks.length, previews.tools[name].expectedGlanceBlocks);
    return data;
  }
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), manifest.tools.map((t) => t.name).sort());
    for (const tool of tools) {
      const declared = manifest.tools.find((t) => t.name === tool.name);
      assert.equal(tool.description, declared.description);
      assert.deepEqual(Object.keys(tool.inputSchema.properties).sort(), Object.keys(declared.inputSchema.properties).sort());
      assert.deepEqual((tool.inputSchema.required ?? []).toSorted(), (declared.inputSchema.required ?? []).toSorted());
    }
    assert.deepEqual((await call("list_properties", {})).properties, directPortfolio.data.properties);
    for (const objective of [undefined, "annual-income"]) {
      const plan = await call("plan_improvements", { ...previews.tools.plan_improvements.args, objective });
      const expectedObjective = objective ?? "highest-roi";
      const direct = await (await fetch(new URL("/api/budget-plan", base), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budgetCents: 1000000, propertyIds: ids, objective: expectedObjective }),
      })).json();
      const { dashboardUrl, notice, _voiceos_glance, ...result } = plan;
      assert.ok(notice && _voiceos_glance);
      assert.deepEqual(result, direct.data);
      const url = new URL(dashboardUrl);
      assert.equal(url.origin, base);
      assert.equal(url.searchParams.get("objective"), expectedObjective);
      const page = await fetch(url);
      assert.equal(page.status, 200);
      assert.ok((await page.text()).includes(plan.recommendations[0].title));
    }
    for (const args of [{ budgetCad: -1 }, { budgetCad: 100, propertyIds: ["unknown"] }]) {
      assert.equal((await client.callTool({ name: "plan_improvements", arguments: args })).isError, true);
    }
    console.log(`PASS ${label}: listings, both planning objectives, API equality, dashboard links and validation.`);
  } finally { await client.close(); }
}

await verify("HTTP", new StreamableHTTPClientTransport(new URL("/api/voiceos/mcp", base)));
await verify("stdio", new StdioClientTransport({
  command: process.execPath, args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
  env: { TURNOVER_BASE_URL: base }, stderr: "pipe",
}));
