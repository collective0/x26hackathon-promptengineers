"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Heart, LayoutGrid, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useIntroPhase } from "@/lib/intro-store";
import { EASE_OUT } from "@/components/ui/reveal";
import { Mark, Wordmark } from "./logo";

const PROPERTY_LINKS = [
  { href: "/crm", label: "All properties", hint: "Everything in the sample dataset" },
  { href: "/crm?view=portfolio", label: "My portfolio", hint: "The three properties you own" },
  { href: "/crm?view=opportunities", label: "Opportunities", hint: "Properties you are watching or analyzing" },
  { href: "/crm?strategy=lease-sublet", label: "Lease and sublet", hint: "Only with the owner's written consent" },
];

const NAV = [
  { href: "/crm/planner", label: "Planner" },
  { href: "/crm/compare", label: "Compare" },
  { href: "/#how", label: "How it works" },
  { href: "/#principles", label: "Principles" },
];

export function SiteHeader() {
  const phase = useIntroPhase();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropOpen(false);
        setMenuOpen(false);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen]);

  const light = scrolled || menuOpen;
  const ink = light ? "text-ink" : "text-white";
  const navLink =
    "label relative py-2 text-[0.8125rem] font-medium after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-700 after:ease-out-soft hover:after:scale-x-100";

  return (
    <motion.header
      data-site-header
      style={{ viewTransitionName: "site-header" }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-700 ease-soft ${ink}`}
      initial={false}
      animate={{ opacity: phase === "intro" ? 0 : 1 }}
      transition={{ duration: 0.9, ease: EASE_OUT, delay: phase === "reveal" ? 0.15 : 0 }}
    >
      <div
        aria-hidden
        className={`absolute inset-0 transition-opacity duration-700 ease-soft ${light ? "opacity-0" : "opacity-100"} bg-[linear-gradient(180deg,rgba(12,11,10,0.5)_0%,rgba(12,11,10,0)_100%)]`}
      />
      <div
        aria-hidden
        className={`glass absolute inset-0 border-b border-line transition-opacity duration-700 ease-soft ${light ? "opacity-100" : "opacity-0"}`}
      />

      <div className="wrap relative">
        {/* Utility bar: collapses once the page scrolls */}
        <div
          className={`hidden items-center justify-between overflow-hidden border-b text-[0.875rem] transition-[height,opacity,border-color] duration-700 ease-soft md:flex ${
            light ? "h-0 border-transparent opacity-0" : "h-10 border-white/15 opacity-100"
          }`}
        >
          <p className="flex items-center gap-2.5 text-white/85">
            <span className="relative grid h-2 w-2 place-items-center">
              <span className="absolute h-2 w-2 rounded-full bg-bronze-3" />
              <span className="absolute h-2 w-2 animate-pulse-ring rounded-full bg-bronze-3" />
            </span>
            Sample dataset · Toronto, ON
            <span className="mx-2 h-3.5 w-px bg-white/25" />
            Estimates for planning, not an appraisal
          </p>
          <div className="flex items-center gap-6 text-white/85">
            <Link href="/#how" className="transition-colors duration-500 hover:text-white">
              How it works
            </Link>
            <Link href="/#principles" className="transition-colors duration-500 hover:text-white">
              Principles
            </Link>
            <span className="h-4 w-px bg-white/25" />
            <span className="label text-[0.75rem] font-medium">EN</span>
            <span className="label text-[0.75rem] font-medium">CAD</span>
          </div>
        </div>

        <div className={`flex items-center justify-between gap-6 transition-[height] duration-700 ease-soft ${light ? "h-[72px]" : "h-[80px]"}`}>
          <Link href="/" aria-label="TurnOver, home" className="flex items-center gap-3 rounded-lg">
            <span data-brand-mark className={`block transition-opacity duration-300 ${phase === "reveal" ? "opacity-0" : "opacity-100"}`}>
              <Mark size={40} strokeWidth={2.8} />
            </span>
            <Wordmark />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
            <div ref={dropRef} className="relative" onMouseEnter={() => setDropOpen(true)} onMouseLeave={() => setDropOpen(false)}>
              <button
                type="button"
                className={`${navLink} flex items-center gap-1.5 after:scale-x-100`}
                aria-expanded={dropOpen}
                aria-controls="nav-properties"
                onClick={() => setDropOpen((v) => !v)}
              >
                Properties
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-500 ${dropOpen ? "rotate-180" : ""}`} strokeWidth={1.8} />
              </button>
              <AnimatePresence>
                {dropOpen ? (
                  <motion.div
                    id="nav-properties"
                    initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                    transition={{ duration: 0.45, ease: EASE_OUT }}
                    className="absolute left-1/2 top-full w-[340px] -translate-x-1/2 pt-4"
                  >
                    <ul className="overflow-hidden rounded-[18px] border border-line bg-white p-2 text-ink shadow-float">
                      {PROPERTY_LINKS.map((l) => (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            onClick={() => setDropOpen(false)}
                            className="block rounded-xl px-4 py-3 transition-colors duration-500 hover:bg-mist"
                          >
                            <span className="block font-display text-[0.98rem] font-medium">{l.label}</span>
                            <span className="note block">{l.hint}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={navLink}>
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/crm?view=saved"
              aria-label="Saved properties"
              className="hidden h-10 w-10 place-items-center rounded-full transition-colors duration-500 hover:bg-current/10 sm:grid"
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </Link>
            <span aria-hidden className="hidden h-6 w-px bg-current opacity-40 sm:block" />
            <Link href="/crm" className="group hidden items-center gap-3 rounded-full sm:flex">
              <span className={`grid h-9 w-9 place-items-center rounded-full transition-colors duration-500 ${light ? "bg-ink/[0.07] group-hover:bg-ink/[0.14]" : "bg-white/15 group-hover:bg-white/25"}`}>
                <LayoutGrid className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <span className="label text-[0.8125rem]">Open CRM</span>
            </Link>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full lg:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X className="h-5 w-5" strokeWidth={1.8} /> : <Menu className="h-5 w-5" strokeWidth={1.8} />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="mobile-menu"
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="absolute inset-x-0 top-full h-[calc(100dvh-72px)] overflow-y-auto bg-white text-ink lg:hidden"
          >
            <nav aria-label="Mobile" className="wrap flex flex-col gap-1 py-8">
              {[...PROPERTY_LINKS.slice(0, 2), ...NAV].map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.05 + i * 0.06 }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className="block border-b border-line py-4 font-display text-[1.9rem] font-light tracking-[-0.012em]"
                  >
                    {l.label}
                  </Link>
                </motion.div>
              ))}
              <Link href="/crm" onClick={() => setMenuOpen(false)} className="btn btn-metal btn-lg mt-8 w-full">
                Open CRM
              </Link>
              <p className="note mt-6">Sample dataset · Toronto, ON. Estimates for planning, not an appraisal.</p>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
