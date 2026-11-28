import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BlobPreconditionFailedError, del, get, put } from "@vercel/blob";
import { z } from "zod";
import { portfolioSchema } from "../../contracts/portfolio.ts";
import { validateCalendarUrl } from "../calendar/rental-calendar.ts";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const makeSecret = () => randomBytes(32).toString("hex");
const hash = /^[a-f0-9]{64}$/;
const pathFor = (id: string) => `voiceos/workspaces/${id}.json`;
export const workspaceCookie = "turnover-voiceos-owner";
export const workspaceBodyLimit = 256 * 1024;
export const calendarActionSchema = z.enum(["rent-reminder", "new-lease", "n4"]);
export const rentalEventSchema = z.object({
  id: z.string().min(1).max(70),
  title: z.string().trim().min(1).max(180),
  date: z.iso.date(),
  action: calendarActionSchema,
});
const calendarSchema = z.object({
  events: z.array(rentalEventSchema).max(120),
  sourceUrl: z.string().max(2000).refine((url) => {
    try { validateCalendarUrl(url); return true; } catch { return false; }
  }, "Use a Google Calendar or Outlook iCal subscription URL.").optional(),
});
export const workspaceUpdateSchema = z.object({
  portfolio: portfolioSchema.optional(),
  calendar: calendarSchema.extend({ sourceUrl: calendarSchema.shape.sourceUrl.nullable() }).optional(),
}).strict();
const recordSchema = z.object({
  portfolio: portfolioSchema,
  calendar: calendarSchema,
  voiceKeyHash: z.string().regex(hash),
  updatedAt: z.iso.datetime(),
});
export type VoiceWorkspace = z.infer<typeof recordSchema>;

// A file-backed workspace lets the same workflow run on a single local server.
// A Vercel deployment always uses its connected private store.
function localDirectory() {
  return process.env.VERCEL === "1" ? undefined : process.env.TURNOVER_VOICEOS_DATA_DIR;
}

export function workspaceStorageReady() {
  return usesBlob() || Boolean(localDirectory());
}

function usesBlob() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

export class WorkspaceConflictError extends Error {
  constructor() { super("The workspace changed during sync. Try again."); }
}

function readLocal(id: string, directory: string) {
  try {
    const text = readFileSync(join(directory, `${id}.json`), "utf8");
    return { value: recordSchema.parse(JSON.parse(text)), etag: digest(text) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function read(id: string) {
  if (usesBlob()) {
    const result = await get(pathFor(id), { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) return null;
    return { value: recordSchema.parse(await new Response(result.stream).json()), etag: result.blob.etag };
  }
  const directory = localDirectory();
  return directory ? readLocal(id, directory) : null;
}

async function write(id: string, workspace: VoiceWorkspace, etag?: string) {
  const contents = JSON.stringify(workspace);
  if (usesBlob()) {
    try {
      await put(pathFor(id), contents, { access: "private", contentType: "application/json",
        addRandomSuffix: false, allowOverwrite: etag !== undefined, ...(etag ? { ifMatch: etag } : {}) });
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) throw new WorkspaceConflictError();
      throw error;
    }
    return;
  }
  const directory = localDirectory();
  if (!directory) throw new Error("Workspace storage is unavailable.");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (readLocal(id, directory)?.etag !== etag) throw new WorkspaceConflictError();
  const temporary = join(directory, `${id}-${randomBytes(8).toString("hex")}.tmp`);
  try {
    writeFileSync(temporary, contents, { mode: 0o600, flag: "wx" });
    renameSync(temporary, join(directory, `${id}.json`));
  } finally { rmSync(temporary, { force: true }); }
}

export function readOwnedWorkspace(owner: string | undefined) {
  return owner && hash.test(owner) ? read(digest(owner)) : Promise.resolve(null);
}

async function updateOwnedWorkspace(owner: string, update: (value: VoiceWorkspace) => VoiceWorkspace) {
  if (!hash.test(owner)) return null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const id = digest(owner);
    const current = await read(id);
    if (!current) return null;
    const next = { ...update(current.value), updatedAt: new Date().toISOString() };
    try {
      await write(id, next, current.etag);
      return next;
    } catch (error) {
      if (!(error instanceof WorkspaceConflictError) || attempt === 2) throw error;
    }
  }
  return null;
}

export async function pairWorkspace(owner: string | undefined, data: z.infer<typeof workspaceUpdateSchema>) {
  const voiceSecret = makeSecret();
  const voiceKeyHash = digest(voiceSecret);
  if (!owner || !await updateOwnedWorkspace(owner, (value) => ({ ...value, voiceKeyHash }))) {
    owner = makeSecret();
    await write(digest(owner), {
      portfolio: data.portfolio ?? [],
      calendar: { events: data.calendar?.events ?? [], sourceUrl: data.calendar?.sourceUrl ?? undefined },
      voiceKeyHash, updatedAt: new Date().toISOString(),
    });
  }
  return { owner, token: `tv1.${digest(owner)}.${voiceSecret}` };
}

export function syncOwnedWorkspace(owner: string, patch: z.infer<typeof workspaceUpdateSchema>) {
  return updateOwnedWorkspace(owner, (value) => ({
    ...value, portfolio: patch.portfolio ?? value.portfolio,
    calendar: patch.calendar ? {
      events: patch.calendar.events,
      sourceUrl: patch.calendar.sourceUrl === null ? undefined : patch.calendar.sourceUrl ?? value.calendar.sourceUrl,
    } : value.calendar,
  }));
}

export async function removeOwnedWorkspace(owner: string | undefined) {
  const current = await readOwnedWorkspace(owner);
  if (!owner || !current) return;
  const id = digest(owner);
  if (usesBlob()) {
    try { await del(pathFor(id), { ifMatch: current.etag }); }
    catch (error) {
      if (error instanceof BlobPreconditionFailedError) throw new WorkspaceConflictError();
      throw error;
    }
  } else {
    const directory = localDirectory();
    if (directory) rmSync(join(directory, `${id}.json`), { force: true });
  }
}

export async function readVoiceWorkspace(authorization: string | null) {
  const match = authorization?.match(/^Bearer tv1\.([a-f0-9]{64})\.([a-f0-9]{64})$/i);
  if (!match) return null;
  const current = await read(match[1].toLowerCase());
  if (!current) return null;
  return timingSafeEqual(Buffer.from(current.value.voiceKeyHash, "hex"), Buffer.from(digest(match[2]), "hex"))
    ? current.value : null;
}

export function allowedVoiceOrigin(request: Request) {
  const host = request.headers.get("host")?.toLowerCase();
  if (!host) return null;
  const https = `https://${host}`;
  const deploymentHosts = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL];
  let base: string;
  if (https === process.env.TURNOVER_PUBLIC_ORIGIN || (process.env.VERCEL === "1" && deploymentHosts.includes(host))) {
    base = https;
  } else if (/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host) && process.env.VERCEL !== "1") {
    try { base = new URL(`http://${host}`).origin; } catch { return null; }
  } else {
    return null;
  }
  const origin = request.headers.get("origin");
  return origin === null || origin === base ? base : null;
}
