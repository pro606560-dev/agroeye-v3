// ข้อมูลอากาศของแม่ทะที่ฝังมากับแอป ใช้คิดคะแนนได้แม้ไม่มีเน็ต

import type { Climate } from "../domain/types.ts";

// บอกผู้ใช้ว่าตัวเลขอากาศมาจากไหน (แสดงในหน้าผล)
export const CLIMATE_NOTE = "ข้อมูลอากาศ: อุณหภูมิรายเดือนของแม่ทะจาก Open-Meteo (เฉลี่ย 2559–2568) "
  + "ส่วนฝนทั้งปีและอุณหภูมิทั้งปีใช้สถานีอุตุนิยมวิทยาลำปางแทน เพราะแม่ทะไม่มีสถานีวัด";

export interface ClimateFile {
  monthlyTempC: number[];
  monthlyRainMm?: number[];
  station?: { annualMeanTempC?: number; coldestMonthMinTempC?: number; rainMmYear?: number };
}

// เลือกค่าที่สูตรคะแนนใช้ (ดูความหมายแต่ละช่องใน scoring.ts)
export function climateForScoring(file: ClimateFile): Climate {
  const station = file.station ?? {};
  return {
    monthlyTempC: file.monthlyTempC,
    annualMeanTempC: station.annualMeanTempC ?? null,
    coldestMonthMinTempC: station.coldestMonthMinTempC ?? null,
    rainMmYear: station.rainMmYear ?? null,
  };
}

export function isValidClimateFile(file: ClimateFile | null | undefined): file is ClimateFile {
  return file != null && Array.isArray(file.monthlyTempC) && file.monthlyTempC.length === 12;
}
