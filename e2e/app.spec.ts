import { readFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";

const OLD_PLOTS = readFileSync("tests/fixtures/plots-v1.json", "utf8");
const seedOld = (page: Page) => page.addInitScript((text) => { if (!localStorage.getItem("agroeye.plots")) localStorage.setItem("agroeye.plots", text); }, OLD_PLOTS);

/** กติกาหน้าจอ: ไม่ล้นจอ ปุ่ม ≥ 56px ตัวอักษร ≥ 18px */
async function checkLayout(page: Page) {
  await expect(page.locator("h1")).toBeVisible();
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push(`ล้นจอ ${document.documentElement.scrollWidth}`);
    for (const el of document.querySelectorAll("#root *")) {
      const box = el.getBoundingClientRect();
      if (!box.width) continue;
      const name = `${el.tagName} ${el.textContent?.trim().slice(0, 25)}`;
      if (el.matches("a, button, select, summary, input:not([type=radio])") && box.height < 55.5) out.push(`เตี้ย ${box.height} ${name}`);
      const hasText = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim());
      if (hasText && parseFloat(getComputedStyle(el).fontSize) < 18) out.push(`ตัวเล็ก ${name}`);
    }
    return out;
  });
  expect(bad, page.url()).toEqual([]);
}

async function answer(page: Page, soil: string, ph: string, water: string, month: RegExp) {
  await page.getByLabel(soil).check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel(/ค่า pH จาก/).fill(ph);
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel(water).check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("radio", { name: month }).check({ force: true });
}

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => { throw error; });
  await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {
    current: { temperature_2m: 24.2, time: "2026-12-29T09:15" },
    daily: { precipitation_probability_max: [10], temperature_2m_min: [15.4], temperature_2m_max: [29.8] } } }));
});

test("น้ำขังทำให้มันสำปะหลังต้องแก้ก่อน", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText("15–30 องศา โอกาสฝน 10%")).toBeVisible();
  await checkLayout(page);
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await answer(page, "ดินร่วน", "5.75", "น้ำขังนาน", /^พ.ค./);
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByRole("heading", { name: /ต้องแก้ก่อน/ })).toBeVisible();
  await checkLayout(page);
});

test("ยังไม่รู้จะปลูกอะไร: กลุ่มพร้อมปลูกอยู่ก่อน และกลับจากแผนมาหน้าเดิม", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "ยังไม่รู้จะปลูกอะไร" }).click();
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./);
  await page.getByRole("button", { name: "ดูพืชที่เหมาะ" }).click();
  await expect(page.locator("h1")).toHaveText("พืชที่เหมาะกับแปลง");
  await expect(page.locator("h2").first()).toHaveText("พร้อมปลูก");
  await checkLayout(page);
  await page.getByRole("link", { name: /^มะม่วง/ }).click();
  await expect(page.getByText("พืชนี้ยังไม่มีคู่มือเต็ม")).toBeVisible();
  await checkLayout(page);
  for (const tab of ["ปุ๋ย", "ขั้นตอน", "ปัญหา"]) { await page.getByRole("tab", { name: tab }).click(); await checkLayout(page); }
  await page.getByRole("link", { name: /กลับ/ }).click();
  await expect(page.locator("h1")).toHaveText("พืชที่เหมาะกับแปลง");
});

