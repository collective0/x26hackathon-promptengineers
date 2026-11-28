import Link from "next/link";
import { VoiceOSConnection } from "@/features/voice/voiceos-connection";

export default function VoiceOSPage() {
  return <main className="mx-auto max-w-3xl space-y-5 px-5 py-9">
    <Link href="/dashboard" className="font-semibold underline">Dashboard</Link>
    <h1 className="text-3xl font-bold">Connect VoiceOS</h1>
    <VoiceOSConnection />
  </main>;
}
