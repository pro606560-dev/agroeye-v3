// อ่านออกเสียงภาษาไทยด้วยเสียงในเครื่อง ถ้าเครื่องไม่มีเสียงไทย ปุ่มฟังจะไม่แสดง ไม่มีปุ่มที่กดแล้วเงียบ
import { useSyncExternalStore } from "react";
import { SPEECH_RATES } from "../domain/config.ts";
import { readStorage } from "../storage/storage.ts";

export function findThaiVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  return voices.find((voice) => /^th([-_]|$)/i.test(voice.lang)) ?? null;
}

const synth = (): SpeechSynthesis | null =>
  typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;

const listeners = new Set<() => void>();
let speakingId: string | null = null;
let session = 0; // กันเสียงชุดเก่าที่เพิ่งถูกหยุด มาเปลี่ยนสถานะของชุดใหม่

function setSpeaking(id: string | null) {
  speakingId = id;
  listeners.forEach((listener) => listener());
}

export function stopSpeaking() {
  session += 1;
  synth()?.cancel();
  if (speakingId !== null) setSpeaking(null);
}

export function speak(id: string, sentences: string[]) {
  stopSpeaking();
  const engine = synth();
  const voice = findThaiVoice(engine?.getVoices() ?? []);
  if (!engine || !voice || sentences.length === 0) return;
  const mine = session;
  const finish = () => { if (mine === session) setSpeaking(null); };
  const rate = readStorage<string>("speechRate", "normal") === "slow" ? SPEECH_RATES.slow : SPEECH_RATES.normal;
  sentences.forEach((sentence, index) => {
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    if (index === sentences.length - 1) utterance.onend = finish;
    utterance.onerror = finish;
    engine.speak(utterance);
  });
  setSpeaking(id);
}

export function useSpeakingId(): string | null {
  return useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => speakingId);
}

// เสียงบางเครื่องโหลดช้า จึงฟังเหตุการณ์ voiceschanged แล้วแสดงปุ่มเมื่อเสียงมาถึง
export function useCanSpeak(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const engine = synth();
      engine?.addEventListener("voiceschanged", listener);
      return () => engine?.removeEventListener("voiceschanged", listener);
    },
    () => findThaiVoice(synth()?.getVoices() ?? []) !== null && readStorage<boolean>("sound-on", true) !== false,
  );
}
