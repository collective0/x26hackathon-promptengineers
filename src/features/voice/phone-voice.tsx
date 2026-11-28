"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { VoiceAnswer } from "@/lib/voice/property-question";
import { encodeQuestionWav, MAX_QUESTION_SECONDS, QUESTION_SAMPLE_RATE } from "@/lib/voice/wav";
import { openMicrophone, type MicrophoneSession } from "./microphone";
import { readPortfolio, usePortfolio } from "@/features/portfolio/portfolio-storage";
import { createBrowserTranscriber } from "./browser-speech";
import styles from "./phone-voice.module.css";

type Phase = "idle" | "requesting" | "listening" | "meter" | "thinking" | "speaking";
const labels: Record<Phase, string> = {
  idle: "Tap to talk", requesting: "Cancel microphone request", listening: "Finish speaking",
  meter: "Stop microphone", thinking: "Cancel request", speaking: "Stop reading",
};
const states: Record<Phase, string> = {
  idle: "Ready", requesting: "Opening microphone…", listening: "Listening…",
  meter: "Microphone is live", thinking: "Comparing upgrades…", speaking: "Reading your plan…",
};
const example = "Use the sample portfolio. I have $10,000. Which property upgrade gives me the best ROI and how much cash would I have left?";

async function decodeRecording(clip: Blob) {
  const decoder = new OfflineAudioContext(1, 1, QUESTION_SAMPLE_RATE);
  const audio = await decoder.decodeAudioData(await clip.arrayBuffer());
  const samples = audio.getChannelData(0);
  if (!samples.some((sample) => Math.abs(sample) > 0.003)) throw new Error("I didn’t hear a question. Tap the sphere to try again.");
  return Float32Array.from(samples.subarray(0, QUESTION_SAMPLE_RATE * MAX_QUESTION_SECONDS));
}

