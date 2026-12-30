// ข้อความจากบอร์ดวัดดิน: อ่านถูก ข้อความเสียต้องทิ้ง และค่าจากเซนเซอร์ต้องไม่เปลี่ยนคำตัดสินหรือปุ๋ย
import { describe, expect, test } from "vitest";
import { climate, crops, guides } from "../src/data/index.ts";
import { recommendFertilizer } from "../src/domain/fertilizer-logic.ts";
import { buildPlot, createDraft, draftFromPlot } from "../src/domain/plot-draft.ts";
import { rankCrops } from "../src/domain/scoring.ts";
import { parseSensorLine, summarizeReads } from "../src/domain/sensor-line.ts";

// สองบรรทัดนี้ได้จากการรันโค้ด agroeye-uno จริงบน UNO จำลอง (simavr) กับเซนเซอร์จำลอง
const FULL = "AE1;SM=31.2;ST=27.4;EC=210;PH=6.2;N=12;P=8;K=60;SAL=115;CAP=409;RES=531;AT=29.3;AH=64;*06";
const NO_SOIL = "AE1;CAP=409;RES=531;AT=29.3;AH=64;*1A";
const sign = (body) => `${body}*${[...body].reduce((sum, c) => sum ^ c.charCodeAt(0), 0).toString(16).toUpperCase().padStart(2, "0")}`;

describe("อ่านข้อความจากบอร์ด", () => {
  test("บรรทัดครบ และบรรทัดที่ยังไม่ต่อ 8in1", () => {
    expect(parseSensorLine(`${FULL}\r`)).toEqual({ SM: 31.2, ST: 27.4, EC: 210, PH: 6.2, N: 12, P: 8, K: 60, SAL: 115, CAP: 409, RES: 531, AT: 29.3, AH: 64 });
    expect(parseSensorLine(NO_SOIL)).toEqual({ CAP: 409, RES: 531, AT: 29.3, AH: 64 });
  });

  test("ข้อความเสีย ขาดหัว หรือขาดท้าย คืน null", () => {
    for (const text of [FULL.replace("6.2", "8.2"), FULL.slice(5), FULL.slice(0, -1), "", "hello", sign("AE2;PH=6;")]) expect(parseSensorLine(text), text).toBeNull();
  });

  test("ค่าเกินช่วง ไม่ใช่ตัวเลข หรือชื่อที่ไม่รู้จัก ถูกตัดออก ค่าอื่นยังอยู่", () => {
    expect(parseSensorLine(sign("AE1;PH=62;SM=nan;ST=-1.5;XX=1;toString=1;EC=;AH=50;"))).toEqual({ ST: -1.5, AH: 50 });
  });

  test("ค่ากลางของ 5 ครั้ง ค่าที่ได้ไม่ถึง 3 ครั้งไม่แสดง", () => {
    const now = new Date("2027-01-02T03:00:00Z");
    const reads = [6.1, 6.3, 9.9, 6.2, 6.2].map((PH, i) => ({ PH, ...(i < 2 && { EC: 200 }) }));
    expect(summarizeReads(reads, now)).toEqual({ readAt: now.toISOString(), values: { PH: { value: 6.2, min: 6.1, max: 9.9 } } });
    expect(summarizeReads([{}, {}, {}, {}, {}])).toBeNull();
  });
});

describe("ค่าจากเซนเซอร์แสดงอย่างเดียว", () => {
  const draft = { ...createDraft(), texture: "medium", phText: "6.5", drainage: "good", month: 5, light: "full-sun" };
  const line = parseSensorLine(FULL);
  const sensor = summarizeReads([line, line, line]);

  test("pH จากเครื่องไม่ลงช่อง pH เอง และค่าทั้งหมดอยู่ต่อหลังแก้แปลง", () => {
    const plot = buildPlot({ ...draft, sensor });
    expect(plot.ph).toBe(6.5);
    expect(plot.sensor).toEqual(sensor);
    expect(buildPlot(draftFromPlot(plot), plot).sensor).toEqual(sensor);
    expect(buildPlot(draft)).not.toHaveProperty("sensor");
  });

  test("คะแนนทุกพืชและปุ๋ยทุกตารางเหมือนตอนไม่มีเครื่องวัด", () => {
    expect(rankCrops(buildPlot({ ...draft, sensor }), crops, climate)).toEqual(rankCrops(buildPlot(draft), crops, climate));
    for (const guide of guides) expect(recommendFertilizer(guide, { om: null, p: null, k: null, ...sensor.values }, {})).toMatchObject({ n: null, p2o5: null, k2o: null });
  });
});
