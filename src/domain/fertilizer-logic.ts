// task 25: ปุ๋ยตามผลตรวจดินจากห้องแล็บ + ระดับโดยประมาณจากเซนเซอร์/ชุดตรวจดิน
// คำนวณล้วน ไม่แตะหน้าจอ จึงทดสอบใน npm test ได้ (tests/fertilizer.test.js และข้อสอบเฉลย f1–f10, r4)
//
// หลักคิด (ใช้อธิบายในรายงาน):
// 1) ตัวเลขปุ๋ยทุกตัวอ่านจากตาราง soilTestFertilizer ใน data/crop-guides.json (ตารางของกรมวิชาการเกษตร)
//    โค้ดนี้ไม่มีตัวเลขปุ๋ยเลย แค่ "เปิดตาราง" หาขั้นที่ค่าดินตกอยู่ แล้วอ่านตัวเลขในขั้นนั้น
// 2) ไนโตรเจน (N) ดูจากอินทรียวัตถุ (OM %) ฟอสฟอรัสดูจาก P (mg/kg) โพแทสเซียมดูจาก K (mg/kg)
// 3) ค่าที่ไม่ได้กรอก ได้ null = "ยังไม่มีข้อมูล" ห้ามเดา
// 4) ค่าจากเซนเซอร์หรือชุดตรวจดิน "ห้ามใช้คำนวณปุ๋ย" (กฎ r4) เพราะงานวิจัย CIAT 2025 พบว่าเซนเซอร์ราคาถูก
//    ตรงกับผลแล็บน้อย จึงใช้ได้แค่ดูระดับ ต่ำ/ปานกลาง/สูง แบบประมาณ (approxLevel)

import type { AmountKey, Band, FertilizerOptions, FertilizerResult, FertilizerTable, Guide, Lab, LabKey, Plot, SplitRule } from "./types.ts";
import { asList, parseDecimal } from "./util.ts";

// ค่าจากแล็บ → ตารางที่ใช้ → ชื่อธาตุที่ได้ (om → n, p → p2o5, k → k2o) พร้อมคำที่ใช้บนจอและในเสียง
export const LAB_TABLES: {
  labKey: LabKey;
  amountKey: AmountKey;
  name: string;
  spokenName: string;
  soilName: string;
  soilUnit: string;
}[] = [
  { labKey: "om", amountKey: "n", name: "ไนโตรเจน (N)", spokenName: "ไนโตรเจน", soilName: "อินทรียวัตถุ", soilUnit: "%" },
  { labKey: "p", amountKey: "p2o5", name: "ฟอสฟอรัส (P2O5)", spokenName: "ฟอสฟอรัส", soilName: "ฟอสฟอรัส", soilUnit: " mg/kg" },
  { labKey: "k", amountKey: "k2o", name: "โพแทสเซียม (K2O)", spokenName: "โพแทสเซียม", soilName: "โพแทสเซียม", soilUnit: " mg/kg" },
];

// บอกตรง ๆ ว่ายังไม่ได้แปลงเป็นปุ๋ยสูตร (ใช้ทั้งบนจอและในเสียง)
export const NOT_SACK_TEXT = "แอปบอกเป็นปริมาณธาตุอาหาร ยังไม่ได้แปลงเป็นกระสอบปุ๋ยสูตร ให้ถามร้านปุ๋ยหรือเกษตรอำเภอ";

// คำหน่วยที่แสดงบนจอ (unit ในไฟล์ข้อมูลเป็นรหัสภาษาอังกฤษ)
export const FERTILIZER_UNIT_WORDS: Record<string, string> = { "kg/rai": "กก.ต่อไร่", "g/tree/year": "กรัมต่อต้นต่อปี" };

// ช่วงค่าที่ยอมรับในฟอร์มผลแล็บ ใช้กันพิมพ์ผิดเท่านั้น ไม่ใช่เกณฑ์ปุ๋ย (OM เป็นเปอร์เซ็นต์ จึงไม่เกิน 100)
export const LAB_INPUT_LIMITS: Record<LabKey, { max: number; name: string }> = {
  om: { max: 100, name: "อินทรียวัตถุ" },
  p: { max: 9999, name: "ฟอสฟอรัส" },
  k: { max: 9999, name: "โพแทสเซียม" },
};

export type ApproxLevel = "ต่ำ" | "ปานกลาง" | "สูง";

export interface SensorApprox {
  n: number | null;
  p: { value: number | null; level: ApproxLevel | null };
  k: { value: number | null; level: ApproxLevel | null };
}

export type LabFormResult = { lab: Lab; error: null; field?: undefined } | { lab: null; error: string; field: LabKey };

