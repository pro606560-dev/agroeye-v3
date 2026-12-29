// รอบปลูก (task 19): บันทึกว่าแปลงนี้ปลูกอะไรจริง ปลูกเมื่อไร เก็บเกี่ยวเมื่อไร
// เก็บไว้ในแปลงที่บันทึกแล้ว (record.plantings ใน plots-store.ts) ไม่แตะหน้าจอ จึงทดสอบใน npm test ได้
// รอบปลูกเป็นแค่บันทึกของเกษตรกร ไม่เข้าสูตรคะแนนและไม่เปลี่ยนอันดับพืช
// รูปร่าง: { id, cropId, otherName, plantedOn, harvestedOn, note }
// วันที่เก็บแบบ "YYYY-MM-DD" ปี ค.ศ. ตามที่ช่องวันที่ของเบราว์เซอร์ให้มา (แสดงผลเป็น พ.ศ.)

import { MONTH_NAMES } from "../domain/reasons.ts";
import { PLOTS_KEY, type Planting, loadSavedPlots, newPlotId } from "./plots-store.ts";
import { writeStorage } from "./storage.ts";

export const OTHER_CROP = "other";
export const PLANTING_NOTE_MAX = 100;
export const PLANTING_OTHER_MAX = 40;

export interface PlantingInput {
  cropId: string;
  otherName: string;
  plantedOn: string;
  harvestedOn: string;
  note: string;
}

// คืนรายการข้อความผิดพลาด ถ้ากรอกถูกคืนรายการว่าง
// input มาจากฟอร์ม: { cropId, otherName, plantedOn, harvestedOn, note } (ทุกช่องเป็นข้อความ)
export function plantingErrors(input: PlantingInput): string[] {
  const errors: string[] = [];
  if (!input.cropId) errors.push("เลือกพืชที่ปลูกก่อน");
  else if (input.cropId === OTHER_CROP && !input.otherName.trim()) errors.push("พิมพ์ชื่อพืชที่ปลูก");
  if (input.plantedOn && input.harvestedOn && input.harvestedOn < input.plantedOn) {
    errors.push("วันเก็บเกี่ยวต้องอยู่หลังวันปลูก");
  }
  if (input.note.trim().length > PLANTING_NOTE_MAX) errors.push(`หมายเหตุยาวได้ไม่เกิน ${PLANTING_NOTE_MAX} ตัวอักษร`);
  return errors;
}

// แปลงคำตอบในฟอร์มเป็นรอบปลูก 1 รอบ (ช่องที่เว้นว่างเก็บเป็น null)
export function makePlanting(input: PlantingInput): Planting {
  const isOther = input.cropId === OTHER_CROP;
  return {
    id: newPlotId("r"),
    cropId: isOther ? null : input.cropId,
    otherName: isOther ? input.otherName.trim().slice(0, PLANTING_OTHER_MAX) : null,
    plantedOn: input.plantedOn || null,
    harvestedOn: input.harvestedOn || null,
    note: input.note.trim() || null,
  };
}

// แก้รายการรอบปลูกของแปลงเดียว แล้วเขียนกลับ คืน true ถ้าบันทึกสำเร็จ
export function changePlantings(plotId: string, change: (plantings: Planting[]) => Planting[]): boolean {
  const list = loadSavedPlots();
  const record = list.find((item) => item.id === plotId);
  if (!record) return false;
  const updated = { ...record, plantings: change(record.plantings) };
  return writeStorage(PLOTS_KEY, list.map((item) => (item.id === plotId ? updated : item)));
}

export function addPlanting(plotId: string, planting: Planting): boolean {
  return changePlantings(plotId, (plantings) => [planting, ...plantings]);
}

export function deletePlanting(plotId: string, plantingId: string): boolean {
  return changePlantings(plotId, (plantings) => plantings.filter((item) => item.id !== plantingId));
}

// เรียงรอบที่ปลูกล่าสุดไว้บน รอบที่ไม่ได้ใส่วันปลูกไว้ท้าย
export function sortedPlantings(plantings: Planting[]): Planting[] {
  return [...plantings].sort((a, b) => (b.plantedOn ?? "").localeCompare(a.plantedOn ?? ""));
}

// "2026-06-15" → "15 มิ.ย. 2569" (แยกเลขเอง ไม่ใช้ new Date จะได้ไม่เพี้ยนเพราะเขตเวลา)
export function thaiDay(dayText: string): string {
  const [year, month, day] = dayText.split("-").map(Number) as [number, number, number];
  return `${day} ${MONTH_NAMES[month - 1]} ${year + 543}`;
}
