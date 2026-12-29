// ข้อความและลำดับเนื้อหาของหน้าแผนปลูก ไม่แตะหน้าจอ

import { MONTH_FULL_NAMES } from "./calendar-logic.ts";
import type { FactorRow } from "./crop-logic.ts";
import { FACTORS } from "./factors.ts";
import { type FixGroup, guideCompare, guideFixGroups } from "./guide-logic.ts";
import { MONTH_NAMES, buildReasons } from "./reasons.ts";
import { toSpokenThai } from "./speech-text.ts";
import type { Climate, Crop, FactorKey, Guide, PlotFactors, SourceConflict } from "./types.ts";
import { type Verdict, judgeCrop } from "./verdict.ts";

export const TOP_FIX_COUNT = 3;
export const DISPUTED_TITLE = "แหล่งข้อมูลแนะนำเดือนปลูกไม่ตรงกัน";
const MAIN_QUESTIONS: FactorKey[] = ["ph", "texture", "drainage", "plantingMonths"];

const QUESTION_NAMES: Partial<Record<FactorKey, string>> = {
  ph: "pH ของดิน", texture: "ประเภทดิน", drainage: "น้ำขังไหม", plantingMonths: "เดือนที่จะปลูก", light: "แสงแดด",
};

export interface Plan {
  verdict: Verdict;
  headline: string;
  detail: string;
  /** สิ่งที่แอปยังไม่รู้ แสดงใต้ detail เฉพาะเมื่อสถานะเป็น ready */
  gaps: { key: FactorKey; text: string }[];
  /** ผลเทียบทุกข้อ ไม่รวมเดือนปลูกถ้าแหล่งข้อมูลไม่ตรงกัน เพราะแสดงแยกแล้ว */
  rows: FactorRow[];
  fixGroups: FixGroup[];
}

export function questionNames(keys: FactorKey[]): string {
  return keys.map((key) => QUESTION_NAMES[key] ?? key).join(", ");
}

function isPartlyKnown(verdict: Verdict): boolean {
  return verdict.unanswered.some((key) => MAIN_QUESTIONS.includes(key));
}

export function verdictHeadline(verdict: Verdict): string {
  if (verdict.status === "fix") return "ต้องแก้ก่อน";
  if (verdict.status === "wait") return `รอถึงเดือน${MONTH_FULL_NAMES[verdict.waitUntil! - 1]}`;
  if (verdict.status === "unsuited") return "อากาศที่นี่ไม่เหมาะ";
  if (verdict.status === "incomplete") return "ข้อมูลไม่พอ";
  // เดือนที่แหล่งข้อมูลไม่ตรงกัน แอปไม่ตัดสินแทน จึงพูดถึงเฉพาะสภาพแปลง
  if (verdict.disputedMonth) return isPartlyKnown(verdict) ? "เท่าที่รู้ แปลงพร้อม" : "แปลงพร้อมแล้ว";
  return isPartlyKnown(verdict) ? "เท่าที่รู้ ปลูกได้" : "พร้อมปลูก";
}

function reasonsFor(verdict: Verdict, crop: Crop, keys: FactorKey[]): string {
  const used = verdict.result.factors.filter((factor) => factor.used);
  const texts = buildReasons(verdict.result, crop);
  return used.flatMap((factor, index) => (keys.includes(factor.key) ? [texts[index]!] : [])).join(" และ");
}

