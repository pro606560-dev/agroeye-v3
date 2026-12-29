// ตรรกะของหน้าปฏิทินปลูก (task 12) แยกจากหน้าจอเพื่อให้ npm test ทดสอบได้
// อ่านเดือนปลูกจาก crops.json เท่านั้น ห้ามเติมเดือนเอง

import type { Crop } from "./types.ts";

// ชื่อเดือนเต็ม ใช้เป็นหัวข้อของแต่ละเดือน (ชื่อย่ออยู่ใน MONTH_NAMES ใน reasons.ts)
export const MONTH_FULL_NAMES = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

export interface MonthlyClimate {
  monthlyTempC?: number[];
  monthlyRainMm?: number[];
}

export function plantingMonthsOf(crop: Pick<Crop, "plantingMonths">): number[] | null {
  const months = crop.plantingMonths?.months;
  return Array.isArray(months) ? months : null;
}

// คืน 12 ช่อง ช่องที่ 0 = ม.ค. แต่ละช่องคือ { month, crops } โดย crops เรียงตามลำดับใน crops.json
export function cropsByMonth(crops: Crop[]): { month: number; crops: Crop[] }[] {
  return MONTH_FULL_NAMES.map((_, index) => {
    const month = index + 1;
    const list = crops.filter((crop) => plantingMonthsOf(crop)?.includes(month));
    return { month, crops: list };
  });
}

// พืชที่ยังไม่มีแหล่งข้อมูลเดือนปลูก (months เป็น null)
export function cropsWithoutMonths(crops: Crop[]): Crop[] {
  return crops.filter((crop) => plantingMonthsOf(crop) === null);
}

// อ่านค่าอากาศรายเดือนจากไฟล์ climate-maetha.json ถ้าไม่มีค่าคืน null
// ฝนรายเดือนมีแต่ของ Open-Meteo (สถานีลำปางมีแค่ทั้งปี) จึงใช้แสดงเท่านั้น ไม่ได้ใช้คิดคะแนน
export function monthClimate(file: MonthlyClimate | null, month: number): { tempC: number | null; rainMm: number | null } {
  const temp = file?.monthlyTempC?.[month - 1];
  const rain = file?.monthlyRainMm?.[month - 1];
  return {
    tempC: typeof temp === "number" ? temp : null,
    rainMm: typeof rain === "number" ? rain : null,
  };
}

// ฝนเดือนที่มากที่สุด ใช้กำหนดความยาวแถบฝน
export function maxMonthlyRain(file: MonthlyClimate | null): number | null {
  const list = (file?.monthlyRainMm ?? []).filter((value) => typeof value === "number");
  return list.length > 0 ? Math.max(...list) : null;
}
