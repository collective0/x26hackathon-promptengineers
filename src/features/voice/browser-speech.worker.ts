import { env, pipeline } from "@huggingface/transformers";

env.allowLocalModels = false;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.proxy = false;
}

const loadTranscriber = () => pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", {
  device: "wasm",
  dtype: "q8",
  revision: "794207fec2761281fe63a23a94b7e9f53a4efbc1",
});

let transcriber: ReturnType<typeof loadTranscriber> | undefined;

self.onmessage = async ({ data }: MessageEvent<Float32Array>) => {
  try {
    transcriber ??= loadTranscriber();
    const recognizer = await transcriber;
    const result = await recognizer(data);
    const transcript = (Array.isArray(result) ? result.map((part) => part.text).join(" ") : result.text).trim();
    self.postMessage({ transcript });
  } catch (error) {
    transcriber = undefined;
    console.warn("Turnover on-device transcription failed", error instanceof Error ? error.name : "Unknown error");
    self.postMessage({ error: "The English speech model couldn’t finish. Try again or type your question." });
  }
};
