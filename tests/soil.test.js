import { test } from "vitest";
import { agreedTexture, ballTexture, bottleError, bottleTexture, feelTexture, textureConfidence } from "../src/domain/soil-test.ts";
import { assertEqual } from "./helpers.js";

test("ปั้นเส้น: แปลงคำตอบเป็นเนื้อดิน", () => {
  assertEqual(ballTexture("crumble"), "light");
  assertEqual(ballTexture("long"), "heavy");
  assertEqual(ballTexture("short-gritty"), "light");
  assertEqual(ballTexture("middle"), "medium");
  assertEqual(ballTexture(null), null);
});

test("ขวดน้ำ: ทราย 2/3 ขึ้นไป = ทราย, ไม่เกิน 1/3 และน้ำขุ่น = เหนียว, นอกนั้น = ร่วน", () => {
  assertEqual(bottleTexture("6", "9", "no"), "light");
  assertEqual(bottleTexture("3", "9", "yes"), "heavy");
  assertEqual(bottleTexture("3", "9", "no"), "medium", "น้ำใสแล้วไม่นับเป็นเหนียว");
  assertEqual(bottleTexture("4", "9", "yes"), "medium");
  assertEqual(bottleTexture("", "9", "yes"), null);
  assertEqual(bottleTexture("10", "9", "yes"), null, "ทรายสูงกว่าทั้งหมดไม่ได้");
});

test("รวมผล: ตรงกัน 2 ใน 3 วิธีใช้ผลนั้น ตรงกันวิธีเดียวหรือไม่ตรงกันได้ null", () => {
  assertEqual(agreedTexture(["heavy", null, "heavy"]), "heavy");
  assertEqual(agreedTexture(["light", "light", "heavy"]), "light");
  assertEqual(agreedTexture(["heavy", "medium", "light"]), null);
  assertEqual(agreedTexture(["heavy", null, null]), null);
});

// คำตอบทดสอบดินที่ยังว่างทุกข้อ ส่งค่าที่อยากเปลี่ยนมาทาง changes
function soilDraft(changes = {}) {
  return {
    ballAnswer: null, bottleSandText: "", bottleTotalText: "", bottleCloudy: null,
    feelSticky: null, feelCracks: null, feelPonding: null, feelSandy: null,
    texture: null, prefilled: [], ...changes,
  };
}

test("ขวดน้ำ: กรอกช่องเดียว หรือค่าเป็นไปไม่ได้ ต้องเตือน ว่างทั้งคู่ผ่าน", () => {
  assertEqual(bottleError(soilDraft()), null);
  assertEqual(bottleError(soilDraft({ bottleSandText: "3", bottleTotalText: "9" })), null);
  assertEqual(typeof bottleError(soilDraft({ bottleSandText: "3" })), "string");
  assertEqual(typeof bottleError(soilDraft({ bottleSandText: "10", bottleTotalText: "9" })), "string");
});

test("คำถามประสบการณ์: ใช่ 2 ข้อของดินเหนียว = เหนียว, แห้งเร็ว = ทราย, นอกนั้น = ร่วน", () => {
  assertEqual(feelTexture(soilDraft()), null);
  assertEqual(feelTexture(soilDraft({ feelSticky: "yes", feelCracks: "yes", feelSandy: "yes" })), "heavy");
  assertEqual(feelTexture(soilDraft({ feelSticky: "yes", feelSandy: "yes" })), "light");
  assertEqual(feelTexture(soilDraft({ feelSticky: "yes" })), "medium");
});

test("ความมั่นใจเรื่องดิน: เลือกตรงผลที่ตรงกัน = ค่อนข้างมั่นใจ, นอกนั้น = ไม่แน่ใจ, จุดสำรวจ = วัดจริง", () => {
  const clay = { ballAnswer: "long", feelSticky: "yes", feelCracks: "yes" };
  assertEqual(textureConfidence(soilDraft({ ...clay, texture: "heavy" })), "fairly-sure");
  assertEqual(textureConfidence(soilDraft({ ...clay, texture: "light" })), "unsure");
  assertEqual(textureConfidence(soilDraft({ texture: "heavy" })), "unsure");
  assertEqual(textureConfidence(soilDraft({ texture: "heavy", prefilled: ["texture"] })), "survey");
});
