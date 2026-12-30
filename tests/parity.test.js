// แกนใหม่ต้องได้ผลเหมือนแอปรุ่นเดิมทุกค่า (คำตอบเดิมอยู่ใน tests/golden/legacy.json)
import { createHash } from "node:crypto";
import { describe, expect, test } from "vitest";
import { climate, scenarios } from "../src/data/index.ts";
import surveyPoints from "../src/data/survey-points.json";
import * as cropLogic from "../src/domain/crop-logic.ts";
import * as fertilizer from "../src/domain/fertilizer-logic.ts";
import * as guideLogic from "../src/domain/guide-logic.ts";
import * as reasons from "../src/domain/reasons.ts";
import * as resultLogic from "../src/domain/result-logic.ts";
import * as scoring from "../src/domain/scoring.ts";
import * as speech from "../src/domain/speech-text.ts";
import { buildCases, SECTIONS } from "./golden/cases.js";
import { goldenCrops as crops, goldenGuides as guides } from "./golden/data.js";
import golden from "./golden/legacy.json";

const core = { ...cropLogic, ...fertilizer, ...guideLogic, ...reasons, ...resultLogic, ...scoring, ...speech };
const cases = buildCases(core, { crops, guides, scenarios, points: surveyPoints.points, climate });

describe("เทียบกับแอปรุ่นเดิม", () => {
  test("คะแนน 6 พื้นที่ × 12 เดือน × 12 พืช ทั้งแบบใช้และไม่ใช้ข้อมูลอากาศ", () => {
    expect(Object.keys(cases.table)).toHaveLength(6 * 12 * 2);
    expect(cases.table).toEqual(golden.table);
  });

  test.each(SECTIONS)("รายละเอียดทุกตัวอักษร: %s", (name) => {
    expect(cases[name]).toHaveLength(golden.hashes[name].count);
    const hash = createHash("sha256").update(JSON.stringify(cases[name])).digest("hex");
    expect(hash).toBe(golden.hashes[name].sha256);
  });
});
