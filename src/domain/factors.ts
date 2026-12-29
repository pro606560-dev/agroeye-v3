// 7 ปัจจัยที่ใช้คิดคะแนน และค่าที่ยอมรับ

import type { FactorKey, Texture } from "./types.ts";

// 7 ปัจจัยที่ใช้คิดคะแนนได้ (ดู docs/SPEC.md หัวข้อ 4.1)
export const FACTORS: { key: FactorKey; label: string; plainLabel?: string }[] = [
  { key: "ph", label: "pH", plainLabel: "ความเปรี้ยวของดิน (pH)" },
  { key: "texture", label: "ประเภทดิน" },
  { key: "drainage", label: "การระบายน้ำ", plainLabel: "น้ำขัง" },
  { key: "plantingMonths", label: "เดือนปลูก" },
  { key: "tempC", label: "อุณหภูมิ" },
  { key: "rainMmYear", label: "ฝน" },
  { key: "light", label: "แสง" },
];

export const TEXTURES: Texture[] = ["heavy", "medium", "light"];
