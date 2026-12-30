// ชุดทดสอบคู่มือปลูกพืช (task 21): guide-validate.ts
import { test } from "vitest";
import { splitSourceCodes } from "../src/domain/util.ts";
import { CROP_GUIDES_URL, GUIDE_TEST_CODES, GUIDE_TEST_CROPS, assertEqual, assertTrue, captureWarnings, cleanBrokenGuide, fetchJson, guideByCropId, loadCropGuides, loadCrops, loadSourceCodes, loadSourceNames, makeGoodGuide } from "./helpers.js";
import { GUIDE_FIX_WHEN, GUIDE_PROBLEM_TYPES, GUIDE_STAGES, keepValidGuides } from "./validators/guide-validate.js";
import { fieldsWithSource } from "./validators/validate.js";

// นับจำนวนรายการทั้งหมดในคู่มือ ใช้เช็กว่าไม่มีอะไรถูกตัดทิ้ง
function countGuideItems(guide) {
  const lists = ["fixes", "steps", "quality", "problems"];
  return lists.reduce((sum, key) => sum + guide[key].length, 0);
}

// ---------- ไฟล์จริง ----------

test("คู่มือ ไฟล์จริง: โหลดได้ครบ 6 คู่มือ และไม่มีข้าว", async () => {
  const guides = await loadCropGuides();
  assertEqual(guides.map((g) => g.cropId).sort(), ["cassava", "longan", "maize", "mango", "peanut", "watermelon"]);
  assertEqual(guideByCropId(guides, "rice-rd6"), null, "ผู้ใช้ตัดข้าวออกจากคู่มือ 1 ธ.ค. 2569");
});

test("คู่มือ ไฟล์จริง: ไม่มีรายการไหนถูกตัดทิ้ง และไม่มีคำเตือน", async () => {
  const raw = (await fetchJson(CROP_GUIDES_URL)).guides;
  // แตงโมยังไม่มีตารางปุ๋ยตามค่าวิเคราะห์ดินจากกรมวิชาการเกษตร จึงเป็น null ได้พืชเดียว
  assertEqual(raw.filter((g) => g.soilTestFertilizer === null).map((g) => g.cropId), ["watermelon"]);
  let guides;
  const warnings = await captureWarnings(async () => { guides = await loadCropGuides(); });
  assertEqual(warnings, []);
  for (const guide of guides) {
    const original = raw.find((g) => g.cropId === guide.cropId);
    assertEqual(countGuideItems(guide), countGuideItems(original), `คู่มือ ${guide.cropId}`);
    assertTrue(guide.summary !== null, `คู่มือ ${guide.cropId} ไม่มี summary`);
    assertEqual(guide.soilTestFertilizer === null, original.soilTestFertilizer === null, `คู่มือ ${guide.cropId} ตารางปุ๋ยถูกตัด`);
  }
});

test("คู่มือ ไฟล์จริง: SOURCES.md อ่านรหัส DOA-FIELD-2564 และ DOA-FRUIT-2566 ได้", async () => {
  const codes = await loadSourceCodes();
  const names = await loadSourceNames();
  for (const code of ["DOA-FIELD-2564", "DOA-FRUIT-2566"]) {
    assertTrue(codes.has(code), `ไม่พบรหัส ${code}`);
    assertTrue(names.get(code).url.startsWith("https://"), `${code} ไม่มีลิงก์`);
  }
});

test("คู่มือ ไฟล์จริง: แหล่งเดิมของพืชทุกชนิดยังอ่านชื่อได้ (หน้ารายละเอียดพืชไม่เปลี่ยน)", async () => {
  const crops = await loadCrops();
  const names = await loadSourceNames();
  const codes = crops.flatMap((crop) => fieldsWithSource(crop))
    .filter(([, field]) => field.source)
    .flatMap(([, field]) => splitSourceCodes(field.source));
  const noName = [...new Set(codes)].filter((code) => !names.get(code)?.title);
  assertEqual(noName, []);
});

