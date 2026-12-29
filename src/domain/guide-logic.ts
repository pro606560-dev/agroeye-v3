// ตรรกะของหน้าคู่มือปลูก ส่วนที่ 1–2 (task 23) ไม่แตะหน้าจอ จึงทดสอบใน npm test ได้
// ห้ามเขียนสูตรใหม่: ช่วงค่าที่พืชต้องการอ่านจาก crops.json ผ่าน FACTOR_RULES (scoring.ts)
// ผลเทียบมาจาก scoreCrop() เดิม แล้วแปลงเป็นคำด้วย factorRows() (crop-logic.ts)

import { type Citations, FACTOR_TEXTS, type FactorRow, NO_VALUE_TEXT, type VerdictWord, factorRows } from "./crop-logic.ts";
import { FACTORS } from "./factors.ts";
import { FACTOR_RULES, hasEnoughData, scoreCrop } from "./scoring.ts";
import type { Climate, Crop, CropResult, Factor, FactorKey, Guide, GuideFix, GuideStep, PlotFactors, RangePair, Stage } from "./types.ts";

export interface NeedRow {
  key: FactorKey;
  label: string;
  needText: string;
  cite: string;
}

export interface GuideCompare {
  result: CropResult;
  rows: FactorRow[];
  enoughData: boolean;
}

export interface FixGroup {
  key: FactorKey;
  label: string;
  verdict: VerdictWord;
  fixes: GuideFix[];
}

export interface StepGroup {
  stage: Stage;
  label: string;
  steps: GuideStep[];
}

export interface ProblemCard {
  name: string;
  sign: string | null;
  fix: string | null;
  source: string | null;
}

// ลำดับแถวในผลเทียบ: ข้อที่ไม่ผ่านขึ้นก่อน เพราะหน้านี้เน้นว่า "ต้องแก้อะไร"
// ข้อที่ยังไม่มีข้อมูลไว้ท้ายสุด
export const GUIDE_VERDICT_ORDER: VerdictWord[] = ["ไม่ผ่าน", "ไม่ค่อยดี", "พอได้", "ผ่าน", NO_VALUE_TEXT];

// ส่วนที่ 1 "พืชนี้ต้องการ": 7 ปัจจัยตามลำดับใน FACTORS (config.ts)
// คืน [{ key, label, needText, cite }] ปัจจัยที่เป็น null ได้ "ยังไม่มีข้อมูล" และไม่มีบรรทัดที่มา
export function guideNeedRows(crop: Crop, citations: Citations): NeedRow[] {
  return FACTOR_RULES.map((rule) => {
    const info = FACTORS.find((f) => f.key === rule.key)!;
    const range = rule.cropRange(crop);
    const need = range == null ? null : (FACTOR_TEXTS[rule.key].need as (range: unknown) => string | null)(range);
    return {
      key: rule.key,
      label: info.plainLabel ?? info.label,
      needText: need ?? NO_VALUE_TEXT,
      cite: need ? citations.cite(crop[rule.key]?.source) : "",
    };
  });
}

export function verdictRank(row: FactorRow): number {
  const rank = GUIDE_VERDICT_ORDER.indexOf(row.verdict);
  return rank === -1 ? GUIDE_VERDICT_ORDER.length : rank;
}

// ส่วนที่ 2 "เทียบกับแปลงของฉัน": คะแนนรวมและความมั่นใจมาจาก scoreCrop เหมือนหน้าผล
// enoughData = false ถ้าใช้ได้น้อยกว่า MIN_USED_FACTORS ปัจจัย (หน้าผลก็ไม่ให้คะแนนพืชแบบนี้)
export function guideCompare(plot: PlotFactors, crop: Crop, climate: Climate | null): GuideCompare {
  const result = scoreCrop(plot, crop, climate);
  const rows = factorRows(result).sort((a, b) => verdictRank(a) - verdictRank(b)); // sort แบบคงลำดับเดิมเมื่อผลเท่ากัน
  return { result, rows, enoughData: hasEnoughData(result) };
}

// ---------- ส่วนที่ 3 "วิธีแก้ให้แปลงเหมาะขึ้น" (task 24) ----------
// ข้อความวิธีแก้มาจาก fixes ใน crop-guides.json เท่านั้น แอปแค่เลือกว่าข้อไหนตรงกับแปลง

