import { BeyondListing } from "@/components/home/beyond-listing";
import { Closing } from "@/components/home/closing";
import { Featured } from "@/components/home/featured";
import { Hero } from "@/components/home/hero";
import { Hotspots } from "@/components/home/hotspots";
import { HowItWorks } from "@/components/home/how-it-works";
import { Intro } from "@/components/home/intro";
import { Markets } from "@/components/home/markets";
import { Principles } from "@/components/home/principles";

export default function HomePage() {
  return (
    <>
      {/* Intro comes first so it claims the stage before the hero mounts. */}
      <Intro />
      <Hero />
      <BeyondListing />
      <Markets />
      <Featured />
      <Hotspots />
      <HowItWorks />
      <Principles />
      <Closing />
    </>
  );
}
