// ชนิดข้อมูลกลางของแอป ค่า null = "ยังไม่มีข้อมูล" เสมอ ห้ามเดาเติม

export type Texture = "heavy" | "medium" | "light";
export type PlotDrainage = "good" | "poor";
export type CropDrainage = "good" | "poor-ok";
export type PlotLight = "full-sun" | "shade";
export type CropLight = "full-sun" | "partial-ok";

/** [ต่ำสุด, สูงสุด] ฝั่งที่เป็น null = ไม่จำกัด */
export type Range = [number | null, number | null];

export interface Sourced {
  source: string | null;
  note?: string | null;
}

export interface RangePair {
  optimal: Range | null;
  tolerable: Range | null;
}

export interface TextureNeed {
  good: Texture[] | null;
  ok: Texture[] | null;
}

export interface CareItem {
  text: string;
  source: string | null;
}

export interface RiskItem {
  risk: string;
  fix: string | null;
  source: string | null;
}

export interface Crop {
  id: string;
  nameTh: string;
  group: string;
  lifeForm?: "annual" | "perennial";
  tempBasis?: "growing_season_mean" | "annual_mean";
  ph: RangePair & Sourced;
  tempC: RangePair & Sourced;
  rainMmYear: RangePair & Sourced;
  texture: TextureNeed & Sourced;
  drainage: { value: CropDrainage | null } & Sourced;
  light: { value: CropLight | null } & Sourced;
  plantingMonths: { months: number[] | null } & Sourced;
  cycleDays: { value: [number, number] | null } & Sourced;
  coldLimitC?: { value: [number, number] | null } & Sourced;
  harvestApprox?: { value: string | null } & Sourced;
  photoperiodSensitive?: boolean;
  care: CareItem[];
  risks: RiskItem[];
  localEvidence: { text: string | null; source: string | null };
  todo?: string[];
}

/** ส่วนของแปลงที่สูตรคะแนนใช้ */
export interface PlotFactors {
  ph: number | null;
  texture: Texture | null;
  drainage: PlotDrainage | null;
  month: number | null;
  light: PlotLight | null;
}

export type TextureConfidence = "survey" | "fairly-sure" | "unsure";

export type SensorKey = "PH" | "SM" | "ST" | "EC" | "N" | "P" | "K" | "SAL" | "CAP" | "RES" | "AT" | "AH";

/** ค่ากลางของการอ่านหลายครั้ง พร้อมค่าต่ำสุดและสูงสุด */
export interface SensorValue { value: number; min: number; max: number }

export interface SensorReading {
  readAt: string;
  values: Partial<Record<SensorKey, SensorValue>>;
}

/** แปลงที่ผู้ใช้กรอก ช่องที่ขึ้นด้วย ? มีเฉพาะแปลงที่นำเข้าจากแอปรุ่นเดิม และไม่ใช้คิดคะแนน */
export interface Plot extends PlotFactors {
  name: string | null;
  surveyPointId?: string | null;
  textureConfidence?: TextureConfidence | null;
  moisture?: number | null;
  nitrogen?: number | null;
  phosphorus?: number | null;
  potassium?: number | null;
  sensorTempC?: number | null;
  sensorLight?: number | null;
  sensorPh?: number | null;
  sensorEc?: number | null;
  /** ค่าจากบอร์ดที่อ่านผ่าน USB แสดงอย่างเดียว ไม่ใช้คิดคะแนนหรือปุ๋ย */
  sensor?: SensorReading | null;
}

export interface Climate {
  monthlyTempC: number[] | null;
  annualMeanTempC: number | null;
  coldestMonthMinTempC: number | null;
  rainMmYear: number | null;
}

// ---------- ผลคะแนน ----------

interface FactorValues {
  ph: { plotValue: number | null; cropRange: RangePair };
  texture: { plotValue: Texture | null; cropRange: TextureNeed };
  drainage: { plotValue: PlotDrainage | null; cropRange: CropDrainage | null };
  plantingMonths: { plotValue: number | null; cropRange: number[] | null };
  tempC: { plotValue: number | null; cropRange: RangePair };
  rainMmYear: { plotValue: number | null; cropRange: RangePair };
  light: { plotValue: PlotLight | null; cropRange: CropLight | null };
}

