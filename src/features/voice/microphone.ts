import { MAX_QUESTION_SECONDS } from "../../lib/voice/wav";

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  start: (track?: MediaStreamTrack) => void; stop: () => void; abort: () => void;
  onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
  onend: (() => void) | null; onerror: ((event: { error: string }) => void) | null;
};
type VoiceWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
  webkitAudioContext?: typeof AudioContext;
};
type CaptureEvents = {
  onLevel: (level: number) => void;
  onReady: (canTranscribe: boolean) => void;
  onDraft: (text: string) => void;
  onFinish: (text: string, issue?: string) => void;
  onRecording: (clip: Blob) => void;
};
export type MicrophoneSession = { finish: () => void; cancel: () => void };

export function openMicrophone(events: CaptureEvents, serverSpeech: boolean): MicrophoneSession {
  const browser = window as VoiceWindow;
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const Audio = window.AudioContext ?? browser.webkitAudioContext;
  let recognition: Recognition | null = null;
  let recorder: MediaRecorder | undefined;
  let context: AudioContext | undefined;
  let stream: MediaStream | undefined;
  let frame = 0;
  let timer = 0;
  let closed = false;
  let finalText = "";

  function cancel() {
    if (closed) return;
    closed = true;
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (recognition) {
      recognition.onend = recognition.onerror = recognition.onresult = null;
      try { recognition.abort(); } catch { /* A recognition service may already be stopped. */ }
    }
    if (recorder) {
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
      if (recorder.state !== "inactive") recorder.stop();
    }
    stream?.getTracks().forEach((track) => track.stop());
    if (context && context.state !== "closed") void context.close().catch(() => {});
    events.onLevel(0);
  }

  function complete(text: string, issue?: string) {
    if (closed) return;
    cancel();
    events.onFinish(text, issue);
  }

  function finish() {
    if (closed) return;
    if (recorder) {
      if (recorder.state !== "inactive") recorder.stop();
      return;
    }
    if (!recognition) { complete(""); return; }
    window.clearTimeout(timer);
    timer = window.setTimeout(() => complete(finalText), 1500);
    try { recognition.stop(); } catch { complete(finalText); }
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      complete("", "For microphone access, open Turnover over HTTPS or on localhost. You can type a question here.");
      return;
    }
    try {
      if (Audio) {
        context = new Audio();
        void context.resume().catch(() => {});
      }
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true }, video: false });
      if (closed) { media.getTracks().forEach((track) => track.stop()); return; }
      stream = media;
      const [track] = stream.getAudioTracks();
      track.onended = finish;
      if (context) {
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        context.createMediaStreamSource(stream).connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        let level = 0;
        const measure = () => {
          if (closed) return;
          analyser.getFloatTimeDomainData(samples);
          let sum = 0;
          for (const sample of samples) sum += sample * sample;
          const rms = Math.sqrt(sum / samples.length);
          level = Math.max(level * 0.8, Math.min(1, Math.max(0, rms - 0.008) * 7));
          events.onLevel(level);
          frame = requestAnimationFrame(measure);
        };
        measure();
      }
      if (serverSpeech && typeof MediaRecorder === "function") {
        const chunks: Blob[] = [];
        recorder = new MediaRecorder(media);
        const activeRecorder = recorder;
        activeRecorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
        activeRecorder.onstop = () => {
          if (closed) return;
          if (!chunks.length) {
            complete("", "I didn’t hear a question. Tap the sphere to try again.");
            return;
          }
          cancel();
          events.onRecording(new Blob(chunks, { type: activeRecorder.mimeType }));
        };
        activeRecorder.onerror = () => complete("", "The recording couldn’t be completed. Try again or type your question.");
        activeRecorder.start();
      } else if (Recognizer) {
        recognition = new Recognizer();
        recognition.lang = "en-CA";
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.onresult = (event) => {
          const results = Array.from(event.results);
          finalText = results.filter((result) => result.isFinal).map((r) => r[0].transcript.trim()).join(" ");
          events.onDraft(results.map((r) => r[0].transcript.trim()).join(" "));
        };
        recognition.onerror = ({ error }) => {
          const message = error === "not-allowed" || error === "service-not-allowed"
            ? "Speech permission was declined. You can type your question or use keyboard dictation."
            : error === "no-speech" ? "I didn’t hear a question. Tap to try again."
              : "Browser speech recognition is unavailable. You can type or use keyboard dictation.";
          complete("", message);
        };
        recognition.onend = () => complete(finalText, finalText ? undefined : "I didn’t catch a complete question. Tap to try again or type it.");
        recognition.start(track);
      }
      if (closed) return;
      events.onReady(Boolean(recognition || recorder));
      timer = window.setTimeout(finish, recorder ? MAX_QUESTION_SECONDS * 1000 : 45000);
    } catch (error) {
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      complete("", denied ? "Microphone access was declined. Allow it in your browser settings or type below." : "The microphone or speech service couldn’t start. You can retry or type a question.");
    }
  }
  // Start within the button gesture so mobile browsers can unlock the audio context.
  void start();
  return { finish, cancel };
}
