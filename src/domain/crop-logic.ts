// ตรรกะของหน้ารายละเอียดพืช ไม่แตะหน้าจอ จึงทดสอบใน npm test ได้

import { FACTORS } from "./factors.ts";
import { MONTH_NAMES, TEXTURE_NAMES } from "./reasons.ts";
import type { CropResult, Factor, FactorKey, FactorOf, Range, RangePair, Sourced, Texture, TextureNeed } from "./types.ts";

export const NO_DATA_TEXT = "ยังไม่มีข้อมูล — สอบถามเกษตรอำเภอแม่ทะ";
export const NO_FIX_TEXT = "ยังไม่มีวิธีแก้ที่มีแหล่งอ้างอิง — สอบถามเกษตรอำเภอแม่ทะ";
export const NO_VALUE_TEXT = "ยังไม่มีข้อมูล";
export const LAB_HINT = "ส่งดินตรวจได้ที่สถานีพัฒนาที่ดินลำปาง";

// 0.25 เกิดได้จากตัวกรองความหนาวเท่านั้น (0.5 × 0.5)
export type VerdictWord = "ผ่าน" | "พอได้" | "ไม่ค่อยดี" | "ไม่ผ่าน" | "ยังไม่มีข้อมูล";
export const VERDICT_WORDS: Record<number, VerdictWord> = { 1: "ผ่าน", 0.5: "พอได้", 0.25: "ไม่ค่อยดี", 0: "ไม่ผ่าน" };
export const DRAINAGE_WORDS = { good: "น้ำไม่ขัง", poor: "น้ำขัง" };
export const LIGHT_WORDS = { "full-sun": "แดดจัด", shade: "ร่มรำไร" };
export const CROP_DRAINAGE_WORDS = { good: "น้ำไม่ขัง", "poor-ok": "ทนน้ำขังได้" };
export const CROP_LIGHT_WORDS = { "full-sun": "แดดจัด", "partial-ok": "ทนร่มรำไรได้" };

// ---------- แหล่งข้อมูล ----------

// source อาจมีหลายรหัส เช่น "DOA-CASSAVA-2563 (optimal), ECOCROP-CASSAVA (tolerable)"
export function sourceCodesOf(source: string | null | undefined): string[] {
  return source ? source.match(/[A-Z][A-Z0-9-]+/g) ?? [] : [];
}

// ให้เลขแหล่งตามลำดับที่พบในหน้า เลขเดียวกันถ้าเป็นแหล่งเดียวกัน
export interface Citations {
  codes: string[];
  cite(source: string | null | undefined): string;
}

export function createCitations(): Citations {
  const codes: string[] = [];
  return {
    codes,
    cite(source: string | null | undefined): string {
      const numbers = sourceCodesOf(source).map((code) => {
        if (!codes.includes(code)) codes.push(code);
        return codes.indexOf(code) + 1;
      });
      return numbers.length > 0 ? `ที่มา: แหล่ง ${numbers.join(", ")}` : "";
    },
  };
}

// note แสดงได้เฉพาะช่องที่มีแหล่ง ถ้า source เป็น null ตัวเลขใน note ยังไม่มีที่มา
export function sourcedNote(field: Sourced): string | null {
  return field.source && field.note ? field.note : null;
}

// ---------- ตาราง "ทำไมได้คะแนนนี้" ----------

// เช่น [5, 6.5] = "5–6.5" และ [1500, null] = "1500 ขึ้นไป"
export function rangeText([min, max]: Range): string {
  if (max === null) return `${min} ขึ้นไป`;
  return min === null ? `ไม่เกิน ${max}` : `${min}–${max}`;
}

export function rangeNeedText(range: RangePair, prefix: string, unit: string): string | null {
  const parts: string[] = [];
  if (range.optimal) parts.push(`${prefix}${rangeText(range.optimal)}${unit}`);
  if (range.tolerable) parts.push(`ทนได้ ${prefix}${rangeText(range.tolerable)}${unit}`);
  return parts.length > 0 ? parts.join(", ") : null;
}

export function textureNames(list: Texture[]): string {
  return list.map((key) => TEXTURE_NAMES[key]).join(", ");
}

