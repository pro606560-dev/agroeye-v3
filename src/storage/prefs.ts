// ค่าที่ผู้ใช้ตั้งในหน้าตั้งค่า: ขนาดตัวอักษร เปิดปิดเสียง และความเร็วเสียง ถ้าอ่านไม่ได้ใช้ค่าเริ่มต้น
import { SPEECH_RATES, TEXT_SIZE_CLASSES } from "../domain/config.ts";
import { readStorage, writeStorage } from "./storage.ts";

export type TextSize = keyof typeof TEXT_SIZE_CLASSES;
export type SpeechRate = keyof typeof SPEECH_RATES;

export function textSize(): TextSize {
  const choice = readStorage<string>("text-size", "normal");
  return Object.hasOwn(TEXT_SIZE_CLASSES, choice) ? (choice as TextSize) : "normal";
}

// ทุกขนาดในแอปเป็น rem จึงเปลี่ยนตามคลาสของ <html> พร้อมกันทั้งแอป
export function applyTextSize(choice: TextSize = textSize()): void {
  const names = Object.values(TEXT_SIZE_CLASSES).filter(Boolean);
  document.documentElement.classList.remove(...names);
  if (TEXT_SIZE_CLASSES[choice]) document.documentElement.classList.add(TEXT_SIZE_CLASSES[choice]);
}

export function saveTextSize(choice: TextSize): boolean {
  applyTextSize(choice);
  return writeStorage("text-size", choice);
}

export function soundOn(): boolean {
  return readStorage<unknown>("sound-on", true) !== false;
}

export function saveSoundOn(isOn: boolean): boolean {
  return writeStorage("sound-on", isOn);
}

export function speechRate(): SpeechRate {
  const choice = readStorage<string>("speechRate", "normal");
  return Object.hasOwn(SPEECH_RATES, choice) ? (choice as SpeechRate) : "normal";
}

export function saveSpeechRate(choice: SpeechRate): boolean {
  return writeStorage("speechRate", choice);
}
