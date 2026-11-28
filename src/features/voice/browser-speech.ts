export function createBrowserTranscriber() {
  const worker = new Worker(new URL("./browser-speech.worker.ts", import.meta.url), { type: "module" });
  let closed = false;
  const close = () => { if (!closed) { closed = true; worker.terminate(); } };

  function recognize(samples: Float32Array<ArrayBuffer>, signal: AbortSignal): Promise<string> {
    return new Promise((resolve, reject) => {
      const deadline = window.setTimeout(() => fail(new Error("The speech model is taking too long. Try again or type your question.")), 100000);
      function cleanup() {
        window.clearTimeout(deadline);
        worker.onmessage = null;
        worker.onerror = null;
        signal.removeEventListener("abort", cancel);
      }
      function fail(error: Error) {
        cleanup();
        close();
        reject(error);
      }
      function cancel() { fail(new DOMException("Recording canceled", "AbortError")); }
      if (signal.aborted) { cancel(); return; }
      signal.addEventListener("abort", cancel, { once: true });
      worker.onerror = () => fail(new Error("On-device speech is unavailable in this browser. Try again or type your question."));
      worker.onmessage = ({ data }) => {
        if (typeof data.transcript !== "string") {
          fail(new Error(data.error ?? "The question could not be transcribed."));
          return;
        }
        cleanup();
        resolve(data.transcript);
      };
      worker.postMessage(samples, [samples.buffer]);
    });
  }

  return { recognize, close, get closed() { return closed; } };
}
