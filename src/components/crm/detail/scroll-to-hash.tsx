"use client";

import { useEffect } from "react";
import { usePrefersReducedMotion } from "@/lib/use-mounted";
import { justTraversedHistory } from "./nav-intent";

/**
 * The body streams in after the hero, so a link such as /crm/slug#rent first
 * lands on the placeholder. Once the real sections exist, line the page up
 * with the section the link asked for.
 */
export function ScrollToHash() {
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id || justTraversedHistory()) return;
    // ?focus=missing has its own, more specific target.
    if (new URLSearchParams(window.location.search).get("focus") === "missing") return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - offset) < 12) return;
      el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return null;
}
