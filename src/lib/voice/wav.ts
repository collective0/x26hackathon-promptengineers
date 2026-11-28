export const QUESTION_SAMPLE_RATE = 16000;
export const MAX_QUESTION_SECONDS = 20;
export const PCM_HEADER_BYTES = 44;
export const MAX_QUESTION_BYTES = PCM_HEADER_BYTES + QUESTION_SAMPLE_RATE * MAX_QUESTION_SECONDS * 2;

export function encodeQuestionWav(samples: Float32Array) {
  const length = Math.min(samples.length, QUESTION_SAMPLE_RATE * MAX_QUESTION_SECONDS);
  const wav = new ArrayBuffer(PCM_HEADER_BYTES + length * 2);
  const view = new DataView(wav);
  view.setUint32(0, 0x52494646); // RIFF
  view.setUint32(4, wav.byteLength - 8, true);
  view.setUint32(8, 0x57415645); // WAVE
  view.setUint32(12, 0x666d7420); // fmt
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, QUESTION_SAMPLE_RATE, true);
  view.setUint32(28, QUESTION_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461); // data
  view.setUint32(40, length * 2, true);

  for (let index = 0; index < length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(PCM_HEADER_BYTES + index * 2, Math.round(sample * 32767), true);
  }
  return wav;
}