test("คู่มือ ไฟล์จริง: ค่าที่ตัวตรวจยอมรับ ตรงกับที่เขียนไว้ใน _schema", async () => {
  const schema = (await fetchJson(CROP_GUIDES_URL))._schema;
  const words = (text) => new Set(text.match(/[a-z]+(?= =)/g));
  const whenText = schema.fixes.split("when:")[1];
  const missing = GUIDE_FIX_WHEN.filter((w) => !new RegExp(`\\b${w}\\b`).test(whenText));
  assertEqual(missing, [], "ค่า when ที่ไม่มีใน _schema");
  assertEqual([...words(schema.steps)], GUIDE_STAGES);
  assertEqual([...words(schema.problems)], GUIDE_PROBLEM_TYPES);
});

// ---------- cropId ----------

test("คู่มือ: cropId ที่ไม่มีใน crops.json ถูกตัดทั้งคู่มือ คู่มืออื่นยังอยู่", async () => {
  let kept;
  const warnings = await captureWarnings(() => {
    kept = keepValidGuides([makeGoodGuide("no-such-crop"), makeGoodGuide("fake")], GUIDE_TEST_CROPS, GUIDE_TEST_CODES);
  });
  assertEqual(kept.map((g) => g.cropId), ["fake"]);
  assertTrue(warnings.join(" ").includes("no-such-crop"), "ไม่ได้เตือนใน console");
});

test("คู่มือ: คู่มือของพืชเดียวกันซ้ำ เก็บไว้แค่เล่มแรก", async () => {
  let kept;
  await captureWarnings(() => {
    kept = keepValidGuides([makeGoodGuide(), makeGoodGuide(), "ไม่ใช่คู่มือ"], GUIDE_TEST_CROPS, GUIDE_TEST_CODES);
  });
  assertEqual(kept.length, 1);
});

test("คู่มือ: คู่มือที่ถูกต้องผ่านครบทุกรายการ ไม่มีคำเตือน", async () => {
  const { kept, warnings } = await cleanBrokenGuide(() => {});
  assertEqual(warnings, []);
  assertEqual(kept[0], makeGoodGuide());
});

// ---------- ตัดเฉพาะรายการที่ผิด ----------

test("คู่มือ: fix ที่ factor ผิด ถูกตัดเฉพาะรายการนั้น", async () => {
  const { kept, warnings } = await cleanBrokenGuide((g) => { g.fixes[0].factor = "soilColor"; });
  assertEqual(kept[0].fixes.map((f) => f.factor), ["drainage"]);
  assertEqual(kept[0].steps.length, 1, "รายการอื่นต้องไม่ถูกตัด");
  assertTrue(warnings.join(" ").includes("soilColor"));
});

test("คู่มือ: fix ที่ไม่มี source หรืออ้างรหัสที่ไม่มี ถูกตัดเฉพาะรายการนั้น", async () => {
  let result = await cleanBrokenGuide((g) => { delete g.fixes[0].source; });
  assertEqual(result.kept[0].fixes.length, 1);
  result = await cleanBrokenGuide((g) => { g.fixes[1].source = "ZZZ"; });
  assertEqual(result.kept[0].fixes.map((f) => f.factor), ["ph"]);
  assertTrue(result.warnings.join(" ").includes("ZZZ"));
});

test("คู่มือ: fix ที่ when ผิด / ขั้นตอนที่ stage ผิด / ปัญหาที่ type ผิด ถูกตัด", async () => {
  const { kept } = await cleanBrokenGuide((g) => {
    g.fixes[0].when = "sometimes";
    g.steps[0].stage = "sell";
    g.problems[0].type = "price";
  });
  assertEqual(kept[0].fixes.length, 1);
  assertEqual(kept[0].steps, []);
  assertEqual(kept[0].problems, []);
});

test("คู่มือ: รายการที่ไม่มีข้อความ หรือ summary เสีย ถูกตัด", async () => {
  const { kept } = await cleanBrokenGuide((g) => {
    g.quality[0].text = "  ";
    g.problems[0].sign = null;
    g.summary = { text: "พืชสมมติ" };
  });
  assertEqual(kept[0].quality, []);
  assertEqual(kept[0].problems, []);
  assertEqual(kept[0].summary, null);
});

