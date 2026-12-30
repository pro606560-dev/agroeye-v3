// @vitest-environment jsdom
// เทสต์ปุ๋ยตามผลตรวจดิน + ค่าเซนเซอร์แบบประมาณ (task 25)
// ตัวเลขเฉลยปุ๋ยเต็ม ๆ อยู่ในข้อสอบเฉลย f1–f10 (tests/expected.json) ไฟล์นี้ตรวจกฎรอบ ๆ
import { test } from "vitest";
import { approxLevel, findBand, formatAmount, hasLabValue, parseLabForm, recommendFertilizer, sensorApproxRows } from "../src/domain/fertilizer-logic.ts";
import { guideStepGroups } from "../src/domain/guide-logic.ts";
import { guideSpeechSentences, toSpokenThai } from "../src/domain/speech-text.ts";
import { findSavedPlot, latestLab, saveLabResult, saveRound } from "../src/storage/plots-store.ts";
import { assertEqual, assertTrue, cleanBrokenGuide, cropById, fakeRound, fetchText, getGuides, guideByCropId, loadCrops, withCleanPlots } from "./helpers.js";

async function fertilizerGuide(cropId) {
  return guideByCropId(await getGuides(), cropId);
}

// ---------- findBand ----------

test("ปุ๋ย findBand: ค่าตรงขอบอ่านตามเครื่องหมายในตารางต้นฉบับ", async () => {
  const om = (await fertilizerGuide("cassava")).soilTestFertilizer.om;
  assertEqual(findBand(om, 0.6).label, "0.60–1.00", "ขอบล่าง 0.6");
  assertEqual(findBand(om, 0.59).label, "<0.60");
  assertEqual(findBand(om, 1.0).label, "1.00–2.00", "ต้นฉบับซ้อนกันที่ 1.00 ใช้ขั้นนี้");
  assertEqual(findBand(om, 2.0).label, "1.00–2.00", "2.0 ไม่มากกว่า 2");
  assertEqual(findBand(om, 2.01).label, ">2.00");
  assertEqual(findBand(om, 0).label, "<0.60", "ขั้นแรก min เป็น null = ไม่จำกัด");
  assertEqual(findBand(om, 50).label, ">2.00", "ขั้นสุดท้าย max เป็น null = ไม่จำกัด");
});

test("ปุ๋ย findBand: ค่า null, undefined, ไม่ใช่ตัวเลข หรือไม่มีตาราง คืน null", async () => {
  const om = (await fertilizerGuide("maize")).soilTestFertilizer.om;
  assertEqual(findBand(om, null), null);
  assertEqual(findBand(om, undefined), null);
  assertEqual(findBand(om, "1.5"), null);
  assertEqual(findBand(om, NaN), null);
  assertEqual(findBand(null, 1.5), null);
});

// ---------- recommendFertilizer ----------

test("ปุ๋ย: ตัวเลขทุกตัวอ่านจากตาราง ผลแล็บค่าเดียวกันได้ตัวเลขเดียวกับขั้นในไฟล์", async () => {
  for (const cropId of ["maize", "cassava", "longan"]) {
    const guide = await fertilizerGuide(cropId);
    const table = guide.soilTestFertilizer;
    table.om.forEach((band) => {
      const value = band.min === null ? 0 : band.min + 0.01; // ค่าในขั้น ส่วนค่าที่ตรงขอบมีเทสต์แยก
      assertEqual(recommendFertilizer(guide, { om: value, p: null, k: null }).n, band.n, `${cropId} OM ${value}`);
    });
    assertEqual(recommendFertilizer(guide, { om: 1, p: 1, k: 1 }).unit, table.unit);
  }
});

