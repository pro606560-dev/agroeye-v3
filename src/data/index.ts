// ทางเข้าเดียวของข้อมูลในแอป ไฟล์ทั้งหมดฝังมากับแอปตอน build จึงใช้ออฟไลน์ได้ทันที
// ความถูกต้องของไฟล์ตรวจใน tests/data.test.js ก่อน build ทุกครั้ง หน้าจอจึงไม่ต้องตรวจซ้ำ

import type { Climate, Crop, Guide, Scenario, SourceConflict } from "../domain/types.ts";
import { climateForScoring, type ClimateFile } from "./climate.ts";
import climateJson from "./climate-maetha.json";
import guidesJson from "./crop-guides.json";
import cropsJson from "./crops.json";
import conflictsJson from "./source-conflicts.json";
import scenariosJson from "./test-scenarios.json";
import sourcesMarkdown from "./SOURCES.md?raw";
import { parseSourceNames, type SourceInfo } from "./sources.ts";

// JSON ให้ชนิดกว้างกว่าที่ใช้จริง (เช่น string แทน "heavy") จึงระบุชนิดที่จุดนี้จุดเดียว
export const crops = cropsJson.crops as unknown as Crop[];
export const guides = guidesJson.guides as unknown as Guide[];
export const scenarios = scenariosJson.scenarios as unknown as Scenario[];
export const conflicts = conflictsJson.conflicts as unknown as SourceConflict[];
export const climateFile: ClimateFile = climateJson;
export const climate: Climate = climateForScoring(climateFile);
export const sources: Map<string, SourceInfo> = parseSourceNames(sourcesMarkdown);

export function cropById(id: string): Crop | null {
  return crops.find((crop) => crop.id === id) ?? null;
}

// พืชที่ยังไม่มีคู่มือเต็ม ใช้หน้าแผนปลูกเดียวกันได้ ส่วนที่ว่างหน้าจอบอกว่ายังไม่มีข้อมูล
export function guideOrEmpty(cropId: string): Guide {
  return guideByCropId(cropId) ?? { cropId, summary: null, fixes: [], steps: [], quality: [], problems: [], soilTestFertilizer: null };
}

export function guideByCropId(id: string): Guide | null {
  return guides.find((guide) => guide.cropId === id) ?? null;
}
