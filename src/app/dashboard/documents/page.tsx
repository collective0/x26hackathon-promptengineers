import Link from "next/link";
import { DocumentsWorkspace } from "@/features/documents/documents-workspace";
import { torontoDate } from "@/lib/calendar/rental-calendar";
import { z } from "zod";

export const dynamic = "force-dynamic";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const selection = z.object({ action: z.enum(["rent-reminder", "new-lease", "n4"]), date: z.iso.date(), propertyId: z.uuid() }).safeParse(params);
  const voiceEvent = selection.success ? {
    id: "voiceos-selection", title: "VoiceOS calendar selection", date: selection.data.date, action: selection.data.action,
  } : undefined;
  return <main className="mx-auto max-w-4xl space-y-5 px-5 py-9">
    <Link href="/dashboard" className="font-semibold underline">Dashboard</Link>
    <h1 className="text-3xl font-bold">Calendar and rental documents</h1>
    <DocumentsWorkspace today={torontoDate()} voiceEvent={voiceEvent} initialPropertyId={selection.data?.propertyId} />
  </main>;
}
