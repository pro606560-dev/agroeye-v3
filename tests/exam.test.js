// ข้อสอบเฉลย 22 ข้อที่คิดแยกจากโค้ด (วิธีคิดอยู่ใน docs/HAND-CALC.md)
// ห้ามแก้ tests/expected.json ถ้าผลไม่ตรงให้แก้โค้ด
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test, vi } from "vitest";
import { guides as liveGuides, scenarios } from "../src/data/index.ts";
import { recommendFertilizer } from "../src/domain/fertilizer-logic.ts";
import { plotFromScenario, rankCrops, scoreCrop } from "../src/domain/scoring.ts";
import expected from "./expected.json";
import { goldenCrops as crops, goldenGuides as guides } from "./golden/data.js";

const cropById = (id) => crops.find((crop) => crop.id === id) ?? null;

const { month, climate } = expected.settings;
const plotOf = (id) => plotFromScenario(scenarios.find((s) => s.id === id), month);

describe("คะแนน", () => {
  test.each(expected.scoreCases)("$id: $scenario × $cropId = $expectedScore", ({ scenario, cropId, expectedScore }) => {
    const { score } = scoreCrop(plotOf(scenario), cropById(cropId), climate);
    expect(Math.abs(score - expectedScore)).toBeLessThanOrEqual(1); // ยอมต่าง ±1 จากการปัดเศษ เหมือนข้อสอบเดิม
  });
});

describe("กฎ", () => {
  const rules = {
    r1: () => {
      const coverage = (id) => scoreCrop(plotOf("hs"), cropById(id), climate).coverage;
      expect(coverage("tamarind")).toBeLessThan(coverage("cassava"));
    },
    r2: () => {
      for (const { id } of scenarios) for (const result of rankCrops(plotOf(id), crops, climate).top) {
        expect(result.factors.filter((f) => f.used).length).toBeGreaterThanOrEqual(2);
      }
    },
    // สูตรต้องไม่พึ่ง AI เน็ต หรือหน้าจอ ตรวจทั้งโฟลเดอร์ domain
    r3: () => {
      const dir = new URL("../src/domain/", import.meta.url);
      for (const file of readdirSync(dir)) {
        expect(readFileSync(new URL(file, dir), "utf8"), file).not.toMatch(/gemini|askAi|callAi|fetch\(|from "react/i);
      }
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ปิดเน็ตเพื่อทดสอบ"));
      for (const { id } of scenarios) rankCrops(plotOf(id), crops, climate);
      expect(fetchSpy).not.toHaveBeenCalled();
      fetchSpy.mockRestore();
    },
    // ค่าเซนเซอร์อย่างเดียวต้องไม่ได้ตัวเลขปุ๋ย
    r4: () => {
      const sensorOnly = { nitrogen: 40, phosphorus: 12, potassium: 80, sensorPh: 6.2, sensorEc: 350 };
      expect(guides).toHaveLength(3);
      for (const guide of guides) for (const lab of [{ om: null, p: null, k: null }, sensorOnly]) {
        expect(recommendFertilizer(guide, lab, { lateRainOrIrrigated: true })).toMatchObject({ n: null, p2o5: null, k2o: null });
      }
    },
  };
  test.each(expected.ruleCases)("$id: $rule", ({ id }) => rules[id]());
});

// ใช้ตารางปุ๋ยชุดที่แอปแสดงจริง (ไม่ใช่ชุดเดิมที่ล็อกไว้)
describe("ปุ๋ย", () => {
  test.each(expected.fertilizerCases)("$id: $cropId", ({ cropId, lab, options, expected: answer }) => {
    const { n, p2o5, k2o, unit } = recommendFertilizer(liveGuides.find((guide) => guide.cropId === cropId), lab, options);
    expect({ n, p2o5, k2o, unit }).toEqual(answer);
  });
});
