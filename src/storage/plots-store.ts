// เก็บแปลงที่บันทึกไว้ในเครื่อง (localStorage) ไม่แตะหน้าจอ จึงทดสอบใน npm test ได้
// แต่ละแปลงเก็บผลรอบล่าสุดไว้ด้านบน และรอบก่อน ๆ ไว้ใน earlier (ใหม่สุดอยู่หน้า)
// รูปร่าง: { id, name, date, plot, top3: [{ id, score }], appVersion, usedClimate, answers, earlier: [...],
//          plantings: [...], dataVersion }
// dataVersion 1 (ไม่มีเลข) = แปลงที่บันทึกจากแอปเวอร์ชัน 1.0–1.1 / 2 = มีรอบปลูก (plantings) เพิ่ม task 19

import { APP_VERSION, TOP_CROP_COUNT } from "../domain/config.ts";
import { MONTH_NAMES } from "../domain/reasons.ts";
import type { CropResult, Lab, Plot } from "../domain/types.ts";
import { asList } from "../domain/util.ts";
import { readStorage, removeStorage, writeStorage } from "./storage.ts";

export const PLOTS_KEY = "plots";
export const PLOTS_DATA_VERSION = 2;
export const STORAGE_CHECK_KEY = "storage-check";

export interface TopCrop {
  id: string;
  score: number | null;
}

export type SavedLab = Lab & { savedAt: string };

/** ผลการตรวจ 1 รอบ */
export interface PlotRound {
  date: string;
  plot: Plot;
  top3: TopCrop[];
  appVersion: string;
  usedClimate: boolean;
  answers: unknown;
  lab?: SavedLab;
}

export interface Planting {
  id: string;
  cropId: string | null;
  otherName: string | null;
  plantedOn: string | null;
  harvestedOn: string | null;
  note: string | null;
}

export interface PlotRecord extends PlotRound {
  id: string;
  name: string | null;
  earlier: PlotRound[];
  plantings: Planting[];
  dataVersion?: number;
}

export interface RankChange {
  rank: number;
  before: TopCrop | null;
  after: TopCrop | null;
  same: boolean;
}

// ลองเขียนแล้วลบ เพื่อรู้ว่าเครื่องนี้เก็บข้อมูลได้ไหม (โหมดไม่ระบุตัวตนบางเครื่องเก็บไม่ได้)
export function canUseStorage() {
  return writeStorage(STORAGE_CHECK_KEY, 1) && removeStorage(STORAGE_CHECK_KEY);
}