export function textureNeedText({ good, ok }: TextureNeed): string | null {
  const parts: string[] = [];
  if (good?.length) parts.push(textureNames(good));
  if (ok?.length) parts.push(`พอได้ ${textureNames(ok)}`);
  return parts.length > 0 ? parts.join(", ") : null;
}

export function monthNames(months: number[]): string {
  return months.map((month) => MONTH_NAMES[month - 1]).join(", ");
}

type FactorTexts = {
  [K in FactorKey]: {
    plot: (value: NonNullable<FactorOf<K>["plotValue"]>, factor: FactorOf<K>) => string;
    need: (range: NonNullable<FactorOf<K>["cropRange"]>) => string | null;
  };
};

export const FACTOR_TEXTS: FactorTexts = {
  ph: {
    plot: (value) => `pH ${value}`,
    need: (range) => rangeNeedText(range, "pH ", ""),
  },
  texture: { plot: (value) => TEXTURE_NAMES[value], need: textureNeedText },
  drainage: {
    plot: (value) => DRAINAGE_WORDS[value],
    need: (value) => CROP_DRAINAGE_WORDS[value],
  },
  plantingMonths: {
    plot: (value) => MONTH_NAMES[value - 1],
    need: (months) => monthNames(months),
  },
  tempC: {
    plot: tempPlotText,
    need: (range) => rangeNeedText(range, "", " องศา"),
  },
  rainMmYear: {
    plot: (value) => `${value.toLocaleString("en-US")} มม. ต่อปี`, // 1107 → "1,107"
    need: (range) => rangeNeedText(range, "", " มม. ต่อปี"),
  },
  light: {
    plot: (value) => LIGHT_WORDS[value],
    need: (value) => CROP_LIGHT_WORDS[value],
  },
};

// "27.5 องศา (เฉลี่ย พ.ค.–ธ.ค.)" หรือ "26.7 องศา (เฉลี่ยทั้งปี)" และบอกถ้าหน้าหนาวเย็นเกินไป
export function tempPlotText(value: number, factor: FactorOf<"tempC">): string {
  const months = factor.tempMonths;
  let basis = "เฉลี่ยทั้งปี";
  if (months && months.length === 1) basis = `เฉลี่ยเดือน ${MONTH_NAMES[months[0] - 1]}`;
  if (months && months.length > 1) {
    basis = `เฉลี่ย ${MONTH_NAMES[months[0] - 1]}–${MONTH_NAMES[months[months.length - 1] - 1]}`;
  }
  const cold = factor.coldPenalty ? " แต่หน้าหนาวเย็นเกินไปสำหรับพืชนี้" : "";
  return `${value} องศา (${basis})${cold}`;
}

export interface FactorRow {
  key: FactorKey;
  label: string;
  plotText: string;
  needText: string;
  verdict: VerdictWord;
}

// ปัจจัยแต่ละตัวมีชนิดค่าต่างกัน จุดนี้จุดเดียวที่มองเป็นชนิดรวม
interface AnyFactorText {
  plot: (value: Factor["plotValue"], factor: Factor) => string;
  need: (range: Factor["cropRange"]) => string | null;
}

export function factorRow(factor: Factor): FactorRow {
  const texts = FACTOR_TEXTS[factor.key] as AnyFactorText;
  const info = FACTORS.find((f) => f.key === factor.key)!;
  const need = factor.cropRange == null ? null : texts.need(factor.cropRange);
  return {
    key: factor.key,
    label: info.plainLabel ?? info.label,
    plotText: factor.plotValue === null ? NO_VALUE_TEXT : texts.plot(factor.plotValue, factor),
    needText: need ?? NO_VALUE_TEXT,
    verdict: factor.used ? VERDICT_WORDS[factor.factorScore!]! : NO_VALUE_TEXT,
  };
}

export function factorRows(result: CropResult): FactorRow[] {
  return result.factors.map(factorRow);
}

// "11-21" = "ประมาณ 21 พ.ย."
export function harvestDateText(monthDay: string): string {
  const [month, day] = monthDay.split("-").map(Number) as [number, number];
  return `ประมาณ ${day} ${MONTH_NAMES[month - 1]}`;
}
