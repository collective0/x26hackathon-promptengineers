/**
 * Voice input adapters.
 *
 * VoiceOS is a desktop voice assistant, so there are two ways it reaches this
 * app, and neither needs code in the page itself:
 *
 *   1. Dictation. VoiceOS types into whichever field has focus. The ask bar
 *      on the home page and the assistant input are plain text fields, so
 *      dictated questions already work.
 *   2. Agent Mode tools. A VoiceOS integration (manifest + MCP server, owned
 *      by the backend) answers by voice and opens one of the deep links
 *      documented in ./intents.ts, which renders the matching view here.
 *
 * What lives in this file is the optional in-browser microphone: a thin
 * wrapper over the Web Speech API so the mic button works in browsers that
 * support it. It is a convenience for demos, not the VoiceOS integration.
 */

export type VoiceSession = {
  stop: () => void;
};

export type VoiceHandlers = {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onEnd: () => void;
  onError: (message: string) => void;
};

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; 0: RecognitionAlternative };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const browserVoiceAvailable = () => Boolean(getCtor());

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. You can type your question instead.",
  "service-not-allowed": "Microphone access was blocked. You can type your question instead.",
  "no-speech": "I did not catch anything. Try again, or type your question.",
  network: "Voice recognition needs a connection. You can type your question instead.",
  "audio-capture": "No microphone was found. You can type your question instead.",
};

export function startBrowserVoice(handlers: VoiceHandlers): VoiceSession | undefined {
  const Ctor = getCtor();
  if (!Ctor) return undefined;
  const rec = new Ctor();
  rec.lang = "en-CA";
  rec.interimResults = true;
  rec.continuous = false;
  let finalText = "";
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i += 1) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    handlers.onInterim((finalText + interim).trim());
  };
  rec.onerror = (e) => {
    if (e.error !== "aborted") handlers.onError(ERRORS[e.error] ?? "Voice input stopped. You can type your question instead.");
  };
  rec.onend = () => {
    if (finalText.trim()) handlers.onFinal(finalText.trim());
    handlers.onEnd();
  };
  try {
    rec.start();
  } catch {
    handlers.onError("Voice input could not start. You can type your question instead.");
    return undefined;
  }
  return { stop: () => rec.stop() };
}
