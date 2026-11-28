const connectionKey = "turnover:voiceos-connected:1";
export const workspaceChangeEvent = "turnover-voiceos-sync";
const endpoint = "/api/voiceos/workspace";
let pendingSync = Promise.resolve();

export function setVoiceOSConnection(connected) {
  try {
    if (connected) window.localStorage.setItem(connectionKey, "1");
    else window.localStorage.removeItem(connectionKey);
  } catch { /* The browser can disable storage. */ }
}

function connectedHere() {
  try { return window.localStorage.getItem(connectionKey) === "1"; }
  catch { return false; }
}

/** @param {string} method @param {object} [payload] */
export async function voiceOSWorkspaceRequest(method, payload) {
  const body = payload === undefined ? undefined : JSON.stringify(payload);
  const response = await fetch(endpoint, {
    method, headers: body ? { "Content-Type": "application/json" } : undefined, body, cache: "no-store",
    keepalive: Boolean(body && new TextEncoder().encode(body).byteLength < 60000),
  });
  const data = await response.json();
  if (response.status === 401) setVoiceOSConnection(false);
  if (!response.ok || !data.ok) throw new Error(data.error || "VoiceOS workspace sync failed.");
  return data;
}

/** @param {object} patch @param {{ quiet?: boolean }} [options] */
export function syncVoiceOSWorkspace(patch, { quiet = false } = {}) {
  if (!quiet && !connectedHere()) return;
  pendingSync = pendingSync.then(async () => {
    try {
      const data = await voiceOSWorkspaceRequest("PUT", patch);
      setVoiceOSConnection(true);
      window.dispatchEvent(new CustomEvent(workspaceChangeEvent, { detail: { updatedAt: data.updatedAt } }));
    } catch (error) {
      // A quiet sync from a browser that was never paired has nothing to report.
      if (quiet && !connectedHere()) return;
      const message = error instanceof Error ? error.message : "VoiceOS workspace sync failed.";
      window.dispatchEvent(new CustomEvent(workspaceChangeEvent, { detail: { error: message } }));
    }
  });
}
