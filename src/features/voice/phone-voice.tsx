"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { VoiceAnswer } from "@/lib/voice/property-question";
import { encodeQuestionWav, QUESTION_SAMPLE_RATE } from "@/lib/voice/wav";
import { openMicrophone, type MicrophoneSession } from "./microphone";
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
const example = "I have $10,000. Which property upgrade gives me the best ROI and how much cash would I have left?";

async function decodeRecording(clip: Blob) {
  const decoder = new OfflineAudioContext(1, 1, QUESTION_SAMPLE_RATE);
  const audio = await decoder.decodeAudioData(await clip.arrayBuffer());
  return encodeQuestionWav(audio.getChannelData(0));
}

export function PhoneVoice({ serverSpeech }: { serverSpeech: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [typing, setTyping] = useState(false);
  const [question, setQuestion] = useState("");
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState<VoiceAnswer | null>(null);
  const [message, setMessage] = useState("");
  const orb = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const mic = useRef<MicrophoneSession | null>(null);
  const pending = useRef<AbortController | null>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);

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
    return () => { document.removeEventListener("visibilitychange", suspend); release(); };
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
    try {
      const payload = typed ? JSON.stringify({ question: questionText }) : await decodeRecording(input);
      if (controller.signal.aborted) return;
      const response = await fetch("/api/voice", { method: "POST", headers: { "Content-Type": typed ? "application/json" : "audio/wav" },
        body: payload, signal: controller.signal });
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
    }, serverSpeech);
    if (!finished) mic.current = session;
  }

  return (
    <main className={styles.page} data-phase={phase}>
      <div className={styles.frame}>
        <header className={styles.top}>
          <Link href="/dashboard"><span aria-hidden="true">‹</span> Dashboard</Link>
          <span>Turnover</span>
        </header>
        <section className={styles.stage} aria-labelledby="voice-title">
          <div className={styles.intro}>
            <h1 id="voice-title">Portfolio voice</h1>
            <p>Ask which upgrade makes the most of your budget.</p>
          </div>
          <button type="button" className={styles.talk} onClick={talk} aria-label={labels[phase]}>
            <span ref={orb} className={styles.orb} aria-hidden="true"><span className={styles.surface}><span className={styles.cloud} /></span></span>
            <span className={styles.talkLabel}>{labels[phase]}</span>
          </button>
          <p className={styles.status} role="status">{phase === "idle" ? "Sample portfolio · CAD" : states[phase]}</p>
          {serverSpeech && phase === "listening" && <p className={styles.status}>Tap the sphere when you finish. Turnover transcribes this clip on the demo server.</p>}
        </section>
        <section className={styles.controls} aria-label="Your question and answer">
          {message && <p role="status" className={styles.note}>{message}</p>}
          {draft && <p className={styles.transcript}>{draft}</p>}
          {answer && <div className={styles.answer} aria-live="polite">
            <p>{answer.text}</p>
            {answer.dashboardPath && <Link href={answer.dashboardPath}>View itemized plan <span aria-hidden="true">↗</span></Link>}
          </div>}
          {typing ? <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void ask(question); }}>
            <label htmlFor="voice-question">Your question</label>
            <div><input id="voice-question" ref={input} maxLength={500} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Where should I invest $10,000?" required />
              <button type="submit" disabled={!question.trim()}>Ask</button></div>
          </form> : <div className={styles.actions}>
            <button type="button" onClick={() => { release(); setPhase("idle"); setTyping(true); setMessage(""); }}>Type a question</button>
            <button type="button" onClick={() => void ask(example)}>Try $10,000 <span aria-hidden="true">↗</span></button>
          </div>}
        </section>
      </div>
    </main>
  );
}
