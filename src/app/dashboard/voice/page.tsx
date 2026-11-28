import type { Metadata } from "next";
import { PhoneVoice } from "@/features/voice/phone-voice";
import { canTranscribeOnServer } from "@/lib/voice/transcribe";

export const metadata: Metadata = { title: "Voice mode · Turnover" };
export const dynamic = "force-dynamic";

export default async function VoicePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const propertyId = typeof params.propertyId === "string" ? params.propertyId : undefined;
  return <PhoneVoice serverSpeech={canTranscribeOnServer()} embedded={params.embedded === "1"} propertyId={propertyId} />;
}