// หาขั้นในตารางที่ค่าตกอยู่: min ≤ ค่า < max (min หรือ max เป็น null = ไม่จำกัด)
// ขั้นที่ข้อมูลระบุ maxInclusive รวมค่าขอบบนด้วย: ต้นฉบับเขียน "1–2" กับ ">2" ค่า OM 2.0 จึงอยู่ในขั้น "1–2" (เฉลยข้อ f6)
// มันสำปะหลัง OM 1.00 ต้นฉบับซ้อนกันเอง ("0.60–1.00" กับ "1.00–2.00") ใช้ขั้น "1.00–2.00"
export function findBand(bands: Band[] | null | undefined, value: unknown): Band | null {
  if (typeof value !== "number" || !Number.isFinite(value) || !Array.isArray(bands)) return null;
  return bands.find((band) => (band.min === null || band.min <= value)
    && (band.max === null || value < band.max || (band.maxInclusive === true && value === band.max))) ?? null;
}

// รับเฉพาะตัวเลข 0 ขึ้นไป อย่างอื่น (ว่าง ข้อความ ติดลบ) ถือว่าไม่มีผลแล็บ
export function labNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

// คำนวณปริมาณธาตุอาหารที่ควรใส่ จากผลแล็บ lab = { om, p, k } (ค่าที่ไม่กรอกเป็น null)
// options = { lateRainOrIrrigated } ใช้กับข้าวโพดเท่านั้น (ตารางที่มี lateRainNFactor)
// คืน { n, p2o5, k2o, unit, bands: { om, p, k }, nFactor, notes }
// ฟังก์ชันนี้อ่านแค่ lab.om, lab.p, lab.k เท่านั้น ค่าเซนเซอร์ (nitrogen, phosphorus, potassium) จึงไม่มีทางเข้ามาในการคำนวณ
export function recommendFertilizer(guide: Pick<Guide, "soilTestFertilizer"> | null | undefined, lab: Partial<Lab> | null | undefined, options: FertilizerOptions = {}): FertilizerResult {
  const table = guide?.soilTestFertilizer ?? null;
  const result: FertilizerResult = { n: null, p2o5: null, k2o: null, unit: table?.unit ?? null, bands: { om: null, p: null, k: null }, nFactor: null, notes: [] };
  if (!table) return result;
  for (const { labKey, amountKey } of LAB_TABLES) {
    const band = findBand(table[labKey], labNumber(lab?.[labKey]));
    result.bands[labKey] = band;
    result[amountKey] = band ? band[amountKey] ?? null : null;
  }
  applyLateRainFactor(result, table, options);
  result.notes = fertilizerNotes(result, table);
  return result;
}

// ข้าวโพดปลูกปลายฝนหรือมีการให้น้ำ: N × ตัวคูณจากไฟล์ (หมายเหตุข้อ 1 ใต้ตารางที่ 6)
// ปัดทศนิยม 2 ตำแหน่ง กันเศษจากการคูณทศนิยมในคอมพิวเตอร์
export function applyLateRainFactor(result: FertilizerResult, table: FertilizerTable, options: FertilizerOptions): void {
  const factor = table.lateRainNFactor;
  if (!options?.lateRainOrIrrigated || typeof factor !== "number" || result.n === null) return;
  result.n = Math.round(result.n * factor * 100) / 100;
  result.nFactor = factor;
}

// ข้อควรรู้ใต้ผล: ขั้นที่มี extra (เช่น ใส่ปุ๋ยอินทรีย์เพิ่ม) แล้วตามด้วย notes ของตาราง
export function fertilizerNotes(result: FertilizerResult, table: FertilizerTable): string[] {
  const extras = Object.values(result.bands)
    .filter((band): band is Band & { extra: string } => typeof band?.extra === "string" && band.extra.trim() !== "")
    .map((band) => `ใส่เพิ่ม: ${band.extra.replace(/^\+\s*/, "")}`);
  return [...extras, ...tableNotes(result, table)];
}

// notes ที่เกี่ยวข้อง: ถ้าตารางมี splitRule (มันสำปะหลัง) เลือกข้อความ "ใส่ครั้งเดียว" หรือ "แบ่งใส่ 2 ครั้ง" อย่างเดียว
// ข้อความอื่นที่ไม่ขึ้นกับเกณฑ์นี้แสดงทุกข้อ
export function tableNotes(result: FertilizerResult, table: FertilizerTable): string[] {
  const notes = asList(table.notes);
  const rule = table.splitRule;
  if (!rule) return notes;
  const chosen = splitNoteIndex(result, rule);
  return notes.filter((_, index) => (index !== rule.onceNote && index !== rule.splitNote) || index === chosen);
}

