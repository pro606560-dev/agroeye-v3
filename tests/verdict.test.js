// คำตัดสิน พร้อมปลูก / รอเดือน / ต้องแก้ก่อน / ข้อมูลไม่พอ และการแสดงแหล่งข้อมูลที่ไม่ตรงกัน
import { expect, test } from "vitest";
import { climate, conflicts, cropById, crops, guideByCropId, guideOrEmpty, guides, scenarios, sources } from "../src/data/index.ts";
import { buildPlan, planSpeech } from "../src/domain/plan-logic.ts";
import { plotFromScenario, scoreCrop } from "../src/domain/scoring.ts";
import { groupCrops, judgeCrop } from "../src/domain/verdict.ts";

const good = { ph: 6, texture: "medium", drainage: "good", month: 5, light: "full-sun" };
const judge = (plot, id) => judgeCrop({ ...good, ...plot }, cropById(id), climate, conflicts);
const plan = (plot, id) => buildPlan({ ...good, ...plot }, cropById(id), guideByCropId(id), climate, conflicts);
const waterlogged = plotFromScenario(scenarios.find((item) => item.id === "ac"), 5);

test("แปลงน้ำขัง (ac): มันสำปะหลังและข้าวโพดต้องแก้ก่อน แม้คะแนนรวมจะ 86 และมีวิธีระบายน้ำ", () => {
  for (const id of ["cassava", "maize"]) {
    const result = buildPlan(waterlogged, cropById(id), guideByCropId(id), climate, conflicts);
    expect(result.verdict.result.score).toBe(86);
    expect(result.headline).toBe("ต้องแก้ก่อน");
    expect(result.verdict.blockers).toEqual(["drainage"]);
    expect(result.fixGroups[0].key).toBe("drainage");
    expect(result.fixGroups[0].fixes[0].text).toContain("ทำร่องระบายน้ำ");
  }
});

test("แปลงน้ำขัง (ac): อ้อยอยู่กลุ่มต้องแก้ก่อน และไม่มีพืชที่ไม่ชอบน้ำขังในกลุ่มพร้อมปลูก", () => {
  const groups = groupCrops(waterlogged, crops, climate, conflicts);
  const idsOf = (status) => groups.find((group) => group.status === status)?.items.map((item) => item.crop.id) ?? [];
  expect(idsOf("fix")).toContain("sugarcane");
  expect(idsOf("ready").map((id) => cropById(id).drainage.value)).not.toContain("good");
  expect(groups.flatMap((group) => group.items)).toHaveLength(crops.length);
});

test("ดิน น้ำ หรือแสงได้ 0 ต้องไม่ขึ้นว่าพร้อมปลูก ทุกพืช ทุกเดือน", () => {
  for (const crop of crops) for (const ph of [3, 6, 9.5]) for (const texture of ["heavy", "medium", "light"])
    for (const drainage of ["good", "poor"]) for (const light of ["full-sun", "shade"]) for (let month = 1; month <= 12; month++) {
      const verdict = judgeCrop({ ph, texture, drainage, light, month }, crop, climate, conflicts);
      const zero = verdict.result.factors.some((f) => f.factorScore === 0 && !(f.key === "plantingMonths" && verdict.disputedMonth));
      if (zero) expect(verdict.status, `${crop.id} pH ${ph} ${texture} ${drainage} ${light} ${month}`).not.toBe("ready");
    }
});

test("แปลงดีแต่ไม่ทราบเรื่องแสง = ยังพร้อมปลูก", () => {
  expect(plan({ light: null }, "maize").headline).toBe("พร้อมปลูก");
  expect(plan({}, "cassava").verdict.status).toBe("ready");
});

test("ผิดเดือน = รอถึงเดือนถัดไป และถ้าน้ำขังด้วย ต้องแก้ก่อนโดยยังบอกเดือน", () => {
  expect(plan({ month: 1 }, "maize").headline).toBe("รอถึงเดือนเมษายน");
  expect(plan({ month: 3 }, "maize").headline).toBe("รอถึงเดือนเมษายน"); // ติดกับช่วงปลูก สูตรให้ 0.5 แต่ยังไม่ใช่ช่วงปลูก
  const both = plan({ month: 1, drainage: "poor" }, "maize");
  expect(both.headline).toBe("ต้องแก้ก่อน");
  expect(both.detail).toContain("เม.ย.");
});

test("ไม่ทราบ pH = บอกว่าเท่าที่รู้ / ไม่ทราบน้ำขังหรือไม่ตอบเลย = ข้อมูลไม่พอ", () => {
  expect(plan({ ph: null }, "cassava").headline).toBe("เท่าที่รู้ ปลูกได้");
  expect(plan({ ph: null }, "cassava").detail).toContain("pH ของดิน");
  expect(judge({ drainage: null }, "cassava").status).toBe("incomplete");
  const empty = plan({ ph: null, texture: null, drainage: null, month: null, light: null }, "cassava");
  expect(empty.headline).toBe("ข้อมูลไม่พอ");
  expect(empty.verdict.unanswered).toEqual(["ph", "texture", "drainage", "plantingMonths", "light"]);
});

test("ฝนที่แม่ทะไม่พอสำหรับยางพารา = อากาศไม่เหมาะ ไม่ใช่ต้องแก้แปลง", () => {
  expect(judge({}, "rubber").status).toBe("unsuited");
});

