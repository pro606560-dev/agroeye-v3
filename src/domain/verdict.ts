// สรุปว่าพืช 1 ชนิดปลูกในแปลงนี้ได้หรือยัง อ่านจากผลของ scoreCrop() โดยไม่เปลี่ยนคะแนน
// เหตุผลที่ต้องมี: คะแนนรวมกลบข้อที่ทำให้ปลูกไม่ได้ เช่น แปลงน้ำขังยังให้มันสำปะหลัง 86 จาก 100

import { CONFIDENCE_HIGH_MIN } from "./config.ts";
import { nextPlantingMonth } from "./reasons.ts";
import { compareResults, scoreCrop } from "./scoring.ts";
import type { Climate, Crop, CropResult, Factor, FactorKey, PlotFactors, SourceConflict } from "./types.ts";

// ready = พร้อมปลูก / wait = รอเดือนปลูก / fix = ต้องแก้ก่อน / unsuited = อากาศไม่เหมาะ แก้ที่แปลงไม่ได้ / incomplete = ข้อมูลไม่พอ
export type VerdictStatus = "ready" | "wait" | "fix" | "unsuited" | "incomplete";

export interface Verdict {
  status: VerdictStatus;
  result: CropResult;
  /** ข้อที่ได้ 0 และแก้ที่แปลงได้ */
  blockers: FactorKey[];
  /** ข้ออากาศที่ได้ 0 */
  climateBlockers: FactorKey[];
  /** เดือนปลูกถัดไป เมื่อเดือนที่เลือกไม่ใช่ช่วงปลูก */
  waitUntil: number | null;
  /** คำถามที่ผู้ใช้ยังไม่ได้ตอบ และพืชนี้ใช้คิดคะแนน */
  unanswered: FactorKey[];
  /** ปัจจัยที่ยังไม่มีแหล่งข้อมูลของพืชนี้ ผู้ใช้ตอบเพิ่มก็ไม่ช่วย */
  noSource: FactorKey[];
  /** เดือนที่เลือกอยู่ในคำแนะนำของแหล่งหนึ่ง แต่ไม่อยู่ในแหล่งที่สูตรใช้ */
  disputedMonth: SourceConflict | null;
}

const FIXABLE: FactorKey[] = ["ph", "texture", "drainage", "light"];
const CLIMATE: FactorKey[] = ["tempC", "rainMmYear"];
const ASKED: FactorKey[] = ["ph", "texture", "drainage", "plantingMonths", "light"];

function hasCropNeed(factor: Factor): boolean {
  const range: unknown = factor.cropRange;
  if (range === null) return false;
  if (typeof range !== "object" || Array.isArray(range)) return true;
  return Object.values(range as object).some((value) => value !== null);
}

export function monthConflict(cropId: string, conflicts: SourceConflict[]): SourceConflict | null {
  return conflicts.find((item) => item.cropId === cropId && item.factor === "plantingMonths") ?? null;
}

export function isDisputedMonth(conflict: SourceConflict | null, month: number | null): boolean {
  if (!conflict || month === null) return false;
  const [used, ...others] = conflict.positions;
  return !used!.months.includes(month) && others.some((position) => position.months.includes(month));
}

export function judgeCrop(plot: PlotFactors, crop: Crop, climate: Climate | null, conflicts: SourceConflict[] = []): Verdict {
  const result = scoreCrop(plot, crop, climate);
  const zeroIn = (keys: FactorKey[]) => result.factors.filter((f) => keys.includes(f.key) && f.factorScore === 0).map((f) => f.key);
  const conflict = monthConflict(crop.id, conflicts);
  const disputedMonth = isDisputedMonth(conflict, plot.month) ? conflict : null;
  const blockers = zeroIn(FIXABLE);
  const climateBlockers = zeroIn(CLIMATE);
  // เดือนที่ติดกับช่วงปลูกได้ 0.5 ในสูตร แต่ก็ยังไม่ใช่ช่วงปลูกตามแหล่งข้อมูล จึงให้รอเหมือนกัน
  const month = result.factors.find((f) => f.key === "plantingMonths")!;
  const wrongMonth = month.used && month.factorScore! < 1 && !disputedMonth;
  const waitUntil = wrongMonth ? nextPlantingMonth(plot.month!, crop.plantingMonths.months!) : null;
  const unanswered = result.factors.filter((f) => ASKED.includes(f.key) && f.plotValue === null && hasCropNeed(f)).map((f) => f.key);
  const noSource = result.factors.filter((f) => !hasCropNeed(f)).map((f) => f.key);

  // พืชที่ไม่ชอบน้ำขัง ถ้ายังไม่รู้ว่าแปลงน้ำขังไหม จะบอกว่าพร้อมปลูกไม่ได้ แม้ข้อมูลรวมจะถึงเกณฑ์
  const waterUnknown = crop.drainage.value === "good" && plot.drainage === null;
  let status: VerdictStatus = "ready";
  if (climateBlockers.length > 0) status = "unsuited";
  else if (blockers.length > 0) status = "fix";
  else if (result.coverage < CONFIDENCE_HIGH_MIN || waterUnknown) status = "incomplete";
  else if (waitUntil !== null) status = "wait";
  return { status, result, blockers, climateBlockers, waitUntil, unanswered, noSource, disputedMonth };
}

export const VERDICT_ORDER: VerdictStatus[] = ["ready", "wait", "fix", "unsuited", "incomplete"];

export interface VerdictGroup {
  status: VerdictStatus;
  items: { crop: Crop; verdict: Verdict }[];
}

// หน้าแนะนำพืช: กลุ่มพร้อมปลูกก่อน กลุ่มข้อมูลไม่พอไว้ท้าย ในกลุ่มเรียงตามคะแนนเดิม
export function groupCrops(plot: PlotFactors, crops: Crop[], climate: Climate | null, conflicts: SourceConflict[] = []): VerdictGroup[] {
  const items = crops.map((crop) => ({ crop, verdict: judgeCrop(plot, crop, climate, conflicts) }));
  return VERDICT_ORDER
    .map((status) => ({
      status,
      items: items.filter((item) => item.verdict.status === status)
        .sort((a, b) => compareResults(a.verdict.result, b.verdict.result)),
    }))
    .filter((group) => group.items.length > 0);
}
