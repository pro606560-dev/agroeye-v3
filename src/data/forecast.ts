// พยากรณ์วันนี้จาก Open-Meteo แสดงอย่างเดียว ไม่มีผลกับคะแนน

import { WEATHER_RAIN_LIKELY, WEATHER_RAIN_MAYBE, WEATHER_TIMEOUT_MS } from "../domain/config.ts";

// พิกัดอำเภอแม่ทะ (ไม่ใช่พิกัดบ้านของผู้ใช้)
export const MAETHA_LATITUDE = 18.135;

export const MAETHA_LONGITUDE = 99.513;

// เอกสาร: https://open-meteo.com/en/docs (ปลายทาง /v1/forecast)
export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
  + `?latitude=${MAETHA_LATITUDE}&longitude=${MAETHA_LONGITUDE}`
  + "&current=temperature_2m"
  + "&daily=precipitation_probability_max,temperature_2m_min,temperature_2m_max"
  + "&timezone=Asia%2FBangkok&forecast_days=1";

export interface ForecastJson {
  current?: { temperature_2m?: number; time?: string };
  daily?: Partial<Record<"precipitation_probability_max" | "temperature_2m_min" | "temperature_2m_max", number[]>>;
}

export interface TodayWeather {
  tempC: number | null;
  rainChance: number | null;
  minC: number | null;
  maxC: number | null;
  updatedAt: string | null;
}

// อ่านคำตอบของ Open-Meteo ให้เหลือ 2 ค่า ถ้าไม่มีค่าไหนเลยคืน null
export function readForecast(json: ForecastJson | null | undefined): { tempC: number | null; rainChance: number | null } | null {
  const tempC = json?.current?.temperature_2m ?? null;
  const rainChance = json?.daily?.precipitation_probability_max?.[0] ?? null;
  if (tempC === null && rainChance === null) return null;
  return { tempC, rainChance };
}

// ค่าเสริมของการ์ดอากาศ (task 20 ช่วงที่ 3): ต่ำสุด/สูงสุดวันนี้ และเวลาที่ Open-Meteo อัปเดต
// แยกจาก readForecast เพื่อให้ผลของ readForecast เหมือนเดิม ค่าไหนไม่มีเป็น null
export function readTodayExtras(json: ForecastJson | null | undefined): { minC: number | null; maxC: number | null; updatedAt: string | null } {
  const daily = json?.daily ?? {};
  const time = json?.current?.time ?? ""; // เช่น "2026-11-09T21:15" (เวลาไทย)
  return {
    minC: daily.temperature_2m_min?.[0] ?? null,
    maxC: daily.temperature_2m_max?.[0] ?? null,
    updatedAt: /T\d\d:\d\d/.test(time) ? time.slice(11, 16) : null, // "21:15"
  };
}

// แปลงโอกาสฝนเป็นระดับ ใช้เลือกไอคอนและคำบนการ์ด (แสดงอย่างเดียว ไม่มีผลกับคะแนน)
// เกณฑ์อยู่ใน config.ts คืน "likely" | "maybe" | "low" หรือ null ถ้าไม่มีค่า
export function rainLevel(rainChance: number | null | undefined): "likely" | "maybe" | "low" | null {
  if (rainChance === null || rainChance === undefined) return null;
  if (rainChance >= WEATHER_RAIN_LIKELY) return "likely";
  if (rainChance >= WEATHER_RAIN_MAYBE) return "maybe";
  return "low";
}

// คืน { tempC, rainChance, minC, maxC, updatedAt } หรือ null ถ้าไม่มีเน็ต ช้าเกิน 8 วินาที หรือคำตอบผิดรูปแบบ
export async function getToday(url = FORECAST_URL, timeoutMs = WEATHER_TIMEOUT_MS): Promise<TodayWeather | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    const json = await response.json();
    const today = readForecast(json);
    return today ? { ...today, ...readTodayExtras(json) } : null;
  } catch {
    return null; // ไม่มีเน็ตเป็นเรื่องปกติ ไม่ต้องเตือนผู้ใช้
  } finally {
    clearTimeout(timer);
  }
}
