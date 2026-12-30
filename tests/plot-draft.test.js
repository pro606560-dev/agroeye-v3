// @vitest-environment jsdom
// คำตอบ 5 คำถาม → แปลง และการแก้คำตอบของแปลงที่บันทึกแล้ว
import { beforeEach, expect, test } from "vitest";
import { UNKNOWN, buildPlot, createDraft, draftFromPlot, phError, phWord, stepError } from "../src/domain/plot-draft.ts";
import { correctLatestRound, findSavedPlot, latestLab, loadSavedPlots, makeRound, saveLabResult, saveRound } from "../src/storage/plots-store.ts";

beforeEach(() => localStorage.clear());
const answered = { ...createDraft(), texture: "medium", phText: "5,8", drainage: "poor", month: 5 };

test("ตอบครบได้แปลงตามที่ตอบ และ “ไม่ทราบ” กลายเป็น null", () => {
  expect(buildPlot(answered)).toMatchObject({ name: null, ph: 5.8, texture: "medium", drainage: "poor", month: 5, light: null, textureConfidence: "unsure" });
  const unknown = { ...createDraft(), texture: UNKNOWN, phUnknown: true, drainage: UNKNOWN, month: UNKNOWN, light: UNKNOWN };
  expect(buildPlot(unknown)).toMatchObject({ ph: null, texture: null, drainage: null, month: null, light: null, textureConfidence: null });
});

test("ยังไม่ตอบไปต่อไม่ได้ แต่ตอบว่าไม่ทราบไปต่อได้", () => {
  for (const step of ["soil", "ph", "water", "month", "light"]) {
    expect(stepError(createDraft(), step)).not.toBeNull();
    expect(stepError({ ...createDraft(), texture: UNKNOWN, phUnknown: true, drainage: UNKNOWN, month: UNKNOWN, light: UNKNOWN }, step)).toBeNull();
  }
});

test("pH: รับ 0 ถึง 14 เท่านั้น และคำข้างตัวเลขตรงเกณฑ์", () => {
  for (const text of ["", "-1", "14.1", "หก", "5.5.5"]) expect(phError(text), text).not.toBeNull();
  for (const text of ["0", "14", "5.5", "5,5"]) expect(phError(text), text).toBeNull();
  expect([5.5, 5.6, 6.6, 7.3, 7.4].map(phWord)).toEqual(["ดินเปรี้ยวมาก", "ดินเปรี้ยว", "ปกติ", "ปกติ", "ดินเป็นด่าง"]);
});

test("แปลง → คำตอบ → แปลง ได้ค่าเดิม และค่าที่หน้านี้ไม่ได้ถามไม่หาย", () => {
  const old = { name: "นา", ph: null, texture: "heavy", textureConfidence: "survey", drainage: "good", month: null, light: null, moisture: 40, surveyPointId: "a" };
  expect(buildPlot(draftFromPlot(old), old)).toEqual(old);
  expect(buildPlot({ ...draftFromPlot(old), texture: "light" }, old).textureConfidence).toBe("unsure");
});

test("แก้คำตอบ: แทนรอบล่าสุด ไม่เพิ่มประวัติ ผลแล็บและแปลงอื่นยังอยู่", () => {
  const plot = buildPlot(answered);
  const other = saveRound(null, makeRound(plot, {}, [], true));
  const id = saveRound(null, makeRound(plot, {}, [], true));
  saveLabResult(id, { om: 0.8, p: 3, k: 25 });
  expect(correctLatestRound(id, makeRound({ ...plot, drainage: "good", name: "ไร่บน" }, {}, [], true))).toBe(true);
  const record = findSavedPlot(id);
  expect(record.plot.drainage).toBe("good");
  expect(record.name).toBe("ไร่บน");
  expect(record.earlier).toEqual([]);
  expect(latestLab(record)).toMatchObject({ om: 0.8, p: 3, k: 25 });
  expect(loadSavedPlots().map((item) => item.id).sort()).toEqual([id, other].sort());
  expect(correctLatestRound("ไม่มี", makeRound(plot, {}, [], true))).toBe(false);
});
