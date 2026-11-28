import type { Metadata } from "next";
import { PhoneVoice } from "@/features/voice/phone-voice";
import { canTranscribeOnServer } from "@/lib/voice/transcribe";

export const metadata: Metadata = { title: "Voice mode · Turnover" };
export const dynamic = "force-dynamic";

export default function VoicePage() {
  return <PhoneVoice serverSpeech={canTranscribeOnServer()} />;
}