test("ปุ๋ย: มันสำปะหลังเลือกข้อความ ใส่ครั้งเดียว / แบ่งใส่ 2 ครั้ง ตามเกณฑ์ในไฟล์ (ข้อ f1, f2)", async () => {
  const guide = await fertilizerGuide("cassava");
  const [onceNote, splitNote] = [guide.soilTestFertilizer.splitRule.onceNote, guide.soilTestFertilizer.splitRule.splitNote]
    .map((index) => guide.soilTestFertilizer.notes[index]);
  const f1 = recommendFertilizer(guide, { om: 0.8, p: 3, k: 25 });
  assertTrue(f1.notes.includes(splitNote) && !f1.notes.includes(onceNote), "f1 เกินเกณฑ์ต้องแบ่งใส่");
  const f2 = recommendFertilizer(guide, { om: 1.5, p: 12, k: 60 });
  assertTrue(f2.notes.includes(onceNote) && !f2.notes.includes(splitNote), "f2 ไม่เกินเกณฑ์ใส่ครั้งเดียว");
  const unknown = recommendFertilizer(guide, { om: null, p: 3, k: 120 });
  assertTrue(!unknown.notes.includes(onceNote) && !unknown.notes.includes(splitNote), "ไม่มี N และ K ไม่เกิน ยังบอกไม่ได้");
});

test("ปุ๋ย: ขั้นที่มี extra ขึ้นคำแนะนำปุ๋ยอินทรีย์ (ข้อ f5) ขั้นอื่นไม่ขึ้น", async () => {
  const guide = await fertilizerGuide("maize");
  const extra = guide.soilTestFertilizer.om[0].extra.replace(/^\+\s*/, "");
  const extraNote = `ใส่เพิ่ม: ${extra}`; // notes ของตารางข้าวโพดมีคำว่าปุ๋ยอินทรีย์อยู่แล้ว จึงตรวจข้อความแบบเต็ม
  assertTrue(recommendFertilizer(guide, { om: 0.7, p: 8, k: 40 }).notes.includes(extraNote));
  assertTrue(!recommendFertilizer(guide, { om: 1.5, p: 12, k: 80 }).notes.includes(extraNote));
});

test("ปุ๋ย: ปลูกปลายฝนคูณ N ด้วยตัวคูณในไฟล์ (ข้าวโพด) พืชที่ไม่มีตัวคูณ ติ๊กแล้วไม่เปลี่ยน", async () => {
  const maize = await fertilizerGuide("maize");
  const factor = maize.soilTestFertilizer.lateRainNFactor;
  const normal = recommendFertilizer(maize, { om: 0.5, p: 1, k: 1 });
  const late = recommendFertilizer(maize, { om: 0.5, p: 1, k: 1 }, { lateRainOrIrrigated: true });
  assertEqual(late.n, normal.n * factor);
  assertEqual([late.p2o5, late.k2o, late.nFactor], [normal.p2o5, normal.k2o, factor]);
  const longan = await fertilizerGuide("longan");
  const lab = { om: 1, p: 50, k: 120 };
  assertEqual(recommendFertilizer(longan, lab, { lateRainOrIrrigated: true }), recommendFertilizer(longan, lab));
});

test("ปุ๋ย กฎ r4: มีแต่ค่าเซนเซอร์ ไม่มีผลแล็บ ไม่ได้ตัวเลขปุ๋ย / คู่มือที่ไม่มีตาราง ได้ null", async () => {
  const guide = await fertilizerGuide("cassava");
  const sensorPlot = { nitrogen: 40, phosphorus: 12, potassium: 80, sensorPh: 6.2, sensorEc: 350 };
  const fromSensor = recommendFertilizer(guide, sensorPlot);
  assertEqual([fromSensor.n, fromSensor.p2o5, fromSensor.k2o], [null, null, null]);
  assertEqual(recommendFertilizer(guide, null).n, null);
  assertEqual(recommendFertilizer(guide, { om: -1, p: "12", k: null }).p2o5, null, "ค่าติดลบหรือข้อความไม่นับ");
  const noTable = recommendFertilizer({ cropId: "x", soilTestFertilizer: null }, { om: 1, p: 1, k: 1 });
  assertEqual([noTable.n, noTable.unit, noTable.notes], [null, null, []]);
});

// ---------- ระดับโดยประมาณ ----------

