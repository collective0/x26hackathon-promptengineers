"use client";

import { useEffect, useState } from "react";
import { readPortfolio } from "@/features/portfolio/portfolio-storage";
import { readSavedPortfolioText } from "../../../public/dashboard/portfolio-store.js";
import { voiceOSCalendarSnapshot } from "../../../public/dashboard/calendar-store.js";
import { setVoiceOSConnection, voiceOSWorkspaceRequest, workspaceChangeEvent } from "../../../public/dashboard/voiceos-sync.js";

const button = "rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50";
const field = "block w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm";
type Credentials = { url: string; token: string };
type Status = { connected: boolean; updatedAt?: string; properties?: number; events?: number };

export function VoiceOSConnection() {
  const [status, setStatus] = useState<Status | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    function refresh() {
      void voiceOSWorkspaceRequest("GET").then((data) => {
        if (!active) return;
        setStatus(data);
        setVoiceOSConnection(data.connected);
      }).catch((reason: Error) => { if (active) setError(reason.message); });
    }
    function observe(event: Event) {
      const { error } = (event as CustomEvent<{ error?: string }>).detail;
      if (error) setError(error);
      else refresh();
    }
    refresh();
    window.addEventListener(workspaceChangeEvent, observe);
    return () => { active = false; window.removeEventListener(workspaceChangeEvent, observe); };
  }, []);

  async function change(method: "POST" | "PUT" | "DELETE") {
    setBusy(true); setError(""); setMessage("");
    try {
      const calendar = voiceOSCalendarSnapshot();
      const snapshot = method === "DELETE" ? undefined : {
        portfolio: method === "POST" || readSavedPortfolioText() !== null ? readPortfolio() : undefined,
        calendar: method === "POST" || calendar.events.length || calendar.sourceUrl ? calendar : undefined,
      };
      if (method === "PUT" && !snapshot?.portfolio && !snapshot?.calendar) {
        setMessage("There are no saved edits in this browser to sync.");
        return;
      }
      const result = await voiceOSWorkspaceRequest(method, snapshot);
      if (method === "POST") setCredentials({ url: result.url, token: result.token });
      if (method === "DELETE") setCredentials(null);
      setVoiceOSConnection(method !== "DELETE");
      setStatus(await voiceOSWorkspaceRequest("GET"));
      setMessage(method === "DELETE" ? "VoiceOS access removed."
        : method === "POST" ? "VoiceOS connection key created." : "Saved CRM records are synced.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "VoiceOS setup failed."); }
    finally { setBusy(false); }
  }

  async function copy(text: string, name: string) {
    try { await navigator.clipboard.writeText(text); setMessage(`${name} copied.`); }
    catch { setError("Clipboard access is unavailable. Select the field to copy it."); }
  }

  return <div className="space-y-5">
    <section className="space-y-4 rounded-xl border border-slate-300 bg-white p-5">
      <p>Connect your saved properties, upgrade quotes, and rental calendar to VoiceOS on your computer. Edits you make in this browser sync when connected.</p>
      {status && <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={button} disabled={busy} onClick={() => void change("POST")}>
          {status.connected ? "Replace VoiceOS key" : "Create VoiceOS connection"}
        </button>
        {status.connected && <>
          <button type="button" className="underline" disabled={busy} onClick={() => void change("PUT")}>Sync now</button>
          <button type="button" className="underline" disabled={busy} onClick={() => void change("DELETE")}>Disconnect</button>
        </>}
      </div>}
      {status?.connected && <p className="text-sm text-slate-700">
        {status.properties ?? 0} synced properties · {status.events ?? 0} imported rental events
      </p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className="text-red-800">{error}</p>}
    </section>
    {credentials && <section className="space-y-3 rounded-xl border border-slate-300 bg-white p-5">
      <h2 className="text-xl font-semibold">Add Turnover to VoiceOS</h2>
      <p>In VoiceOS, add a custom app using the URL below. Under headers, add <code>Authorization</code> and paste the header value.</p>
      <label className="block">MCP URL<input className={field} readOnly value={credentials.url} /></label>
      <button type="button" className="underline" onClick={() => void copy(credentials.url, "MCP URL")}>Copy URL</button>
      <label className="block">Authorization header value<input type="password" autoComplete="off" className={field} readOnly value={`Bearer ${credentials.token}`} /></label>
      <button type="button" className="underline" onClick={() => void copy(`Bearer ${credentials.token}`, "Authorization header")}>Copy header value</button>
    </section>}
  </div>;
}