test("มันสำปะหลัง มี.ค.–เม.ย.: บอกว่าแหล่งไม่ตรงกัน ไม่ตัดสินว่าผิดเดือน เดือนอื่นเป็นไปตามสูตร", () => {
  for (const month of [3, 4]) {
    const result = plan({ month }, "cassava");
    expect(result.headline).toBe("แปลงพร้อมแล้ว");
    expect(result.detail).toContain("ไม่ตรงกัน");
    expect(result.verdict.disputedMonth.positions).toHaveLength(2);
    expect(result.verdict.waitUntil).toBeNull();
    expect(result.rows.map((row) => row.key)).not.toContain("plantingMonths");
    expect(result.fixGroups.map((group) => group.key)).not.toContain("plantingMonths");
  }
  for (const month of [1, 5, 6, 8, 10]) expect(judge({ month }, "cassava").disputedMonth).toBeNull();
  expect(judge({ month: 8 }, "cassava").waitUntil).toBe(10);
  expect(judge({ month: 3 }, "maize").disputedMonth).toBeNull();
});

test("ถั่วลิสง เม.ย.: แหล่งไม่ตรงกัน จึงไม่ตัดสินว่าผิดเดือน ส่วน พ.ค.–ส.ค. พร้อมปลูก", () => {
  const april = plan({ month: 4 }, "peanut");
  expect(april.headline).toBe("แปลงพร้อมแล้ว");
  expect(april.verdict.disputedMonth.positions).toHaveLength(2);
  for (const month of [5, 6, 7, 8]) expect(plan({ month }, "peanut").headline).toBe("พร้อมปลูก");
  expect(judge({ month: 1 }, "peanut").waitUntil).toBe(5);
});

test("แตงโมปลูกข้ามปี: ต.ค. รอ พ.ย. และ ม.ค. พร้อมปลูก", () => {
  expect(judge({ month: 9 }, "watermelon").waitUntil).toBe(11);
  expect(judge({ month: 1 }, "watermelon").waitUntil).toBeNull();
});

test("เรื่องแหล่งไม่ตรงกัน ไม่เปลี่ยนคะแนน และข้อมูลตรงกับไฟล์ที่ใช้จริง", () => {
  const plot = { ...good, month: 3 };
  expect(judge({ month: 3 }, "cassava").result).toEqual(scoreCrop(plot, cropById("cassava"), climate));
  for (const conflict of conflicts) {
    const months = cropById(conflict.cropId).plantingMonths;
    expect(conflict.positions[0].months).toEqual(months.months);
    expect(conflict.positions[0].source).toBe(months.source);
    const guideText = guideByCropId(conflict.cropId).fixes.find((fix) => fix.factor === conflict.factor);
    expect(guideText.text).toContain(conflict.positions[1].text);
    expect(guideText.source).toBe(conflict.positions[1].source);
    conflict.positions.forEach((position) => expect(sources.has(position.source)).toBe(true));
  }
});

test("คู่มือทุกพืชสร้างแผนได้ทุกเดือน และข้อความไม่มี undefined หรือ null", () => {
  for (const guide of guides) for (const month of [null, 1, 3, 5, 9, 12]) for (const drainage of [null, "good", "poor"]) {
    const result = plan({ month, drainage }, guide.cropId);
    expect(result.headline + result.detail).not.toMatch(/undefined|null|NaN/);
    expect(result.detail.trim()).not.toBe("");
  }
});

test("พร้อมปลูกแต่ยังมีเรื่องที่แอปไม่รู้: บอกใน gaps และเสียงอ่าน โดยไม่เปลี่ยนคำตัดสิน", () => {
  const monthGap = "แอปยังไม่มีข้อมูลเดือนปลูกของมะขาม ถามเกษตรอำเภอแม่ทะก่อน";
  const lightGap = "ยังไม่รู้เรื่องแดดของแปลงนี้";
  const planOf = (plot, id) => buildPlan({ ...good, ...plot }, cropById(id), guideOrEmpty(id), climate, conflicts);
  const texts = (plot, id) => planOf(plot, id).gaps.map((gap) => gap.text);
  const tamarind = planOf({ light: null }, "tamarind");
  expect(tamarind.headline).toBe("พร้อมปลูก");
  expect(tamarind.gaps.map((gap) => gap.text)).toEqual([monthGap, lightGap]);
  const spoken = planSpeech(tamarind, cropById("tamarind"), "");
  expect(spoken.slice(3, 5)).toEqual([monthGap, lightGap]);
  expect(texts({}, "tamarind")).toEqual([monthGap]);
  expect(texts({ light: null }, "maize")).toEqual([lightGap]);
  expect(texts({}, "maize")).toEqual([]);
  // detail พูดเรื่องแดดแล้วเมื่อยังไม่รู้ข้อหลัก ไม่ต้องพูดซ้ำ
  expect(texts({ light: null, ph: null }, "maize")).toEqual([]);
  // ต้องแก้ก่อน: เสียงอ่านวิธีแก้ก่อนเรื่องเดือน ลำดับเดียวกับบนจอ
  const wet = planSpeech(planOf({ drainage: "poor", month: 4 }, "cassava"), cropById("cassava"), "");
  expect(wet.findIndex((text) => text.includes("ร่องระบายน้ำ"))).toBeLessThan(wet.findIndex((text) => text.startsWith("แหล่งที่")));
  // สถานะอื่นไม่แสดง
  expect(planOf({ light: null, drainage: "poor" }, "tamarind").verdict.status).toBe("fix");
  expect(texts({ light: null, drainage: "poor" }, "tamarind")).toEqual([]);
  expect(texts({ light: null, month: 1 }, "maize")).toEqual([]);
});