test("นำเข้าแปลงเดิม แก้ชื่อ จดรอบปลูก และลบ โดยข้อมูลแอปเดิมไม่เปลี่ยน", async ({ page }) => {
  await seedOld(page);
  await page.goto("./#/plots");
  await checkLayout(page);
  await page.getByRole("button", { name: /นำเข้า/ }).click();
  await expect(page.getByText(/นำเข้าแล้ว/)).toBeVisible();
  await page.getByRole("link", { name: /นาบนหลังบ้าน/ }).click();
  await checkLayout(page);
  await page.getByRole("link", { name: "แก้ชื่อแปลง" }).click();
  await page.getByLabel(/ชื่อแปลง/).fill("นาล่าง");
  await page.getByRole("button", { name: "บันทึกคำตอบ" }).click();
  await expect(page.locator("h1")).toHaveText("นาล่าง");
  await page.getByRole("button", { name: "จดรอบปลูก" }).click();
  await page.getByRole("button", { name: "บันทึกรอบปลูก" }).click();
  await expect(page.getByText("เลือกพืชที่ปลูกก่อน")).toBeVisible();
  await page.getByLabel("พืชที่ปลูก").selectOption({ label: "มันสำปะหลัง" });
  await page.getByLabel(/วันที่ปลูก/).fill("2026-06-15");
  await checkLayout(page);
  await page.getByRole("button", { name: "บันทึกรอบปลูก" }).click();
  await expect(page.getByText("ปลูก 15 มิ.ย. 2569")).toBeVisible();
  await page.reload();
  await expect(page.getByText("ปลูก 15 มิ.ย. 2569")).toBeVisible();
  await page.getByRole("button", { name: "ลบแปลงนี้" }).click();
  await expect(page.getByRole("button", { name: "ไม่ลบ เก็บไว้" })).toBeFocused();
  await checkLayout(page);
  await page.getByRole("button", { name: "ลบแปลงนี้" }).click();
  await expect(page.locator("h1")).toHaveText("แปลงของฉัน");
  await expect(page.getByRole("link", { name: /นาล่าง/ })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("agroeye.plots"))).toBe(OLD_PLOTS);
});

test("ตัวอักษรใหญ่มากใช้ได้ทุกหน้า และยังจำค่าหลังเปิดใหม่", async ({ page }) => {
  await seedOld(page);
  await page.goto("./#/settings");
  await checkLayout(page);
  await page.getByRole("button", { name: /นำเข้า/ }).click();
  await page.getByLabel("ใหญ่มาก").check();
  await page.reload();
  await expect(page.locator("html")).toHaveClass("text-xlarge");
  await page.getByText(/แหล่งข้อมูลทั้งหมด/).click();
  for (const path of ["settings", "", "recommend", "plots", "calendar", "plan/cassava", "plan/rubber", "plot/new?step=soil"]) {
    await page.goto(`./#/${path}`);
    await page.reload(); // เปลี่ยนแค่ # ไม่โหลดใหม่ ต้องรอหน้าใหม่จริงก่อนวัด
    await checkLayout(page);
  }
});

test("ปฏิทินเริ่มที่เดือนนี้ และบอกว่าแหล่งข้อมูลมันสำปะหลังไม่ตรงกัน", async ({ page }) => {
  await page.goto("./#/calendar");
  await expect(page.locator("ol > li").first()).toContainText("เดือนนี้");
  await expect(page.locator("ol > li", { hasText: "เมษายน" })).toContainText("แหล่งข้อมูลแนะนำไม่ตรงกัน");
  await expect(page.locator("ol > li", { hasText: "พฤษภาคม" })).not.toContainText("ไม่ตรงกัน");
  await checkLayout(page);
});

test("ปิดเน็ตแล้วเปิดใหม่ ใช้ได้ครบ และแคชไม่ใช้ชื่อของแอปเดิม", async ({ page, context }) => {
  await seedOld(page);
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.unroute("https://api.open-meteo.com/**");
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: /นำเข้า/ }).click();
  await page.goto("./#/plan/cassava");
  await expect(page.locator("h1")).toHaveText("แผนปลูกมันสำปะหลัง");
  await page.goto("./#/plot/new?step=soil");
  const picture = page.locator("form img").first();
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check("18px Sarabun")))).toBe(true);
  const caches = await page.evaluate(() => window.caches.keys());
  expect(caches.length).toBeGreaterThan(0);
  expect(caches.filter((name) => !name.startsWith("ae3-"))).toEqual([]);
});