// ผลที่ต้องแก้: "พอได้" "ไม่ค่อยดี" "ไม่ผ่าน" (ข้อที่ผ่าน และข้อที่ไม่มีข้อมูล ไม่ต้องแก้)
export const GUIDE_NEEDS_FIX: VerdictWord[] = ["พอได้", "ไม่ค่อยดี", "ไม่ผ่าน"];
export const ALL_PASS_TEXT = "แปลงนี้ผ่านทุกข้อที่มีข้อมูล ไม่ต้องแก้อะไร";

// ค่าแปลงต่ำหรือสูงกว่าช่วง "เหมาะที่สุด" (optimal) ถ้าพืชไม่มี optimal ใช้ช่วง "ทนได้" (tolerable)
// ตัวอย่าง: ข้าวโพด optimal pH 5.0–7.0 แปลง pH 4.8 = "low" / pH 5.2 อยู่ในช่วง ไม่ใช่ทั้ง low และ high
export function rangeSide(value: unknown, range: RangePair | null | undefined): "low" | "high" | null {
  const bounds = range?.optimal ?? range?.tolerable;
  if (typeof value !== "number" || !bounds) return null;
  if (bounds[0] !== null && value < bounds[0]) return "low";
  if (bounds[1] !== null && value > bounds[1]) return "high";
  return null;
}

// fix ข้อนี้ตรงกับแปลงไหม (เรียกเฉพาะปัจจัยที่ผลต้องแก้)
export function fixMatches(fix: GuideFix, factor: Factor): boolean {
  if (fix.when === "any") return true;
  if (fix.when === "low" || fix.when === "high") return rangeSide(factor.plotValue, factor.cropRange as RangePair) === fix.when;
  if (fix.when === "poor") return factor.plotValue === "poor";
  return factor.plotValue === fix.when; // heavy / medium / light = ประเภทดินของแปลง
}

// คืนกลุ่มละ 1 ปัจจัยที่ต้องแก้ ตามลำดับแถวผลเทียบ (ไม่ผ่านขึ้นก่อน)
// [{ key, label, verdict, fixes: [fix...] }] fixes ว่าง = ไม่มีวิธีแก้ในไฟล์ หน้าจอแสดง NO_DATA_TEXT
export function guideFixGroups(guide: Guide, compare: GuideCompare): FixGroup[] {
  return compare.rows
    .filter((row) => GUIDE_NEEDS_FIX.includes(row.verdict))
    .map((row) => {
      const factor = compare.result.factors.find((f) => f.key === row.key)!;
      const fixes = guide.fixes.filter((fix) => fix.factor === row.key && fixMatches(fix, factor));
      return { key: row.key, label: row.label, verdict: row.verdict, fixes };
    });
}

// ---------- ส่วนที่ 5 "ขั้นตอนปลูกและดูแล" ----------

// หัวข้อย่อยเรียงตามลำดับงานจริง รายการในแต่ละหัวข้อเรียงตามลำดับในไฟล์
export const GUIDE_STAGE_LABELS: Record<Stage, string> = { prepare: "เตรียมดิน", plant: "ปลูก", care: "ดูแล", fertilize: "ใส่ปุ๋ย", harvest: "เก็บเกี่ยว" };

// [{ stage, label, steps }] หัวข้อที่ไม่มีรายการไม่ต้องแสดง
export function guideStepGroups(steps: GuideStep[]): StepGroup[] {
  return (Object.entries(GUIDE_STAGE_LABELS) as [Stage, string][])
    .map(([stage, label]) => ({ stage, label, steps: steps.filter((step) => step.stage === stage) }))
    .filter((group) => group.steps.length > 0);
}

// "ปัญหาที่พบบ่อย": problems ของคู่มือ + risks เดิมใน crops.json เป็นการ์ดรูปแบบเดียวกัน
// sign = null สำหรับ risks (crops.json ไม่มีอาการ) / fix = null แปลว่าไม่มีวิธีแก้ในแหล่ง
export function guideProblemCards(guide: Guide, crop: Crop): ProblemCard[] {
  const problems = guide.problems.map((item) => ({ name: item.name, sign: item.sign, fix: item.fix, source: item.source }));
  const risks = crop.risks.map((item) => ({ name: item.risk, sign: null, fix: item.fix, source: item.source }));
  return [...problems, ...risks];
}