export function verdictDetail(verdict: Verdict, crop: Crop, careCount: number): string {
  const wait = verdict.waitUntil === null ? "" : ` เดือนที่เลือกก็ยังไม่ใช่ช่วงปลูก ควรรอถึง ${MONTH_NAMES[verdict.waitUntil - 1]}`;
  if (verdict.status === "fix") return reasonsFor(verdict, crop, verdict.blockers) + wait;
  if (verdict.status === "unsuited") return reasonsFor(verdict, crop, verdict.climateBlockers);
  if (verdict.status === "wait") return reasonsFor(verdict, crop, ["plantingMonths"]);
  if (verdict.status === "incomplete") {
    const ask = verdict.unanswered.length > 0 ? `ตอบเพิ่มเรื่อง ${questionNames(verdict.unanswered)} แล้วแอปจะสรุปได้แม่นขึ้น` : "";
    const names = verdict.noSource.map((key) => FACTORS.find((f) => f.key === key)!).map((f) => f.plainLabel ?? f.label);
    return (ask || `ยังไม่มีแหล่งข้อมูลของ${crop.nameTh}เรื่อง ${names.join(", ")}`) + wait;
  }
  const unknown = isPartlyKnown(verdict) ? `ยังไม่รู้เรื่อง ${questionNames(verdict.unanswered)} ` : "";
  const disputed = verdict.disputedMonth ? " ส่วนเดือนปลูก แหล่งข้อมูลแนะนำไม่ตรงกัน ดูทั้งสองแหล่งด้านล่าง" : "";
  return unknown + (careCount > 0 ? `ไม่มีข้อที่ห้ามปลูก แต่มี ${careCount} ข้อที่ควรดูแลเพิ่ม` : "ไม่มีข้อที่ต้องแก้จากข้อมูลที่มี") + disputed;
}

function planGaps(verdict: Verdict, crop: Crop): Plan["gaps"] {
  if (verdict.status !== "ready") return [];
  const gaps: Plan["gaps"] = [];
  if (verdict.noSource.includes("plantingMonths")) gaps.push({ key: "plantingMonths", text: `แอปยังไม่มีข้อมูลเดือนปลูกของ${crop.nameTh} ถามเกษตรอำเภอแม่ทะก่อน` });
  // ถ้ายังไม่รู้ข้อหลักด้วย detail พูดถึงแดดไปแล้ว
  if (verdict.unanswered.includes("light") && !isPartlyKnown(verdict)) gaps.push({ key: "light", text: "ยังไม่รู้เรื่องแดดของแปลงนี้" });
  return gaps;
}

export function buildPlan(plot: PlotFactors, crop: Crop, guide: Guide, climate: Climate | null, conflicts: SourceConflict[]): Plan {
  const verdict = judgeCrop(plot, crop, climate, conflicts);
  const compare = guideCompare(plot, crop, climate);
  const keep = (item: { key: FactorKey }) => !(verdict.disputedMonth && item.key === "plantingMonths");
  const fixGroups = guideFixGroups(guide, compare).filter(keep);
  return {
    verdict,
    headline: verdictHeadline(verdict),
    detail: verdictDetail(verdict, crop, fixGroups.length),
    gaps: planGaps(verdict, crop),
    rows: compare.rows.filter(keep),
    fixGroups,
  };
}

// อ่านสรุปด้านบนของหน้า: คำตัดสิน เหตุผล แล้ววิธีแก้ที่แสดงอยู่
export function planSpeech(plan: Plan, crop: Crop, noFixText: string): string[] {
  const sentences = [crop.nameTh, plan.headline, plan.detail, ...plan.gaps.map((gap) => gap.text)];
  const months = plan.verdict.disputedMonth
    ? [DISPUTED_TITLE, ...plan.verdict.disputedMonth.positions.map((position, i) => `แหล่งที่ ${i + 1} ${position.text}`)] : [];
  const fixFirst = plan.verdict.status === "fix"; // ลำดับเดียวกับบนจอ
  if (!fixFirst) sentences.push(...months);
  plan.fixGroups.slice(0, TOP_FIX_COUNT).forEach((group) => {
    sentences.push(group.label);
    if (group.fixes.length === 0) sentences.push(noFixText);
    group.fixes.forEach((fix) => sentences.push(fix.text));
  });
  if (fixFirst) sentences.push(...months);
  return sentences.map(toSpokenThai);
}
