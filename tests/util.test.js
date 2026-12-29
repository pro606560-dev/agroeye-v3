// เทสต์ตัวช่วยกลาง
import { test } from "vitest";
import { parseDecimal } from "../src/domain/util.ts";
import { assertEqual } from "./helpers.js";

test("แปลงตัวเลขได้ทั้งจุดและจุลภาค ค่าที่ไม่ใช่ตัวเลขได้ null", () => {
  assertEqual(parseDecimal("5.6"), 5.6);
  assertEqual(parseDecimal(" 5,6 "), 5.6);
  assertEqual(parseDecimal("7"), 7);
  ["", "  ", "abc", "5.6.1", "-1", "1e3", null].forEach((text) => assertEqual(parseDecimal(text), null));
});