export type FactorKey = keyof FactorValues;

export type FactorOf<K extends FactorKey> = {
  key: K;
  /** 1, 0.5, 0.25 (โดนลดเพราะหนาว), 0 หรือ null = ไม่มีข้อมูล */
  factorScore: number | null;
  weight: number;
  used: boolean;
  tempMonths?: number[] | null;
  coldPenalty?: boolean;
} & FactorValues[K];

export type Factor = { [K in FactorKey]: FactorOf<K> }[FactorKey];

/** ปัจจัย 1 ตัว: อ่านค่าจากไหน และให้คะแนนอย่างไร */
export interface FactorRule<K extends FactorKey> {
  key: K;
  plotValue: (plot: PlotFactors, climate: Climate | null, crop: Crop) => FactorValues[K]["plotValue"] | undefined;
  cropRange: (crop: Crop) => FactorValues[K]["cropRange"];
  score: (
    value: FactorValues[K]["plotValue"],
    range: FactorValues[K]["cropRange"],
    crop: Crop,
    climate: Climate | null,
  ) => number | null;
}

export type Confidence = "high" | "medium" | "low";

export interface CropResult {
  cropId: string;
  score: number | null;
  coverage: number;
  confidence: Confidence;
  factors: Factor[];
}

export interface Ranking {
  top: CropResult[];
  others: CropResult[];
  notEnoughData: CropResult[];
}

// ---------- คู่มือปลูก ----------

export type FixWhen = "low" | "high" | "heavy" | "medium" | "light" | "poor" | "any";
export type Stage = "prepare" | "plant" | "care" | "fertilize" | "harvest";

export interface GuideFix {
  factor: FactorKey;
  when: FixWhen;
  text: string;
  source: string;
}

export interface GuideStep {
  stage: Stage;
  text: string;
  source: string;
}

export interface GuideProblem {
  type: "deficiency" | "pest" | "disease" | "weather";
  name: string;
  sign: string;
  fix: string | null;
  source: string;
}

export type LabKey = "om" | "p" | "k";
export type AmountKey = "n" | "p2o5" | "k2o";

/** 1 ขั้นในตารางปุ๋ย: min ≤ ค่า < max (รวม max ด้วยถ้า maxInclusive) */
export type Band = {
  /** true = ค่าที่ตรงขอบบนพอดีอยู่ในขั้นนี้ (ต้นฉบับเขียนช่วงปิด เช่น 8–12) */
  maxInclusive?: boolean;
  min: number | null;
  max: number | null;
  label: string;
  extra?: string;
} & Partial<Record<AmountKey, number>>;

export interface SplitRule {
  maxOnce: number;
  nutrients: AmountKey[];
  onceNote: number;
  splitNote: number;
}

export interface FertilizerTable {
  source: string;
  unit: string;
  table?: string;
  basis?: string;
  om: Band[];
  p: Band[];
  k: Band[];
  notes?: string[];
  lateRainNFactor?: number;
  splitRule?: SplitRule;
}

export interface Guide {
  cropId: string;
  summary: { text: string; source: string } | null;
  fixes: GuideFix[];
  steps: GuideStep[];
  quality: { text: string; source: string }[];
  problems: GuideProblem[];
  soilTestFertilizer: FertilizerTable | null;
}

export type Lab = Record<LabKey, number | null>;

export interface FertilizerResult extends Record<AmountKey, number | null> {
  unit: string | null;
  bands: Record<LabKey, Band | null>;
  nFactor: number | null;
  notes: string[];
}

export interface FertilizerOptions {
  lateRainOrIrrigated?: boolean;
}

export interface Scenario extends Partial<PlotFactors> {
  id: string;
  name: string;
  source?: string;
}

/** เรื่องที่แหล่งข้อมูลแนะนำไม่ตรงกัน ตัวแรกใน positions คือค่าที่สูตรใช้ */
export interface SourceConflict {
  cropId: string;
  factor: "plantingMonths";
  positions: { months: number[]; text: string; source: string }[];
}