test("ปุ๋ย approxLevel: P/K ได้ ต่ำ / ปานกลาง / สูง ตามขั้นในตาราง และ N คืน null", async () => {
  const cassava = await fertilizerGuide("cassava");
  assertEqual(approxLevel(cassava, "p", 3), "ต่ำ");
  assertEqual(approxLevel(cassava, "p", 12), "ปานกลาง");
  assertEqual(approxLevel(cassava, "p", 30), "ปานกลาง", "ตาราง: 5–30 กับ >30");
  assertEqual(approxLevel(cassava, "p", 30.1), "สูง");
  assertEqual(approxLevel(cassava, "k", 89.9), "ปานกลาง");
  assertEqual(approxLevel(cassava, "n", 40), null, "N ไม่แปลงเป็นระดับ");
  assertEqual(approxLevel(cassava, "om", 1), null);
  assertEqual(approxLevel(cassava, "k", null), null);
  const longan = await fertilizerGuide("longan");
  assertEqual([approxLevel(longan, "k", 40), approxLevel(longan, "k", 60), approxLevel(longan, "k", 150)], ["ต่ำ", "ปานกลาง", "สูง"]);
});

test("ปุ๋ย ค่าประมาณของแปลง: ไม่มี N/P/K คืน null / มีบางค่า ค่าที่ไม่มีเป็น null", async () => {
  const guide = await fertilizerGuide("maize");
  assertEqual(sensorApproxRows(guide, { nitrogen: null, phosphorus: null, potassium: null }), null);
  assertEqual(sensorApproxRows(guide, {}), null, "แปลงเก่าไม่มีช่อง N/P/K");
  assertEqual(sensorApproxRows(guide, { nitrogen: 40, phosphorus: null, potassium: 80 }),
    { n: 40, p: { value: null, level: null }, k: { value: 80, level: "ปานกลาง" } });
});

// ---------- ฟอร์มผลแล็บ ----------

test("ปุ๋ย ฟอร์ม: ช่องว่างเป็น null จุลภาคใช้แทนจุดได้ ค่าติดลบ/ตัวหนังสือ/OM เกิน 100 บอกเหตุผล", () => {
  assertEqual(parseLabForm({ om: "", p: " ", k: "" }), { lab: { om: null, p: null, k: null }, error: null });
  assertEqual(parseLabForm({ om: "1,5", p: "12", k: "" }).lab, { om: 1.5, p: 12, k: null });
  assertTrue(parseLabForm({ om: "-1" }).error.startsWith("อินทรียวัตถุ"));
  assertTrue(parseLabForm({ p: "สิบ" }).error.startsWith("ฟอสฟอรัส"));
  assertTrue(parseLabForm({ om: "101" }).error !== null);
  assertEqual(parseLabForm({ k: "1,200" }).field, "k", "จุลภาคหลักพันต้องให้กรอกใหม่ ไม่อ่านเป็น 1.2");
  assertEqual(hasLabValue({ om: null, p: null, k: null }), false);
  assertEqual(hasLabValue({ om: null, p: 0, k: null }), true, "0 เป็นค่าที่กรอกจริง");
});

// ---------- เก็บผลแล็บในแปลง ----------

test("ปุ๋ย แปลงเก่าไม่มี lab เปิดได้ / บันทึกผลแล็บแล้วอ่านคืนได้ / ตรวจแปลงซ้ำ ผลแล็บเดิมยังหาเจอ", () => {
  assertEqual(latestLab(null), null);
  assertEqual(latestLab({ id: "p1", date: "2026-11-01T08:00:00Z", plot: {} }), null, "แปลงเก่าไม่มี lab และไม่มี earlier");
  withCleanPlots(() => {
    const id = saveRound(null, fakeRound("ไร่มัน", ["cassava"], "2026-11-01T08:00:00Z"));
    assertEqual(latestLab(findSavedPlot(id)), null);
    assertTrue(saveLabResult(id, { om: 0.8, p: 3, k: 25 }, new Date("2026-12-01T08:00:00Z")));
    assertEqual(latestLab(findSavedPlot(id)), { om: 0.8, p: 3, k: 25, savedAt: "2026-12-01T08:00:00.000Z" });
    saveRound(id, fakeRound("ไร่มัน", ["maize"], "2026-12-02T08:00:00Z"));
    assertEqual(findSavedPlot(id).lab, undefined, "รอบใหม่ยังไม่มีผลแล็บ");
    assertEqual(latestLab(findSavedPlot(id)).om, 0.8, "หาจากรอบก่อน");
    assertEqual(saveLabResult("no-such-id", { om: 1, p: 1, k: 1 }), false);
  });
});

