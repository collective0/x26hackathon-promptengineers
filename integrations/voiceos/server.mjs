import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createTurnoverServer } from "./connector.mjs";

try {
  const server = await createTurnoverServer(process.env.TURNOVER_BASE_URL || "http://127.0.0.1:3000");
  await server.connect(new StdioServerTransport());
} catch {
  // stdout is reserved for MCP messages; do not log configuration or secrets.
  console.error("Turnover connector could not start. Check Node 24, dependencies and the Local Turnover URL setting.");
  process.exitCode = 1;
}
