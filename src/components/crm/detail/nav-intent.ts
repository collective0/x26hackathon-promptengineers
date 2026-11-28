"use client";

/**
 * Back and forward navigations restore the reader's own scroll position, so
 * the "scroll to this section" helpers stay out of the way right after one.
 */
let lastTraversal = -Infinity;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    lastTraversal = performance.now();
  });
}

export const justTraversedHistory = () => performance.now() - lastTraversal < 2000;
