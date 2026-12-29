// นำเข้าแปลงจากแอปรุ่นเดิม ซึ่งอยู่โดเมนเดียวกันและเก็บไว้ที่คีย์ agroeye.plots
// อ่านอย่างเดียว ห้ามเขียนหรือลบคีย์ของแอปเดิม แอปเดิมต้องใช้ต่อได้เหมือนเดิม
import type { Plot, PlotDrainage, PlotLight, Texture } from "../domain/types.ts";
import { asList, isPlainObject } from "../domain/util.ts";
import { PLOTS_KEY, type PlotRecord, type PlotRound, type Planting, type TopCrop, loadSavedPlots, upgradePlotRecord } from "./plots-store.ts";
import { writeStorage } from "./storage.ts";

export const LEGACY_PLOTS_KEY = "agroeye.plots";

const oneOf = <T extends string>(value: unknown, allowed: T[]): T | null => (allowed.includes(value as T) ? (value as T) : null);
const numberIn = (value: unknown, min: number, max: number): number | null =>
  (typeof value === "number" && value >= min && value <= max ? value : null);
const isDate = (value: unknown): value is string => typeof value === "string" && !Number.isNaN(Date.parse(value));

// ค่าที่สูตรใช้ต้องอยู่ในช่วงที่รู้จัก ถ้าผิดให้เป็น null = ไม่รู้ ห้ามเดา ค่าอื่นเก็บไว้ตามเดิม
function cleanPlot(raw: Record<string, unknown>): Plot {
  const month = numberIn(raw.month, 1, 12);
  return {
    ...raw,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name : null,
    ph: numberIn(raw.ph, 0, 14),
    texture: oneOf<Texture>(raw.texture, ["heavy", "medium", "light"]),
    drainage: oneOf<PlotDrainage>(raw.drainage, ["good", "poor"]),
    month: month !== null && Number.isInteger(month) ? month : null,
    light: oneOf<PlotLight>(raw.light, ["full-sun", "shade"]),
  };
}

function cleanRound(raw: unknown): PlotRound | null {
  if (!isPlainObject(raw) || !isDate(raw.date) || !isPlainObject(raw.plot)) return null;
  const { lab, ...rest } = raw;
  const round = { ...rest, plot: cleanPlot(raw.plot), top3: asList(raw.top3 as TopCrop[]) } as unknown as PlotRound;
  if (isPlainObject(lab) && isDate(lab.savedAt)) {
    round.lab = { om: numberIn(lab.om, 0, 100), p: numberIn(lab.p, 0, 9999), k: numberIn(lab.k, 0, 9999), savedAt: lab.savedAt };
  }
  return round;
}

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);
const day = (value: unknown): string | null => (typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(value) ? value : null);

function cleanPlanting(raw: unknown): Planting | null {
  if (!isPlainObject(raw)) return null;
  const id = text(raw.id), cropId = text(raw.cropId), otherName = text(raw.otherName);
  if (!id || (!cropId && !otherName)) return null;
  return { id, cropId, otherName, plantedOn: day(raw.plantedOn), harvestedOn: day(raw.harvestedOn), note: text(raw.note) };
}

function cleanRecord(raw: unknown): PlotRecord | null {
  const round = cleanRound(raw);
  if (!round || !isPlainObject(raw) || typeof raw.id !== "string" || !raw.id) return null;
  return upgradePlotRecord({
    ...round,
    id: raw.id,
    name: round.plot.name,
    earlier: asList(raw.earlier as unknown[]).map(cleanRound).filter((item) => item !== null),
    plantings: asList(raw.plantings as unknown[]).map(cleanPlanting).filter((item) => item !== null),
  });
}

/** แปลงของแอปเดิมที่ยังไม่ได้นำเข้า */
export function legacyPlotsToImport(): PlotRecord[] {
  let list: unknown;
  try {
    list = JSON.parse(window.localStorage.getItem(LEGACY_PLOTS_KEY) ?? "[]");
  } catch {
    return []; // ข้อมูลเดิมเสียหรืออ่านไม่ได้ ถือว่าไม่มีอะไรให้นำเข้า
  }
  if (!Array.isArray(list)) return [];
  const have = new Set(loadSavedPlots().map((record) => record.id));
  return list.map(cleanRecord).filter((record) => record !== null).filter((record) => {
    const isNew = !have.has(record.id);
    have.add(record.id);
    return isNew;
  });
}

/** คัดลอกเข้ามา คืนจำนวนแปลงที่ได้ หรือ null ถ้าเครื่องเก็บข้อมูลไม่ได้ กดซ้ำไม่เกิดแปลงซ้ำ */
export function importLegacyPlots(): number | null {
  const incoming = legacyPlotsToImport();
  if (incoming.length === 0) return 0;
  return writeStorage(PLOTS_KEY, [...loadSavedPlots(), ...incoming]) ? incoming.length : null;
}
