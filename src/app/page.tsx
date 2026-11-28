import { BeyondListing } from "@/components/home/beyond-listing";
import { Briefing } from "@/components/home/briefing";
import { Hero } from "@/components/home/hero";
import { Hotspots } from "@/components/home/hotspots";
import { Intro } from "@/components/home/intro";
import { Markets } from "@/components/home/markets";
import { VoiceFirst } from "@/components/home/voice-first";

export default function HomePage() {
  return (
    <>
      {/* Intro comes first so it claims the stage before the hero mounts. */}
      <Intro />
      <Hero />
      {/* Everything below answers one spoken question. */}
      <VoiceFirst />
      <Briefing />
      <Hotspots />
      <BeyondListing />
      <Markets />
    </>
  );
}