test("คู่มือ: ช่องที่ไม่ใช่รายการ กลายเป็นรายการว่าง ไม่พัง", async () => {
  const { kept } = await cleanBrokenGuide((g) => { g.fixes = "ใส่ปูน"; delete g.steps; });
  assertEqual(kept[0].fixes, []);
  assertEqual(kept[0].steps, []);
});

test("คู่มือ: อ่าน SOURCES.md ไม่ได้ ข้ามการตรวจรหัส แต่ยังต้องมี source", async () => {
  const { kept } = await cleanBrokenGuide((g) => {
    g.fixes[0].source = "ZZZ";
    g.fixes[1].source = "";
  }, null);
  assertEqual(kept[0].fixes.map((f) => f.source), ["ZZZ"]);
});

// ---------- ตารางปุ๋ย ----------

test("คู่มือ ตารางปุ๋ย: ขั้นมีช่องว่าง (max 1 แต่ขั้นถัดไป min 1.5) ถูกตัดทั้งตาราง", async () => {
  const { kept, warnings } = await cleanBrokenGuide((g) => { g.soilTestFertilizer.om[1].min = 1.5; });
  assertEqual(kept[0].soilTestFertilizer, null);
  assertEqual(kept[0].fixes.length, 2, "ส่วนอื่นของคู่มือต้องยังอยู่");
  assertTrue(warnings.join(" ").includes("ช่องว่างหรือทับกัน"));
});

test("คู่มือ ตารางปุ๋ย: ขั้นทับกัน (max 12 แต่ขั้นถัดไป min 10) ถูกตัด", async () => {
  const { kept } = await cleanBrokenGuide((g) => { g.soilTestFertilizer.p[0].max = 12; });
  assertEqual(kept[0].soilTestFertilizer, null);
});

test("คู่มือ ตารางปุ๋ย: ขั้นแรก min ไม่เป็น null / ขั้นสุดท้าย max ไม่เป็น null ถูกตัด", async () => {
  let result = await cleanBrokenGuide((g) => { g.soilTestFertilizer.k[0].min = 0; });
  assertEqual(result.kept[0].soilTestFertilizer, null);
  result = await cleanBrokenGuide((g) => { g.soilTestFertilizer.k[1].max = 200; });
  assertEqual(result.kept[0].soilTestFertilizer, null);
});

test("คู่มือ ตารางปุ๋ย: ไม่มีตัวเลขปุ๋ย / ขาดตาราง k / ไม่มี source ถูกตัด", async () => {
  for (const breakIt of [
    (g) => { delete g.soilTestFertilizer.om[0].n; },
    (g) => { delete g.soilTestFertilizer.k; },
    (g) => { delete g.soilTestFertilizer.source; },
  ]) {
    const { kept } = await cleanBrokenGuide(breakIt);
    assertEqual(kept[0].soilTestFertilizer, null);
  }
});

test("คู่มือ ตารางปุ๋ย: เป็น null ได้ (ยังไม่มีข้อมูล) ไม่เตือน", async () => {
  const { kept, warnings } = await cleanBrokenGuide((g) => { g.soilTestFertilizer = null; });
  assertEqual(kept[0].soilTestFertilizer, null);
  assertEqual(warnings, []);
});

// ---------- ไฟล์เสีย / หาย ----------

test("คู่มือ: ไฟล์ JSON เสีย หรือไฟล์หาย ได้ [] และไม่ throw", async () => {
  let broken;
  let missing;
  await captureWarnings(async () => {
    broken = await loadCropGuides("tests/fixtures/broken.json", GUIDE_TEST_CROPS);
    missing = await loadCropGuides("tests/fixtures/no-such-guides.json", GUIDE_TEST_CROPS);
  });
  assertEqual(broken, []);
  assertEqual(missing, []);
});

