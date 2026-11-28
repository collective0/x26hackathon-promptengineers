import Link from "next/link";
import { DocumentsWorkspace } from "@/features/documents/documents-workspace";
import { torontoDate } from "@/lib/calendar/rental-calendar";

export const dynamic = "force-dynamic";

export default function DocumentsPage() {
  return <main className="mx-auto max-w-4xl space-y-5 px-5 py-9">
    <Link href="/dashboard" className="font-semibold underline">Dashboard</Link>
    <h1 className="text-3xl font-bold">Calendar and rental documents</h1>
    <DocumentsWorkspace today={torontoDate()} />
  </main>;
}