test("ปุ๋ย เสียง: อ่าน 1,440 กรัมต่อต้นต่อปี และ 2.5 กก.ต่อไร่ ถูก ไม่เหลือตัวเลข / ไม่คำนวณไม่อ่านส่วนปุ๋ย", async () => {
  const longan = await fertilizerGuide("longan");
  const crop = cropById(await loadCrops(), "longan");
  const result = recommendFertilizer(longan, { om: 1.0, p: 50, k: 120 });
  const sentences = guideSpeechSentences(crop, null, guideStepGroups(longan.steps), result);
  assertTrue(sentences.includes("ไนโตรเจน ควรใส่ หนึ่งพันสี่ร้อยสี่สิบ กรัมต่อต้นต่อปี"), sentences.join(" | "));
  assertEqual(toSpokenThai(`ฟอสฟอรัส ควรใส่ ${formatAmount(2.5)} กก.ต่อไร่`), "ฟอสฟอรัส ควรใส่ สองจุดห้า กิโลกรัม ต่อไร่");
  assertTrue(sentences.every((sentence) => !/\d/.test(sentence)), "ยังมีตัวเลขเหลือ");
  const without = guideSpeechSentences(crop, null, guideStepGroups(longan.steps));
  assertTrue(!without.includes(toSpokenThai("ปุ๋ยตามผลตรวจดิน")));
});

test("ปุ๋ย: ไม่มีตัวเลขปุ๋ยจากตารางเขียนตายตัวในโค้ด (fertilizer-logic, speech-text)", async () => {
  const guides = await getGuides();
  const amounts = new Set();
  guides.filter((guide) => guide.soilTestFertilizer).forEach((guide) => ["om", "p", "k"].forEach((name) => guide.soilTestFertilizer[name].forEach((band) => {
    [band.n, band.p2o5, band.k2o].filter((value) => value !== undefined).forEach((value) => amounts.add(value));
  })));
  // เลขหลักเดียว (2 4 5 8) ปนอยู่ในโค้ดทั่วไปได้ จึงตรวจเฉพาะเลขตั้งแต่ 2 หลักขึ้นไปและทศนิยม
  // 100 (ฟอสฟอรัสของมะม่วง) ก็ตรวจแบบนี้ไม่ได้ เพราะโค้ดใช้เป็นเพดานเปอร์เซ็นต์และตัวปัดเศษ
  const distinctive = [...amounts].filter((value) => value !== 100 && (value >= 10 || !Number.isInteger(value)));
  assertTrue(distinctive.length >= 8, "ตัวเลขในตารางน้อยผิดปกติ");
  // speech-text.js ตรวจเฉพาะส่วนเสียงปุ๋ยของ task 25 (คอมเมนต์เดิมของ task 24 มีตัวอย่างสูตรปุ๋ย 15-15-15 ซึ่งไม่ใช่ตัวเลขจากตาราง)
  const speechSource = await fetchText("src/domain/speech-text.ts");
  const sources = {
    // 1200 ในข้อความ "เช่น 1200" เป็นตัวอย่างวิธีพิมพ์ ไม่ใช่อัตราปุ๋ย
    "fertilizer-logic.ts": (await fetchText("src/domain/fertilizer-logic.ts")).replace("เช่น 1200", ""),
    "speech-text.ts (เสียงปุ๋ย)": speechSource.slice(speechSource.indexOf("// ผลปุ๋ย (task 25)")),
  };
  for (const [file, source] of Object.entries(sources)) {
    assertTrue(source.length > 100, `${file} อ่านไม่ได้`);
    distinctive.forEach((value) => {
      const pattern = new RegExp(`(^|[^\\w.,])${String(value).replace(".", "\\.")}(?![\\d.,]*\\d)`);
      assertTrue(!pattern.test(source), `${file} มีเลข ${value}`);
    });
  }
});

