// อ่านข้อความจากบอร์ด (arduino/agroeye-uno) เช่น "AE1;PH=6.2;SM=31.0;*5C" ไม่แตะพอร์ต USB และไม่แตะหน้าจอ
// ค่าเหล่านี้แสดงอย่างเดียว มีแค่ pH ที่ผู้ใช้กดนำไปใส่ช่อง pH ได้ N/P/K ห้ามใช้คำนวณปุ๋ย

import type { SensorKey, SensorReading } from "./types.ts";

/** ช่วงที่เป็นไปได้ของเครื่องวัด กันข้อความเสียเท่านั้น ไม่ใช่เกณฑ์ทางเกษตร */
export const SENSOR_FIELDS: Record<SensorKey, { label: string; unit: string; min: number; max: number }> = {
  PH: { label: "pH", unit: "", min: 0, max: 14 },
  SM: { label: "ความชื้นดิน", unit: "%", min: 0, max: 100 },
  ST: { label: "อุณหภูมิดิน", unit: "องศา", min: -40, max: 80 },
  EC: { label: "การนำไฟฟ้า (EC)", unit: "µS/cm", min: 0, max: 20000 },
  N: { label: "N", unit: "mg/kg", min: 0, max: 9999 },
  P: { label: "P", unit: "mg/kg", min: 0, max: 9999 },
  K: { label: "K", unit: "mg/kg", min: 0, max: 9999 },
  SAL: { label: "ความเค็ม", unit: "(ค่าดิบ)", min: 0, max: 65535 },
  CAP: { label: "ความชื้น แผ่นดำ", unit: "(ค่าดิบ ยิ่งต่ำยิ่งชื้น)", min: 0, max: 1023 },
  RES: { label: "ความชื้น ก้ามปู", unit: "(ค่าดิบ ยิ่งต่ำยิ่งชื้น)", min: 0, max: 1023 },
  AT: { label: "อุณหภูมิอากาศ", unit: "องศา", min: -40, max: 80 },
  AH: { label: "ความชื้นอากาศ", unit: "%", min: 0, max: 100 },
};
export const SENSOR_KEYS = Object.keys(SENSOR_FIELDS) as SensorKey[];

export const READS_WANTED = 5;
/** ค่าที่อ่านได้น้อยครั้งกว่านี้ไม่นำมาแสดง */
export const READS_NEEDED = 3;

type LineValues = Partial<Record<SensorKey, number>>;

function checksumOf(text: string): number {
  let sum = 0;
  for (let i = 0; i < text.length; i += 1) sum ^= text.charCodeAt(i);
  return sum;
}

/** คืนค่าในบรรทัด หรือ null ถ้าไม่ใช่ข้อความของ AgroEye หรือข้อความเสียระหว่างทาง ค่าเกินช่วงถูกตัดออก */
export function parseSensorLine(line: string): LineValues | null {
  const match = /^(AE1;.*)\*([0-9A-F]{2})$/.exec(line.trim());
  if (!match || checksumOf(match[1]!) !== parseInt(match[2]!, 16)) return null;
  const values: LineValues = {};
  for (const part of match[1]!.split(";").slice(1)) {
    const [key = "", text = ""] = part.split("=");
    const field = Object.hasOwn(SENSOR_FIELDS, key) ? SENSOR_FIELDS[key as SensorKey] : null;
    if (!field || !/^-?\d+(\.\d+)?$/.test(text)) continue;
    const value = Number(text);
    if (value >= field.min && value <= field.max) values[key as SensorKey] = value;
  }
  return values;
}

/** รวมหลายบรรทัดเป็นค่ากลาง คืน null ถ้าไม่มีค่าใดอ่านได้ครบจำนวน */
export function summarizeReads(lines: LineValues[], now = new Date()): SensorReading | null {
  const values: SensorReading["values"] = {};
  for (const key of SENSOR_KEYS) {
    const sorted = lines.map((line) => line[key]).filter((value) => value !== undefined).sort((a, b) => a - b);
    if (sorted.length < READS_NEEDED) continue;
    values[key] = { value: sorted[Math.floor((sorted.length - 1) / 2)]!, min: sorted[0]!, max: sorted.at(-1)! };
  }
  return Object.keys(values).length > 0 ? { readAt: now.toISOString(), values } : null;
}
