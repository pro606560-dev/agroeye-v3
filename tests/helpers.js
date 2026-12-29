// ตัวช่วยของเทสต์ที่ย้ายมาจากแอปรุ่นเดิม ชื่อฟังก์ชันคงเดิมเพื่อให้เทียบกับของเก่าได้ง่าย
import { readFileSync } from "node:fs";
import { expect } from "vitest";
import * as data from "../src/data/index.ts";
import { parseSourceCodes, parseSourceNames } from "../src/data/sources.ts";
import surveyPoints from "../src/data/survey-points.json";
import { PLOTS_KEY, makeRound } from "../src/storage/plots-store.ts";
import { STORAGE_PREFIX } from "../src/storage/storage.ts";
import { keepValidGuides } from "./validators/guide-validate.js";
import { keepValidCrops } from "./validators/validate.js";

export const PROOF_MONTH = 5; // เดือนที่หน้าพิสูจน์สมมติฐานของแอปเดิมใช้

export const assertEqual = (actual, expected, message) =>
  expect(JSON.stringify(actual), message).toBe(JSON.stringify(expected));
export const assertTrue = (value, message) => expect(value, message).toBeTruthy();

// ข้อมูลฝังมากับแอปแล้ว คืนสำเนาเพื่อให้เทสต์แก้ค่าได้โดยไม่กระทบข้ออื่น
export const loadCrops = async (path) => (path ? loadCropsFile(path) : structuredClone(data.crops));
export const loadScenarios = async () => structuredClone(data.scenarios);
export const loadSurveyPoints = async () => structuredClone(surveyPoints.points);
export const getGuides = async () => structuredClone(data.guides);
export const getClimate = async () => data.climate;
export const cropById = (crops, id) => crops.find((crop) => crop.id === id);
export const guideByCropId = (guides, id) => guides.find((guide) => guide.cropId === id) ?? null;

// ---------- อ่านไฟล์ข้อมูลตรง ๆ แบบเดียวกับแอปเดิม ใช้ตรวจไฟล์จริงและไฟล์ที่ตั้งใจทำให้เสีย ----------

export const CROPS_URL = "src/data/crops.json";
export const CROP_GUIDES_URL = "src/data/crop-guides.json";
export const SOURCES_URL = "src/data/SOURCES.md";
export const CLIMATE_URL = "src/data/climate-maetha.json";

export async function fetchText(path) {
  return readFileSync(path, "utf8");
}

// คืน null ถ้าไฟล์หายหรือ JSON เสีย
export async function fetchJson(path) {
  try {
    return JSON.parse(await fetchText(path));
  } catch (err) {
    console.warn(`อ่านไฟล์ ${path} ไม่ได้: ${err.message}`);
    return null;
  }
}

export async function loadSourceNames() {
  return parseSourceNames(await fetchText(SOURCES_URL));
}

export async function loadSourceCodes(path = SOURCES_URL) {
  try {
    const codes = parseSourceCodes(await fetchText(path));
    return codes.size > 0 ? codes : null;
  } catch {
    return null;
  }
}

export async function loadCropsFile(path = CROPS_URL) {
  const file = await fetchJson(path);
  return Array.isArray(file?.crops) ? keepValidCrops(file.crops, await loadSourceCodes()) : [];
}

export async function loadCropGuides(path = CROP_GUIDES_URL, crops = data.crops) {
  const file = await fetchJson(path);
  return Array.isArray(file?.guides) ? keepValidGuides(file.guides, crops, await loadSourceCodes()) : [];
}

// ---------- แปลงและพืชสมมติ ----------

export const OK_PLOT = { ph: 6, texture: "medium", drainage: "good", month: 5, light: null };

export function makeScoringCrop(changes = {}) {
  return {
    id: "fake",
    nameTh: "พืชสมมติ",
    ph: { optimal: [5, 7], tolerable: [4, 8] },
    tempC: { optimal: null, tolerable: null },
    rainMmYear: { optimal: null, tolerable: null },
    texture: { good: null, ok: null },
    drainage: { value: null },
    light: { value: null },
    plantingMonths: { months: null },
    risks: [],
    ...changes,
  };
}

export const factorOf = (result, key) => result.factors.find((factor) => factor.key === key);

// เก็บข้อความเตือนจาก console.warn ระหว่างรัน fn
export async function captureWarnings(fn) {
  const original = console.warn;
  const warnings = [];
  console.warn = (message) => warnings.push(String(message));
  try {
    await fn();
  } finally {
    console.warn = original;
  }
  return warnings;
}

// ---------- คู่มือสมมติ ----------

export const GUIDE_TEST_CODES = new Set(["AAA", "BBB"]);
export const GUIDE_TEST_CROPS = [{ id: "fake" }, { id: "fake2" }];

// คู่มือสมมติที่ถูกต้อง ใช้เป็นตัวตั้งแล้วทำให้เสียทีละจุด
export function makeGoodGuide(cropId = "fake") {
  return {
    cropId,
    summary: { text: "พืชสมมติ", source: "AAA" },
    fixes: [
      { factor: "ph", when: "low", text: "ใส่ปูน", source: "AAA" },
      { factor: "drainage", when: "poor", text: "ทำร่องน้ำ", source: "BBB" },
    ],
    steps: [{ stage: "prepare", text: "ไถดิน", source: "AAA" }],
    quality: [{ text: "เก็บตอนแก่", source: "AAA" }],
    problems: [{ type: "deficiency", name: "ขาดธาตุ", sign: "ใบเหลือง", fix: null, source: "AAA" }],
    soilTestFertilizer: {
      source: "AAA",
      om: [{ min: null, max: 1, n: 15 }, { min: 1, max: 2, n: 10 }, { min: 2, max: null, n: 5 }],
      p: [{ min: null, max: 10, p2o5: 10 }, { min: 10, max: null, p2o5: 5 }],
      k: [{ min: null, max: 60, k2o: 15 }, { min: 60, max: null, k2o: 10 }],
    },
  };
}

// ทำให้คู่มือเสียด้วย breakIt แล้วคืนคู่มือที่ผ่านตัวตรวจ (เงียบ console ไว้)
export async function cleanBrokenGuide(breakIt, codes = GUIDE_TEST_CODES) {
  const guide = makeGoodGuide();
  breakIt(guide);
  let kept;
  const warnings = await captureWarnings(() => {
    kept = keepValidGuides([guide], GUIDE_TEST_CROPS, codes);
  });
  return { kept, warnings };
}

// ---------- แปลงที่บันทึก (ใช้ในเทสต์แบบ jsdom) ----------

// เริ่มจากไม่มีแปลง แล้วคืนของเดิมให้หลังเทสต์
export function withCleanPlots(fn) {
  const fullKey = STORAGE_PREFIX + PLOTS_KEY;
  const backup = window.localStorage.getItem(fullKey);
  window.localStorage.removeItem(fullKey);
  try {
    fn();
  } finally {
    if (backup === null) window.localStorage.removeItem(fullKey);
    else window.localStorage.setItem(fullKey, backup);
  }
}

export function fakeRound(name, cropIds, date) {
  const recommended = cropIds.map((id, index) => ({ cropId: id, score: 90 - index * 10 }));
  const plot = { name, ph: 6, texture: "medium" };
  return makeRound(plot, { nameText: name ?? "" }, recommended, true, new Date(date));
}

export function withBrokenStorage(fn) {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = () => { throw new Error("QuotaExceededError"); };
  try {
    fn();
  } finally {
    Storage.prototype.setItem = original;
  }
}