test("ปุ๋ย ตัวตรวจข้อมูล: lateRainNFactor ต้องเป็นตัวเลขบวก splitRule ต้องชี้ข้อความที่มีจริง ไม่อย่างนั้นตัดตารางปุ๋ย", async () => {
  const good = await cleanBrokenGuide((g) => {
    g.soilTestFertilizer.lateRainNFactor = 1.5;
    g.soilTestFertilizer.notes = ["ก", "ข"];
    g.soilTestFertilizer.splitRule = { maxOnce: 8, nutrients: ["n", "k2o"], onceNote: 0, splitNote: 1 };
  });
  assertTrue(good.kept[0].soilTestFertilizer !== null, "ข้อมูลถูกต้องต้องผ่าน");
  const broken = [
    (g) => { g.soilTestFertilizer.lateRainNFactor = 0; },
    (g) => { g.soilTestFertilizer.lateRainNFactor = "1.5"; },
    (g) => { g.soilTestFertilizer.notes = ["ก"]; g.soilTestFertilizer.splitRule = { maxOnce: 8, nutrients: ["n"], onceNote: 0, splitNote: 1 }; },
    (g) => { g.soilTestFertilizer.notes = ["ก", "ข"]; g.soilTestFertilizer.splitRule = { maxOnce: 8, nutrients: ["om"], onceNote: 0, splitNote: 1 }; },
  ];
  for (const breakIt of broken) {
    const { kept, warnings } = await cleanBrokenGuide(breakIt);
    assertEqual(kept[0].soilTestFertilizer, null);
    assertTrue(warnings.length > 0, "ต้องมีคำเตือน");
  }
});

test("ปุ๋ยทุกพืชที่มีตาราง: ค่าที่ตรงขอบบนของช่วงอยู่ในช่วงนั้น ตามตารางต้นฉบับ (8–12 กับ >12)", async () => {
  const guides = await getGuides();
  const amounts = (id, lab) => {
    const { n, p2o5, k2o } = recommendFertilizer(guideByCropId(guides, id), lab, {});
    return [n, p2o5, k2o];
  };
  assertEqual(amounts("maize", { om: 2, p: 15, k: 100 }), [10, 5, 10]);
  assertEqual(amounts("maize", { om: 2.1, p: 15.1, k: 101 }), [5, 2.5, 5]);
  assertEqual(amounts("cassava", { om: 2, p: 30, k: 90 }), [8, 4, 8]);
  assertEqual(amounts("cassava", { om: 2.1, p: 30.1, k: 91 }), [4, 2, 4]);
  assertEqual(amounts("longan", { om: 2.5, p: 45, k: 100 }), [720, 400, 680]);
  assertEqual(amounts("longan", { om: 2.6, p: 46, k: 101 }), [360, 200, 360]);
  // ทุกตาราง: ถ้าขั้นถัดไปเขียนว่า ">" ค่าที่ตรงขอบต้องอยู่ในขั้นก่อนหน้า
  for (const { cropId, soilTestFertilizer: table } of guides) for (const lab of table ? ["om", "p", "k"] : []) {
    table[lab].slice(1).forEach((band, i) => {
      if (i > 0 && band.label.startsWith(">")) assertEqual(findBand(table[lab], band.min).label, table[lab][i].label, `${cropId} ${lab}`);
    });
  }
  assertEqual(amounts("peanut", { om: 0.9, p: 7.9, k: 39 }), [0, 9, 6]);
  assertEqual(amounts("peanut", { om: 1, p: 12, k: 40 }), [0, 6, 3]);
  assertEqual(amounts("peanut", { om: 2, p: 12.1, k: 41 }), [0, 3, 3]);
  assertEqual(amounts("mango", { om: 1.4, p: 14, k: 49 }), [1200, 400, 1000]);
  assertEqual(amounts("mango", { om: 2.5, p: 45, k: 100 }), [600, 200, 500]);
  assertEqual(amounts("mango", { om: 2.6, p: 46, k: 101 }), [300, 100, 250]);
});