// คืนรายการแปลงเรียงจากตรวจล่าสุด ถ้าข้อมูลเสียคืนรายการว่าง
export function loadSavedPlots(): PlotRecord[] {
  const list = readStorage<PlotRecord[]>(PLOTS_KEY, []);
  if (!Array.isArray(list)) return [];
  return list.filter((record) => record && record.id && record.date)
    .map(upgradePlotRecord)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// ตัวแปลงข้อมูลเก่า: แปลงที่บันทึกก่อนเวอร์ชัน 1.2 ไม่มีรอบปลูก ให้เติมรายการว่าง ของเดิมไม่หาย
// แปลงตอนอ่านทุกครั้ง แล้วจะถูกเขียนเป็นรูปแบบใหม่เองเมื่อบันทึกครั้งถัดไป
export function upgradePlotRecord(record: PlotRecord): PlotRecord {
  if (record.dataVersion && record.dataVersion >= PLOTS_DATA_VERSION) return record;
  return {
    ...record,
    earlier: Array.isArray(record.earlier) ? record.earlier : [],
    plantings: Array.isArray(record.plantings) ? record.plantings : [],
    dataVersion: PLOTS_DATA_VERSION,
  };
}

export function findSavedPlot(id: string): PlotRecord | null {
  return loadSavedPlots().find((record) => record.id === id) ?? null;
}

// เก็บเฉพาะรหัสพืชกับคะแนนของพืชที่แนะนำ (ไม่เกิน 3 อันดับ)
export function topThreeOf(recommended: CropResult[]): TopCrop[] {
  return recommended.slice(0, TOP_CROP_COUNT).map((result) => ({ id: result.cropId, score: result.score }));
}

// ผลการตรวจ 1 รอบ answers คือคำตอบในหน้ากรอก ใช้ตอนกด "แก้ข้อมูล"
export function makeRound(plot: Plot, answers: unknown, recommended: CropResult[], usedClimate: boolean, now = new Date()): PlotRound {
  return {
    date: now.toISOString(),
    plot,
    top3: topThreeOf(recommended),
    appVersion: APP_VERSION,
    usedClimate,
    answers: structuredClone(answers),
  };
}

// บันทึกรอบใหม่ ถ้า plotId ตรงกับแปลงเดิม รอบเดิมจะย้ายไปอยู่ใน earlier
// คืนรหัสแปลงถ้าบันทึกสำเร็จ คืน null ถ้าเครื่องเก็บข้อมูลไม่ได้
export function saveRound(plotId: string | null, round: PlotRound): string | null {
  const list = loadSavedPlots();
  const old = list.find((record) => record.id === plotId);
  let record: PlotRecord;
  if (old) {
    // รอบปลูกเป็นของแปลง ไม่ใช่ของรอบตรวจ จึงไม่ย้ายไป earlier
    const { id, name, earlier, plantings, dataVersion, ...lastRound } = old;
    record = { ...round, id, name: round.plot.name, earlier: [lastRound, ...earlier], plantings, dataVersion };
  } else {
    record = { ...round, id: newPlotId(), name: round.plot.name, earlier: [], plantings: [], dataVersion: PLOTS_DATA_VERSION };
  }
  const others = list.filter((item) => item.id !== record.id);
  return writeStorage(PLOTS_KEY, [record, ...others]) ? record.id : null;
}

// แก้คำตอบของรอบล่าสุด (เช่น เพิ่งรู้ค่า pH) เป็นการแก้ให้ถูก ไม่ใช่การตรวจรอบใหม่ จึงไม่ย้ายของเดิมไป earlier
// ผลแล็บและรอบปลูกยังอยู่ คืน true ถ้าบันทึกสำเร็จ
export function correctLatestRound(plotId: string, round: PlotRound): boolean {
  const list = loadSavedPlots();
  const old = list.find((record) => record.id === plotId);
  if (!old) return false;
  const record: PlotRecord = { ...old, ...round, name: round.plot.name };
  return writeStorage(PLOTS_KEY, [record, ...list.filter((item) => item.id !== plotId)]);
}

// รหัสไม่ซ้ำ: เวลา + เลขสุ่ม (บันทึกเร็ว ๆ ในมิลลิวินาทีเดียวกันก็ไม่ชน)
export function newPlotId(prefix = "p"): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

// task 25: บันทึกผลตรวจดินจากห้องแล็บลงรอบตรวจล่าสุดของแปลง เป็น lab: { om, p, k, savedAt }
// แปลงเก่าที่ไม่มี lab ไม่ต้องแปลงข้อมูล (อ่านด้วย latestLab ซึ่งคืน null ได้) คืน true ถ้าบันทึกสำเร็จ
export function saveLabResult(plotId: string, lab: Lab, now = new Date()): boolean {
  const list = loadSavedPlots();
  const record = list.find((item) => item.id === plotId);
  if (!record) return false;
  record.lab = { om: lab.om, p: lab.p, k: lab.k, savedAt: now.toISOString() };
  return writeStorage(PLOTS_KEY, list);
}

// ผลแล็บล่าสุดของแปลง: รอบล่าสุดก่อน ถ้าไม่มีดูรอบก่อน ๆ (ตรวจแปลงซ้ำแล้ว ผลแล็บเดิมย้ายไปอยู่ใน earlier) ไม่มีเลยคืน null
export function latestLab(record: Pick<PlotRecord, "lab" | "earlier"> | null | undefined): SavedLab | null {
  if (!record) return null;
  return [record, ...asList(record.earlier)].find((round) => round?.lab)?.lab ?? null;
}

// คืน true ถ้าลบสำเร็จ
export function deleteSavedPlot(id: string): boolean {
  const list = loadSavedPlots();
  return writeStorage(PLOTS_KEY, list.filter((record) => record.id !== id));
}

// ล้างประวัติทั้งหมด (หน้าตั้งค่า task 16) คืน true ถ้าลบสำเร็จ
export function clearSavedPlots() {
  return removeStorage(PLOTS_KEY);
}

// วันที่แบบไทย พ.ศ. เช่น "5 พ.ย. 2569"
export function thaiDate(isoText: string): string {
  const date = new Date(isoText);
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear() + 543}`;
}

// เทียบพืชทีละอันดับ ระหว่างครั้งก่อนกับครั้งนี้
export function compareTop3(before: TopCrop[], after: TopCrop[]): RankChange[] {
  const count = Math.max(before.length, after.length);
  return Array.from({ length: count }, (_, index) => ({
    rank: index + 1,
    before: before[index] ?? null,
    after: after[index] ?? null,
    same: before[index]?.id === after[index]?.id,
  }));
}
