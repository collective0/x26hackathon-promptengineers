"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Mic, SendHorizontal, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { onAsk } from "@/lib/assistant/bus";
import { ESTIMATE_QUALIFIER, SUGGESTIONS, interpret } from "@/lib/assistant/intents";
import { browserVoiceAvailable, startBrowserVoice, type VoiceSession } from "@/lib/assistant/voice";
import { useIntroPhase } from "@/lib/intro-store";
import { storeActions } from "@/lib/store";
import { useMounted } from "@/lib/use-mounted";
import { EASE_OUT } from "@/components/ui/reveal";
import { Orb } from "./orb";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  href?: string;
  hrefLabel?: string;
};

const WELCOME: Message = {
  id: 0,
  role: "assistant",
  text: "Hello. Ask me where a budget should go, to compare properties, or what an estimate is missing. Speak, dictate with VoiceOS, or type.",
};

const TEASER_KEY = "turnover:teaser";

/**
 * The floating assistant: a pill in the corner that opens into a small
 * conversation panel. Requests are interpreted locally for now (see
 * src/lib/assistant/intents.ts) and every action is a deep link, which is the
 * same contract the VoiceOS integration uses.
 */
export function Assistant() {
  const router = useRouter();
  const phase = useIntroPhase();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [teaser, setTeaser] = useState(false);
  const mounted = useMounted();
  const nextId = useRef(1);
  const qualifierShown = useRef(false);
  const session = useRef<VoiceSession | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const ask = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      const reply = interpret(text, {
        pathname: window.location.pathname,
        search: window.location.search,
        compareIds: storeActions.getCompare(),
      });
      if (reply.effect?.kind === "track") storeActions.addTracking(reply.effect.propertyId);
      // A spoken answer never shows the footer, so the first reply carrying a
      // figure says the qualifier out loud.
      let answer = reply.text;
      if (!qualifierShown.current && /\$\d/.test(answer)) {
        qualifierShown.current = true;
        answer = `${answer} ${ESTIMATE_QUALIFIER}`;
      }
      setMessages((prev) => [
        ...prev,
        { id: nextId.current++, role: "user", text },
        { id: nextId.current++, role: "assistant", text: answer, href: reply.href, hrefLabel: reply.hrefLabel },
      ]);
      setInput("");
      setNotice(null);
      if (reply.href) router.push(reply.href);
    },
    [router],
  );

  const stopListening = useCallback(() => {
    session.current?.stop();
    session.current = undefined;
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (!browserVoiceAvailable()) {
      setNotice("This browser has no built-in voice input. Dictate with VoiceOS or type your question here.");
      inputRef.current?.focus();
      return;
    }
    setNotice(null);
    setListening(true);
    session.current = startBrowserVoice({
      onInterim: (t) => setInput(t),
      onFinal: (t) => ask(t),
      onEnd: () => setListening(false),
      onError: (m) => {
        setNotice(m);
        setListening(false);
      },
    });
    if (!session.current) setListening(false);
  }, [ask]);

  // A gentle prompt, once per session, if the assistant has not been opened.
  useEffect(() => {
    if (phase !== "done") return;
    let seen = false;
    try {
      seen = Boolean(sessionStorage.getItem(TEASER_KEY));
    } catch {
      seen = true;
    }
    if (seen) return;
    const t = window.setTimeout(() => {
      if (window.matchMedia("(min-width: 640px)").matches) setTeaser(true);
    }, 9000);
    return () => window.clearTimeout(t);
  }, [phase]);

  const dismissTeaser = useCallback(() => {
    setTeaser(false);
    try {
      sessionStorage.setItem(TEASER_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  const openPanel = useCallback(() => {
    dismissTeaser();
    setOpen(true);
  }, [dismissTeaser]);

  const closePanel = useCallback(() => {
    stopListening();
    setOpen(false);
  }, [stopListening]);

  // Requests from elsewhere on the page (hero ask bar, chips).
  useEffect(
    () =>
      onAsk(({ text, listen }) => {
        openPanel();
        if (text) ask(text);
        if (listen) startListening();
      }),
    [ask, startListening, openPanel],
  );

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 250);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closePanel]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (listening) stopListening();
    ask(input);
  };

  const visible = mounted && phase !== "intro";

  return (
    <div
      style={{ viewTransitionName: "assistant" }}
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6"
    >
      <AnimatePresence>
        {open ? (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="TurnOver assistant"
            initial={{ opacity: 0, y: 18, scale: 0.96, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 12, scale: 0.97, filter: "blur(6px)" }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            style={{ transformOrigin: "bottom right" }}
            className="pointer-events-auto flex max-h-[min(640px,calc(100dvh-120px))] w-[min(410px,calc(100vw-32px))] flex-col overflow-hidden rounded-panel border border-line bg-white shadow-float"
          >
            <header className="flex items-center gap-3 border-b border-line px-5 py-4">
              <Orb size={42} active={listening} />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[1rem] font-semibold leading-tight text-ink">TurnOver Assistant</h2>
                <p className="note truncate">Voice preview · answers from sample data</p>
              </div>
              <button type="button" className="btn btn-icon btn-sm" aria-label="Close assistant" onClick={closePanel}>
                <X strokeWidth={1.8} />
              </button>
            </header>

            <div ref={logRef} data-lenis-prevent className="flex-1 space-y-3 overflow-y-auto px-5 py-5" aria-live="polite">
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                  className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
                >
                  <div
                    className={
                      m.role === "user"
                        ? "max-w-[85%] rounded-[18px] rounded-br-md bg-ink px-4 py-2.5 text-[0.95rem] leading-relaxed text-white"
                        : "max-w-[92%] rounded-[18px] rounded-bl-md bg-mist px-4 py-3 text-[0.95rem] leading-relaxed text-ink"
                    }
                  >
                    {m.text}
                    {m.href ? (
                      <Link
                        href={m.href}
                        className="label mt-3 flex items-center gap-2 text-[0.72rem] text-bronze transition-colors duration-500 hover:text-ink"
                      >
                        {m.hrefLabel ?? "Open"}
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </Link>
                    ) : null}
                  </div>
                </motion.div>
              ))}

              {messages.length <= 3 ? (
                <div className="pt-2">
                  <p className="label mb-3 text-[0.68rem] text-soft">Try asking</p>
                  <ul className="flex flex-col items-start gap-2">
                    {SUGGESTIONS.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          onClick={() => ask(s)}
                          className="rounded-2xl border border-line px-3.5 py-2 text-left text-[0.875rem] leading-snug text-ink-2 transition-colors duration-500 hover:border-ink"
                        >
                          {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {notice ? (
              <p role="status" className="note border-t border-line bg-mist px-5 py-2.5">
                {notice}
              </p>
            ) : null}

            <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-line p-3">
              <button
                type="button"
                onClick={listening ? stopListening : startListening}
                aria-label={listening ? "Stop listening" : "Ask by voice"}
                aria-pressed={listening}
                className={`btn btn-icon h-11 w-11 flex-none ${listening ? "!bg-ink !text-white" : ""}`}
              >
                {listening ? <Square strokeWidth={2} /> : <Mic strokeWidth={1.8} />}
              </button>
              <label htmlFor="assistant-input" className="sr-only">
                Ask TurnOver
              </label>
              <input
                id="assistant-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={listening ? "Listening…" : "Ask about your portfolio"}
                autoComplete="off"
                className="field h-11 flex-1 rounded-full border-transparent bg-mist px-4"
              />
              <button type="submit" aria-label="Send" disabled={!input.trim()} className="btn btn-orb h-11 w-11 flex-none">
                <SendHorizontal strokeWidth={1.8} />
              </button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {teaser && !open ? (
          <motion.div
            key="teaser"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            style={{ transformOrigin: "bottom right" }}
            className="pointer-events-auto relative w-[min(340px,calc(100vw-32px))] rounded-[20px] border border-line bg-white p-4 pr-11 shadow-float"
          >
            <p className="font-display text-[0.9rem] font-semibold text-ink">TurnOver Assistant</p>
            <button
              type="button"
              className="mt-1 text-left text-[0.95rem] leading-relaxed text-ink-2 transition-colors duration-500 hover:text-bronze"
              onClick={() => {
                openPanel();
                ask(SUGGESTIONS[0]);
              }}
            >
              Try asking: “I have $10,000. Which of my properties should I improve?”
            </button>
            <button type="button" aria-label="Dismiss" onClick={dismissTeaser} className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full text-mute transition-colors duration-500 hover:bg-mist hover:text-ink">
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={open ? closePanel : openPanel}
        aria-expanded={open}
        aria-label={open ? "Close the TurnOver assistant" : "Open the TurnOver assistant"}
        initial={false}
        animate={visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 24, scale: 0.94 }}
        transition={{ duration: 0.9, ease: EASE_OUT, delay: phase === "reveal" ? 1.5 : 0.2 }}
        className={`flex items-center gap-3 rounded-full border border-line bg-white p-2 text-left shadow-float transition-shadow duration-700 hover:shadow-[0_4px_10px_rgba(31,30,28,0.08),0_24px_60px_rgba(31,30,28,0.2)] sm:pl-2 sm:pr-6 ${visible ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        <span className="relative">
          <Orb size={46} active={listening} />
          {teaser && !open ? <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-bronze" /> : null}
        </span>
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="font-display text-[0.95rem] font-semibold text-ink">TurnOver Assistant</span>
          <span className="text-[0.875rem] text-mute">Ask by voice or text</span>
        </span>
      </motion.button>
    </div>
  );
}