// เกิน maxOnce ข้อใดข้อหนึ่ง → แบ่งใส่ / ไม่เกินทุกข้อและมีครบ → ใส่ครั้งเดียว / ข้อมูลไม่ครบและไม่เกิน → ยังบอกไม่ได้ (null)
export function splitNoteIndex(result: FertilizerResult, rule: SplitRule): number | null {
  const amounts = rule.nutrients.map((key) => result[key]).filter((value): value is number => value !== null);
  if (amounts.some((value) => value > rule.maxOnce)) return rule.splitNote;
  return amounts.length === rule.nutrients.length ? rule.onceNote : null;
}

// ---------- ค่าจากเซนเซอร์ / ชุดตรวจดิน (ค่าประมาณ ห้ามใช้คำนวณปุ๋ย) ----------

// ระดับโดยประมาณของ P หรือ K: ขั้นแรกของตาราง = "ต่ำ" ขั้นสุดท้าย = "สูง" ขั้นกลาง = "ปานกลาง"
// N ไม่แปลงเป็นระดับ (คืน null) เพราะตารางไทยกำหนดไนโตรเจนจากอินทรียวัตถุ ไม่ใช่จากค่า N mg/kg
export function approxLevel(guide: Pick<Guide, "soilTestFertilizer"> | null | undefined, nutrient: string, value: unknown): ApproxLevel | null {
  if (nutrient !== "p" && nutrient !== "k") return null;
  const bands = guide?.soilTestFertilizer?.[nutrient];
  const band = findBand(bands, labNumber(value));
  if (!band) return null;
  const index = bands!.indexOf(band);
  if (index === 0) return "ต่ำ";
  return index === bands!.length - 1 ? "สูง" : "ปานกลาง";
}

export function isKnownValue<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

// ค่าประมาณของแปลง (ช่อง N/P/K จากชุดตรวจดินหรือบอร์ด) ถ้าแปลงไม่มีค่าเลยคืน null
// คืน { n, p: { value, level }, k: { value, level } } ไม่มีตัวเลขปุ๋ยในผลนี้
export function sensorApproxRows(guide: Guide | null, plot: Partial<Plot> | null | undefined): SensorApprox | null {
  const n = plot?.nitrogen;
  const p = plot?.phosphorus;
  const k = plot?.potassium;
  if (![n, p, k].some(isKnownValue)) return null;
  return {
    n: isKnownValue(n) ? n : null,
    p: { value: isKnownValue(p) ? p : null, level: approxLevel(guide, "p", p) },
    k: { value: isKnownValue(k) ? k : null, level: approxLevel(guide, "k", k) },
  };
}

// ---------- ฟอร์มผลแล็บ ----------

// ข้อความในช่องกรอก → { lab: { om, p, k }, error } ช่องว่าง = null (กรอกไม่ครบได้) ถ้าผิด field บอกว่าช่องไหน
// parseDecimal อยู่ใน wizard.ts (รับจุลภาคแทนจุดทศนิยมได้)
export function parseLabForm(texts: Partial<Record<LabKey, string>> | null | undefined): LabFormResult {
  const lab: Lab = { om: null, p: null, k: null };
  for (const key of Object.keys(LAB_INPUT_LIMITS) as LabKey[]) {
    const text = String(texts?.[key] ?? "").trim();
    if (text === "") continue;
    const limit = LAB_INPUT_LIMITS[key];
    // "1,200" อาจเป็นหนึ่งพันสองร้อย แต่ parseDecimal อ่านจุลภาคเป็นจุดทศนิยม (= 1.2) จึงให้กรอกใหม่แบบไม่มีจุลภาค
    if (/^\d{1,3}(,\d{3})+$/.test(text)) {
      return { lab: null, error: `${limit.name}ให้พิมพ์ตัวเลขโดยไม่ใส่จุลภาค เช่น 1200`, field: key };
    }
    const value = parseDecimal(text);
    if (value === null || value > limit.max) {
      return { lab: null, error: `${limit.name}ต้องเป็นตัวเลข 0 ถึง ${limit.max} ลองดูใบผลตรวจอีกครั้ง`, field: key };
    }
    lab[key] = value;
  }
  return { lab, error: null };
}

export function hasLabValue(lab: Lab | null | undefined): boolean {
  return lab != null && [lab.om, lab.p, lab.k].some(isKnownValue);
}

// ตัวเลขบนจอ: ใส่จุลภาคหลักพัน เช่น 1234 → "1,234" ทศนิยมคงไว้ เช่น 0.75
export function formatAmount(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function fertilizerUnitText(unit: string | null): string {
  return unit === null ? "" : FERTILIZER_UNIT_WORDS[unit] ?? unit;
}
