// คำตอบระหว่างกรอกแปลง 5 คำถาม ไม่แตะหน้าจอ
// "unknown" = ผู้ใช้ตอบว่าไม่ทราบ ต่างจาก null ซึ่งแปลว่ายังไม่ได้ตอบ ตอนสร้างแปลงทั้งคู่กลายเป็น null

import { PH_INPUT_MAX, PH_INPUT_MIN, PH_NORMAL_MAX, PH_NORMAL_MIN, PH_VERY_ACID_MAX } from "./config.ts";
import { type SoilTestAnswers, textureConfidence } from "./soil-test.ts";
import type { Plot, PlotDrainage, PlotLight, SensorReading, Texture } from "./types.ts";
import { isBlank, isTextInRange, parseDecimal } from "./util.ts";

export const UNKNOWN = "unknown";
type OrUnknown<T> = T | typeof UNKNOWN | null;

export interface PlotDraft extends SoilTestAnswers {
  nameText: string;
  texture: OrUnknown<Texture>;
  phText: string;
  phUnknown: boolean;
  drainage: OrUnknown<PlotDrainage>;
  month: OrUnknown<number>;
  light: OrUnknown<PlotLight>;
  /** ค่าจากเครื่องวัด เก็บไว้ดูเทียบ ไม่ลงช่อง pH เองจนกว่าผู้ใช้จะกดใช้ */
  sensor?: SensorReading | null;
}

export type PlotStep = "soil" | "ph" | "water" | "month" | "light" | "name";
/** 5 คำถามของแปลงใหม่ ส่วนชื่อ (name) อยู่ท้ายข้อสุดท้ายและแก้ทีหลังได้ */
export const PLOT_STEPS: PlotStep[] = ["soil", "ph", "water", "month", "light"];

export function createDraft(): PlotDraft {
  return {
    nameText: "", texture: null, phText: "", phUnknown: false, drainage: null, month: null, light: null,
    ballAnswer: null, bottleSandText: "", bottleTotalText: "", bottleCloudy: null,
    feelSticky: null, feelCracks: null, feelPonding: null, feelSandy: null,
  };
}

// ใช้ตอนแก้คำตอบ อ่านจากแปลง ไม่อ่านจาก answers เพราะแปลงจากแอปรุ่นเดิมเก็บ answers คนละแบบ
export function draftFromPlot(plot: Plot): PlotDraft {
  return {
    ...createDraft(),
    nameText: plot.name ?? "",
    texture: plot.texture ?? UNKNOWN,
    phText: plot.ph === null ? "" : String(plot.ph),
    phUnknown: plot.ph === null,
    drainage: plot.drainage ?? UNKNOWN,
    month: plot.month ?? UNKNOWN,
    light: plot.light ?? UNKNOWN,
    ...(plot.sensor && { sensor: plot.sensor }),
  };
}

export function phError(text: string): string | null {
  if (isBlank(text)) return "ยังไม่ได้ใส่ค่า pH ใส่ตัวเลข หรือกด “ไม่ทราบ” ถ้ายังไม่ได้วัด";
  if (isTextInRange(text, PH_INPUT_MIN, PH_INPUT_MAX)) return null;
  return `ค่า pH ต้องอยู่ระหว่าง ${PH_INPUT_MIN} ถึง ${PH_INPUT_MAX} ลองดูตัวเลขอีกครั้ง`;
}

// คำง่ายข้างตัวเลข pH ไม่มีผลกับคะแนน
export function phWord(ph: number): string {
  if (ph <= PH_VERY_ACID_MAX) return "ดินเปรี้ยวมาก";
  if (ph < PH_NORMAL_MIN) return "ดินเปรี้ยว";
  return ph > PH_NORMAL_MAX ? "ดินเป็นด่าง" : "ปกติ";
}

export function stepError(draft: PlotDraft, step: PlotStep): string | null {
  if (step === "name") return null;
  if (step === "ph") return draft.phUnknown ? null : phError(draft.phText);
  if (step === "soil") return draft.texture ? null : "ยังไม่ได้เลือกดิน แตะรูปที่ใกล้กับดินในแปลงที่สุด";
  if (step === "water") return draft.drainage ? null : "ยังไม่ได้เลือกคำตอบ แตะข้อที่ตรงกับแปลง หรือแตะ “ไม่ทราบ”";
  if (step === "month") return draft.month ? null : "ยังไม่ได้เลือกเดือน แตะเดือนที่อยากปลูก หรือแตะ “ยังไม่รู้เดือน”";
  return draft.light ? null : "ยังไม่ได้เลือกคำตอบ แตะข้อที่ตรงกับแปลง หรือแตะ “ไม่ทราบ”";
}

const known = <T>(value: OrUnknown<T>): T | null => (value === UNKNOWN ? null : value as T | null);

// previous = แปลงเดิมตอนแก้คำตอบ ค่าที่หน้านี้ไม่ได้ถาม (เช่น ความชื้นจากแอปรุ่นเดิม) ต้องไม่หาย
export function buildPlot(draft: PlotDraft, previous: Plot | null = null): Plot {
  const texture = known(draft.texture);
  const sameTexture = previous !== null && previous.texture === texture;
  return {
    ...previous,
    name: draft.nameText.trim() || null,
    ph: draft.phUnknown ? null : parseDecimal(draft.phText),
    texture,
    textureConfidence: sameTexture ? previous.textureConfidence ?? null
      : texture && textureConfidence({ ...draft, texture, prefilled: [] }),
    drainage: known(draft.drainage),
    month: known(draft.month),
    light: known(draft.light),
    ...(draft.sensor && { sensor: draft.sensor }),
  };
}