export function PhoneVoice({ serverSpeech, embedded, propertyId }: { serverSpeech: boolean; embedded: boolean; propertyId?: string }) {
  const portfolio = usePortfolio();
  const selectedProperty = portfolio.find((entry) => entry.id === propertyId);
  const fullVoicePath = selectedProperty ? `/dashboard/voice?propertyId=${encodeURIComponent(selectedProperty.id)}` : "/dashboard/voice";
  const [phase, setPhase] = useState<Phase>("idle");
  const [typing, setTyping] = useState(false);
  const [question, setQuestion] = useState("");
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState<VoiceAnswer | null>(null);
  const [message, setMessage] = useState("");
  const [decoding, setDecoding] = useState(false);
  const orb = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const mic = useRef<MicrophoneSession | null>(null);
  const pending = useRef<AbortController | null>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const transcriber = useRef<ReturnType<typeof createBrowserTranscriber> | null>(null);

  function release() {
    mic.current?.cancel(); mic.current = null;
    pending.current?.abort(); pending.current = null;
    if (speech.current) {
      speech.current.onend = speech.current.onerror = null;
      speech.current = null;
      window.speechSynthesis?.cancel();
    }
  }
  useEffect(() => {
    const suspend = () => { if (document.hidden) { release(); setPhase("idle"); } };
    document.addEventListener("visibilitychange", suspend);
    return () => { document.removeEventListener("visibilitychange", suspend); release(); transcriber.current?.close(); };
  }, []);
  useEffect(() => { if (typing) input.current?.focus(); }, [typing]);

  function readAloud(text: string) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-CA";
    speech.current = utterance;
    utterance.onend = utterance.onerror = () => {
      if (speech.current === utterance) { speech.current = null; setPhase("idle"); }
    };
    setPhase("speaking");
    window.speechSynthesis.speak(utterance);
  }

  async function ask(input: string | Blob, spoken = false) {
    const typed = typeof input === "string";
    const questionText = typed ? input.trim() : "";
    if (typed && !questionText) return;
    release();
    const controller = new AbortController();
    pending.current = controller;
    setPhase("thinking"); setTyping(false); setDraft(questionText); setAnswer(null); setMessage("");
    setDecoding(!typed);
    try {
      let transcript = questionText;
      if (!typed) {
        const samples = await decodeRecording(input);
        if (controller.signal.aborted) return;
        if (serverSpeech) {
          const recording = await fetch("/api/voice?mode=transcribe", {
            method: "POST", headers: { "Content-Type": "audio/wav" }, body: encodeQuestionWav(samples), signal: controller.signal,
          });
          const result = await recording.json();
          if (!recording.ok || !result.ok || typeof result.transcript !== "string") throw new Error(result.error?.message || "The question could not be transcribed.");
          transcript = result.transcript;
        } else {
          if (!transcriber.current || transcriber.current.closed) transcriber.current = createBrowserTranscriber();
          transcript = await transcriber.current.recognize(samples, controller.signal);
        }
        if (controller.signal.aborted) return;
        if (!transcript || !/[a-z0-9]/i.test(transcript) || /^\[[^\]]*\]$/.test(transcript)) throw new Error("I didn’t catch a complete question. Tap the sphere to try again.");
        setDraft(transcript);
        setDecoding(false);
      }
      const response = await fetch("/api/voice", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: transcript, portfolio: readPortfolio(), propertyId, portfolioMode: "saved" }), signal: controller.signal });
      const body = await response.json();
      if (!response.ok || !body.ok) throw new Error(body.error?.message || "Your plan could not be calculated.");
      if (controller.signal.aborted) return;
      if (typeof body.transcript === "string") setDraft(body.transcript);
      setAnswer(body.data); setPhase("idle");
      if (spoken) readAloud(body.data.text);
    } catch (error) {
      if (!controller.signal.aborted) { setMessage(error instanceof Error ? error.message : "Try your question again."); setPhase("idle"); }
    } finally { if (pending.current === controller) pending.current = null; }
  }

  function talk() {
    if (phase === "listening" || phase === "meter") { mic.current?.finish(); return; }
    if (phase !== "idle") { release(); setPhase("idle"); return; }
    setTyping(false); setMessage(""); setAnswer(null); setDraft(""); setPhase("requesting");
    let finished = false;
    const session = openMicrophone({
      onLevel: (value) => orb.current?.style.setProperty("--mic-level", value.toFixed(3)),
      onReady: (canTranscribe) => {
        setPhase(canTranscribe ? "listening" : "meter");
        if (!canTranscribe) setMessage("Your browser can show mic levels. Use Type a question or keyboard dictation to send a budget.");
      },
      onDraft: setDraft,
      onFinish: (text, issue) => {
        finished = true; mic.current = null; setPhase("idle");
        if (issue) { setMessage(issue); setTyping(true); }
        if (text) void ask(text, true);
      },
      onRecording: (clip) => {
        finished = true; mic.current = null;
        void ask(clip, true);
      },
    }, true);
    if (!finished) mic.current = session;
  }

  return (
    <main className={styles.page} data-phase={phase} data-embedded={embedded || undefined}>
      <div className={styles.frame}>
        <header className={styles.top}>
          {embedded
            ? <Link href={fullVoicePath} target="_top">Open full screen <span aria-hidden="true">↗</span></Link>
            : <><Link href="/dashboard"><span aria-hidden="true">‹</span> Back to CRM</Link><span>Turnover</span></>}
        </header>
        <section className={styles.stage} aria-labelledby="voice-title">
          <div className={styles.intro}>
            <h1 id="voice-title">Portfolio voice</h1>
            <p>Ask about rents, monthly costs, or the best upgrade for your budget.</p>
          </div>
          <button type="button" className={styles.talk} onClick={talk} aria-label={labels[phase]}>
            <span ref={orb} className={styles.orb} aria-hidden="true"><span className={styles.surface}><span className={styles.cloud} /></span></span>
            <span className={styles.talkLabel}>{labels[phase]}</span>
          </button>
          <p className={styles.status} role="status">{phase === "idle"
            ? (selectedProperty ? `Selected property · ${selectedProperty.address}` : portfolio.length ? "Your CRM properties · CAD" : "Add a CRM property or ask about a rental market.")
            : phase === "thinking" && decoding ? (serverSpeech ? "Transcribing your question…" : "Transcribing on this device…") : states[phase]}</p>
          {phase === "listening" && <p className={styles.status}>{serverSpeech
            ? "Tap when you finish. Turnover transcribes this clip on the demo server."
            : "Tap when you finish. First use downloads an English speech model."}</p>}
        </section>
        <section className={styles.controls} aria-label="Your question and answer">
          {message && <p role="status" className={styles.note}>{message}</p>}
          {draft && <p className={styles.transcript}>{draft}</p>}
          {answer && <div className={styles.answer} aria-live="polite">
            <p>{answer.text}</p>
            <div className="flex flex-wrap items-center gap-4">
              {answer.dashboardPath && <Link href={answer.dashboardPath} target={embedded ? "_top" : undefined}>{answer.dashboardPath.startsWith("/dashboard/discover")
                ? "View rental opportunities" : answer.dashboardPath === "/dashboard" ? "Open CRM" : answer.dashboardPath === "/dashboard/portfolio" ? "Open portfolio" : "View itemized plan"} <span aria-hidden="true">↗</span></Link>}
              <button className="min-h-11 underline" type="button" onClick={() => {
                release(); setPhase("idle"); readAloud(answer.text);
              }}>Read answer aloud</button>
            </div>
          </div>}
          {typing ? <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void ask(question); }}>
            <label htmlFor="voice-question">Your question</label>
            <div><input id="voice-question" ref={input} maxLength={500} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Where should I invest $10,000?" required />
              <button type="submit" disabled={!question.trim()}>Ask</button></div>
          </form> : <div className={styles.actions}>
            <button type="button" onClick={() => { release(); setPhase("idle"); setTyping(true); setMessage(""); }}>Type a question</button>
            <button type="button" onClick={() => void ask(example)}>Try sample plan <span aria-hidden="true">↗</span></button>
          </div>}
        </section>
      </div>
    </main>
  );
}
