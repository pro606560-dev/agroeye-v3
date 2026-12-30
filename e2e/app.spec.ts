import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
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

async function answer(page: Page, soil: string, ph: string, water: string, month: RegExp, light = "แดดจัด") {
  await page.getByLabel(soil).check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel(/ค่า pH จาก/).fill(ph);
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel(water).check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("radio", { name: month }).check({ force: true });
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel(light).check();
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
  await page.getByRole("link", { name: /^อ้อย/ }).click();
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

// ---------- ปัญหาที่เกษตรกรจำลองเจอ ----------

const home = (page: Page) => expect(page.locator("h1")).toHaveText("อยากปลูกอะไร");
const hasController = (page: Page) => page.evaluate(() => navigator.serviceWorker.controller !== null);
/** ตัวแปรในหน้า ถ้าหน้าถูกโหลดใหม่ ค่านี้จะหาย */
const mark = (page: Page) => page.evaluate(() => { (window as { marked?: boolean }).marked = true; });
const isMarked = (page: Page) => page.evaluate(() => (window as { marked?: boolean }).marked === true);

test("เปิดครั้งแรกแล้วเน็ตหลุด: รูปตัวเลือกยังขึ้น หน้าไม่โหลดใหม่ และคำตอบไม่หาย", async ({ page, context }) => {
  await page.goto("./");
  await mark(page);
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await page.getByLabel("ดินร่วน").check();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.configure({ soft: true }).poll(() => hasController(page)).toBe(true);
  await context.setOffline(true);
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel(/ค่า pH จาก/).fill("6");
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await expect(page.locator("form img")).toHaveCount(3);
  await expect.poll(() => page.locator("form img").evaluateAll((all) => all.every((img) => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
  expect(await isMarked(page)).toBe(true);
  await page.goBack();
  await page.goBack();
  await expect(page.getByLabel("ดินร่วน")).toBeChecked();
});

for (const firstVisit of [false, true]) for (const twoTabs of [false, true]) test(`มีรุ่นใหม่: รอผู้ใช้กดแถบก่อน ไม่โหลดใหม่เอง${firstVisit ? " (เปิดครั้งแรกสุด)" : ""}${twoTabs ? " (สองแท็บ)" : ""}`, async ({ page }) => {
  const types: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", webmanifest: "application/manifest+json" };
  let release = 1;
  const server = createServer((request, response) => {
    const path = new URL(request.url!, "http://localhost").pathname.replace("/agroeye-v3/", "") || "index.html";
    try {
      const body = readFileSync(`dist/${path}`);
      response.writeHead(200, { "content-type": types[path.split(".").pop()!] ?? "application/octet-stream", "cache-control": "no-store" });
      response.end(path === "sw.js" ? `${body}\n// รุ่น ${release}` : body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise<void>((done) => server.listen(0, "localhost", done));
  try {
    await page.goto(`http://localhost:${(server.address() as AddressInfo).port}/agroeye-v3/`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    if (!firstVisit) await page.reload();
    await expect.poll(() => hasController(page)).toBe(true);
    await mark(page);
    release = 2;
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
    const bar = page.getByRole("button", { name: /มีรุ่นใหม่/ });
    await expect(bar).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).waiting !== null)).toBe(true);
    expect(await isMarked(page)).toBe(true);
    if (twoTabs) {
      const other = await page.context().newPage(); // อีกแท็บอัปเดตไปก่อน แถบในแท็บนี้ต้องยังกดได้
      await other.goto(page.url());
      await other.getByRole("button", { name: /มีรุ่นใหม่/ }).click();
      await expect(other.getByRole("button", { name: /มีรุ่นใหม่/ })).toHaveCount(0);
    }
    if (!twoTabs || await bar.count()) await bar.click();
    await expect.poll(() => isMarked(page).catch(() => true)).toBe(false);
    await expect(bar).toHaveCount(0);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("ย้อนกลับจากแผน: ระหว่างกรอกถอยทีละข้อ บันทึกแล้วกดครั้งเดียวถึงหน้าแรก", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./);
  for (const title of ["จะปลูกเดือนไหน", "ฝนตกหนักแล้ว น้ำขังนานไหม", "ดินเปรี้ยวแค่ไหน", "ดินในแปลงเป็นแบบไหน"]) {
    await page.goBack();
    await expect(page.locator("h1")).toHaveText(title);
  }
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./);
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.locator("h1")).toHaveText("แผนปลูกมันสำปะหลัง");
  await page.goBack();
  await home(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ae3.plots")!).length)).toBe(1);
});

test("ย้อนกลับจากหน้าแนะนำพืช: ผ่านหน้าช่วยดูดิน ปุ่มกลับบนจอ และโหลดใหม่กลางฟอร์ม", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "ยังไม่รู้จะปลูกอะไร" }).click();
  await page.getByRole("button", { name: /ไม่แน่ใจ/ }).click();
  await page.locator("label", { hasText: "แบบอื่น" }).click();
  await page.getByRole("button", { name: "ดูว่าเป็นดินอะไร" }).click();
  await page.getByLabel("ดินร่วน").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("link", { name: /กลับ/ }).click();
  await expect(page.locator("h1")).toHaveText("ดินในแปลงเป็นแบบไหน");
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await expect(page.locator("h1")).toHaveText("ดินเปรี้ยวแค่ไหน");
  await page.reload();
  await page.getByLabel(/ค่า pH จาก/).fill("6");
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("น้ำไม่ขัง").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("radio", { name: /^พ.ค./ }).check({ force: true });
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("แดดจัด").check();
  await page.getByRole("button", { name: "ดูพืชที่เหมาะ" }).click();
  await expect(page.locator("h1")).toHaveText("พืชที่เหมาะกับแปลง");
  await page.goBack();
  await home(page);
});

test("ย้อนกลับเมื่อเครื่องเก็บข้อมูลไม่ได้: แผนยังมีข้อมูลแปลง และกดครั้งเดียวถึงหน้าแรก", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("เต็ม"); }; });
  await page.goto("./");
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await answer(page, "ดินร่วน", "6.2", "น้ำไม่ขัง", /^พ.ค./);
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByText("ยังไม่ได้บันทึกแปลงนี้")).toBeVisible();
  await expect(page.getByRole("link", { name: /^pH 6.2/ })).toBeVisible();
  await page.goBack();
  await home(page);
});

test("เปิดลิงก์ฟอร์มตรง ๆ: บันทึกแล้วได้แผน และย้อนกลับยังอยู่ในแอป", async ({ page }) => {
  await page.goto("./#/plot/new?crop=cassava&step=soil");
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./);
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.locator("h1")).toHaveText("แผนปลูกมันสำปะหลัง");
  await page.goBack();
  await home(page);
});

test("มะขามพร้อมปลูก: แถบบอกว่ายังไม่มีข้อมูลเดือนปลูก และยังไม่รู้เรื่องแดด", async ({ page }) => {
  const monthGap = "แอปยังไม่มีข้อมูลเดือนปลูกของมะขาม ถามเกษตรอำเภอแม่ทะก่อน";
  await page.goto("./#/plot/new?step=soil");
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./, "ไม่ทราบ");
  await page.getByRole("button", { name: "ดูพืชที่เหมาะ" }).click();
  const tamarind = page.getByRole("link", { name: /^มะขาม/ });
  await expect(tamarind).toContainText(monthGap);
  await expect(page.getByText("ยังไม่รู้เรื่องแดด")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^ข้าวโพด/ })).not.toContainText("เดือนปลูกของ");
  await checkLayout(page);
  await tamarind.click();
  const bar = page.locator("section", { has: page.getByRole("heading", { name: "พร้อมปลูก", exact: true }) });
  await expect(bar).toContainText(monthGap);
  await expect(bar).toContainText("ยังไม่รู้เรื่องแดด");
  await checkLayout(page);
});

test("คู่มือใหม่ 3 พืช: เปิดได้ครบทุกแท็บทั้งตัวอักษรปกติและใหญ่มาก และแตงโมบอกว่ายังไม่มีตารางปุ๋ย", async ({ page }) => {
  for (const name of ["ถั่วลิสง", "มะม่วง", "แตงโม"]) {
    await page.goto("./#/plot/new?step=soil");
    await answer(page, "ดินเหนียว", "4.8", "น้ำขังนาน", /^ต.ค./, "ไม่ทราบ");
    await page.getByRole("button", { name: "ดูพืชที่เหมาะ" }).click();
    await page.getByRole("link", { name: new RegExp(`^${name}`) }).click();
    await expect(page.locator("h1")).toHaveText(`แผนปลูก${name}`);
    await expect(page.getByText("พืชนี้ยังไม่มีคู่มือเต็ม")).toHaveCount(0);
    for (const tab of ["ปุ๋ย", "ขั้นตอน", "ปัญหา"]) {
      await page.getByRole("tab", { name: tab }).click();
      if (tab === "ปุ๋ย") {
        await expect(page.getByText("ยังไม่มีตารางปุ๋ยตามผลตรวจดิน")).toHaveCount(name === "แตงโม" ? 1 : 0);
        await expect(page.getByRole("heading", { name: "วิธีใส่ปุ๋ย" })).toBeVisible();
      }
      if (tab === "ปัญหา") await page.locator("summary").first().click();
      await checkLayout(page);
    }
  }
});

test("หน้าแรก: ชื่อพืชทุกแถวอ่านออก พื้นหลังไม่ว่าง และไม่ซ้ำสีกับแถวติดกัน", async ({ page }) => {
  await page.goto("./");
  const rows = page.locator("main li a");
  await expect(rows).toHaveCount(6);
  const colors = await rows.evaluateAll((items) => items.map((item) => getComputedStyle(item).backgroundColor));
  expect(colors).not.toContain("rgba(0, 0, 0, 0)");
  colors.slice(1).forEach((color, i) => expect(color).not.toBe(colors[i]));
});

test("ไม่ทราบ pH: บอกที่ส่งดินตรวจ ทั้งในคำถามและในผลเทียบ", async ({ page }) => {
  const hint = "ส่งดินตรวจได้ที่สถานีพัฒนาที่ดินลำปาง";
  await page.goto("./#/plot/new?crop=cassava&step=soil");
  await page.getByLabel("ดินร่วน").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await expect(page.locator("h1")).toHaveText("ดินเปรี้ยวแค่ไหน");
  await expect(page.getByText(hint)).toHaveCount(0);
  await page.getByLabel(/ไม่ทราบ/).check();
  await expect(page.getByText(hint)).toBeVisible();
  await checkLayout(page);
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("น้ำไม่ขัง").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("radio", { name: /^พ.ค./ }).check({ force: true });
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("แดดจัด").check();
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  const row = page.getByRole("tabpanel").getByRole("listitem").filter({ hasText: hint });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("pH");
  await page.getByRole("link", { name: /^pH/ }).click();
  await page.getByLabel(/ค่า pH จาก/).fill("6");
  await page.getByRole("button", { name: "บันทึกคำตอบ" }).click();
  await expect(page.locator("h1")).toHaveText("แผนปลูกมันสำปะหลัง");
  await expect(page.getByText(hint)).toHaveCount(0);
});

test("ต้องแก้ก่อน: วิธีแก้อยู่ก่อนเรื่องเดือน และผลเทียบไม่บอกว่าปลูกไม่ได้", async ({ page }) => {
  await page.goto("./#/plot/new?crop=cassava&step=soil");
  await answer(page, "ดินร่วน", "6", "น้ำขังนาน", /^เม.ย./);
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByRole("heading", { name: "ต้องแก้ก่อน" })).toBeVisible();
  const headings = (await page.locator("main h2, main h3").allTextContents());
  const conflict = headings.indexOf("แหล่งข้อมูลแนะนำเดือนปลูกไม่ตรงกัน");
  expect(conflict).toBeGreaterThan(-1);
  expect.soft(headings.indexOf("แก้อย่างไร")).toBeLessThan(conflict);
  await expect.soft(page.getByRole("tabpanel")).not.toContainText("ปลูกไม่ได้");
  await expect.soft(page.getByRole("tabpanel")).toContainText("ต้องแก้ก่อน");
  await checkLayout(page);
});

test("แปลงพร้อมแต่แหล่งเดือนไม่ตรงกัน: กล่องสองแหล่งยังอยู่ก่อนข้อที่ควรดูแล", async ({ page }) => {
  await page.goto("./#/plot/new?crop=cassava&step=soil");
  await answer(page, "ดินเหนียว", "4.5", "น้ำไม่ขัง", /^เม.ย./);
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByRole("heading", { name: "แปลงพร้อมแล้ว" })).toBeVisible();
  const headings = await page.locator("main h2, main h3").allTextContents();
  expect(headings.indexOf("ข้อที่ควรดูแล")).toBeGreaterThan(headings.indexOf("แหล่งข้อมูลแนะนำเดือนปลูกไม่ตรงกัน"));
});

test("แตะรัวและเดินหน้าถอยหลังเกิน 50 ครั้ง: ได้แปลงเดียว ไม่ค้าง", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await page.getByLabel("ดินร่วน").check();
  // แตะซ้ำในจังหวะเดียวกัน ต้องนับเป็นก้าวเดียว
  const before = await page.evaluate(() => history.state.idx);
  await page.getByRole("button", { name: "ถัดไป" }).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
  await expect(page.locator("h1")).toHaveText("ดินเปรี้ยวแค่ไหน");
  expect(await page.evaluate(() => history.state.idx)).toBe(before + 1);
  for (let i = 0; i < 30; i++) {
    await page.getByRole("link", { name: /กลับ/ }).click();
    await expect(page.locator("h1")).toHaveText("ดินในแปลงเป็นแบบไหน");
    await page.getByRole("button", { name: "ถัดไป" }).click();
    await expect(page.locator("h1")).toHaveText("ดินเปรี้ยวแค่ไหน");
  }
  await page.getByLabel(/ค่า pH จาก/).fill("6");
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("น้ำไม่ขัง").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("radio", { name: /^พ.ค./ }).check({ force: true });
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("แดดจัด").check();
  await page.getByRole("button", { name: "ดูแผนปลูก" }).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
  await expect(page.locator("h1")).toHaveText("แผนปลูกมันสำปะหลัง");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ae3.plots")!).length)).toBe(1);
});

test("พืชไม่มีคู่มือ: บอกว่าขาดวิธีแก้ ไม่ใช่ขาดข้อมูลดิน และแท็บขั้นตอนพาไปจดรอบปลูกได้", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "ยังไม่รู้จะปลูกอะไร" }).click();
  await answer(page, "ดินทราย", "6", "น้ำไม่ขัง", /^พ.ค./);
  await page.getByRole("button", { name: "ดูพืชที่เหมาะ" }).click();
  await page.getByRole("link", { name: /^ข้าวเหนียว กข6/ }).click();
  await expect(page.getByText(/ยังไม่มีวิธีแก้ที่มีแหล่งอ้างอิง/)).toBeVisible();
  await page.getByRole("tab", { name: "ขั้นตอน" }).click();
  await expect(page.getByRole("heading", { name: "ขั้นตอนปลูก" })).toBeVisible();
  await checkLayout(page);
  await page.getByRole("link", { name: /ไปจดรอบปลูก/ }).click();
  await expect(page.getByRole("button", { name: "จดรอบปลูก" })).toBeVisible();
});

test("เครื่องช้า แตะถัดไปแล้วย้อนกลับทันที: ปุ่มถัดไปยังใช้ได้", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await page.getByLabel("ดินร่วน").check();
  // บั๊กเดิมเกิดเฉพาะตอนหน้าใหม่ยังขึ้นไม่ทัน
  const slow = await page.context().newCDPSession(page);
  await slow.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  const next = page.getByRole("button", { name: "ถัดไป" });
  await next.evaluate((el: HTMLButtonElement) => { el.click(); setTimeout(() => history.back(), 0); });
  await page.waitForTimeout(900);
  await expect(page.locator("h1")).toHaveText("ดินในแปลงเป็นแบบไหน");
  await next.click();
  await expect(page.locator("h1")).toHaveText("ดินเปรี้ยวแค่ไหน");
});

test("แดดเป็นข้อที่ 5: ต้องตอบก่อน ใส่ชื่อได้ รูปขึ้นตอนไม่มีเน็ต และผลไม่บอกว่ายังไม่รู้เรื่องแดด", async ({ page, context }) => {
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => hasController(page)).toBe(true);
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await context.setOffline(true);
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./);
  await expect(page.locator("h1")).toHaveText("แปลงได้แดดแบบไหน");
  await expect(page.getByText("ข้อ 5 จาก 5")).toBeVisible();
  await expect.poll(() => page.locator("form img").evaluateAll((all) => all.length > 0 && all.every((img) => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await checkLayout(page);
  await page.getByLabel(/ชื่อแปลง/).fill("หลังบ้าน");
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.locator("h1")).toHaveText("แผนปลูกมันสำปะหลัง");
  await expect(page.getByText("ยังไม่รู้เรื่องแดด")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ae3.plots")!)[0].plot)).toMatchObject({ light: "full-sun", name: "หลังบ้าน" });
});

test("ข้อแดด: ไม่ตอบไปต่อไม่ได้ และแก้เดือนทีหลังไม่ถามชื่อปน", async ({ page }) => {
  await page.goto("./#/plot/new?crop=cassava&step=soil");
  await answer(page, "ดินร่วน", "6", "น้ำไม่ขัง", /^พ.ค./, "ไม่ทราบ");
  await page.reload();
  await expect(page.getByLabel("ไม่ทราบ")).toBeChecked();
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("ae3.draft")!); localStorage.setItem("ae3.draft", JSON.stringify({ ...d, light: null })); });
  await page.reload(); // ร่างจากรุ่นก่อนที่ยังไม่มีข้อนี้
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByText("ยังไม่ได้เลือกคำตอบ")).toBeVisible();
  await page.getByLabel("ร่มรำไร").check();
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByText(/แปลงร่ม แต่พืชนี้ต้องการแดดจัด/).first()).toBeVisible();
  await page.getByRole("link", { name: /^เดือน/ }).click();
  await expect(page.locator("h1")).toHaveText("จะปลูกเดือนไหน");
  await expect(page.getByLabel(/ชื่อแปลง/)).toHaveCount(0);
});

/** พอร์ต USB จำลอง: ส่งข้อความตามรายการ แล้วจบแบบที่กำหนด */
const fakeSerial = (page: Page, chunks: string[], end: "wait" | "unplug" | "busy" | "cancel" = "wait") => page.addInitScript(([list, ending]) => {
  Object.defineProperty(navigator, "serial", { configurable: true, value: { requestPort: async () => {
    if (ending === "cancel") throw new DOMException("", "NotFoundError");
    let open = false;
    return {
      readable: new ReadableStream({ start(controller) {
        list.forEach((text) => controller.enqueue(new TextEncoder().encode(text)));
        if (ending === "unplug") setTimeout(() => controller.error(new Error("lost")), 50);
      } }),
      open: async () => { if (ending === "busy" || open) throw new Error("busy"); open = true; },
      close: async () => { open = false; (window as unknown as { portClosed: boolean }).portClosed = true; },
    };
  } } });
}, [chunks, end] as const);
const LINE = "AE1;SM=31.2;ST=27.4;EC=210;PH=6.2;N=12;P=8;K=60;SAL=115;CAP=409;RES=531;AT=29.3;AH=64;*06\r\n";
const phStep = async (page: Page) => {
  await page.goto("./");
  await page.getByRole("link", { name: "มันสำปะหลัง" }).click();
  await page.getByLabel("ดินร่วน").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
};
const readButton = (page: Page) => page.getByRole("button", { name: "อ่านจากเครื่องวัด (สาย USB)" });

test("เครื่องวัด USB: อ่านค่า กดใช้ pH แล้วค่าทั้งหมดอยู่ในหน้าแปลง", async ({ page }) => {
  // บรรทัดแรกขาดหัว และบรรทัดหนึ่งมาไม่พร้อมกัน เหมือนตอนเปิดพอร์ตกลางทาง
  await fakeSerial(page, [LINE.slice(20), LINE.slice(0, 30), LINE.slice(30), LINE.repeat(4)]);
  await phStep(page);
  await readButton(page).click();
  await expect(page.getByText("แอปไม่ใช้คำนวณปุ๋ย")).toBeVisible();
  await expect(page.getByLabel(/ค่า pH จาก/)).toHaveValue("");
  await checkLayout(page);
  await page.getByRole("button", { name: "ใช้ค่า pH 6.2" }).click();
  await expect(page.getByLabel(/ค่า pH จาก/)).toHaveValue("6.2");
  expect(await page.evaluate(() => (window as unknown as { portClosed: boolean }).portClosed)).toBe(true);
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("น้ำไม่ขัง").check();
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByRole("radio", { name: /^พ.ค./ }).check({ force: true });
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await page.getByLabel("แดดจัด").check();
  await page.getByRole("button", { name: "ดูแผนปลูก" }).click();
  await expect(page.getByRole("heading", { name: "แผนปลูกมันสำปะหลัง" })).toBeVisible();
  await page.goto("./#/plots");
  await page.locator("main a[href*='/plots/']").first().click();
  await expect(page.getByRole("heading", { name: "ค่าจากเครื่องวัด" })).toBeVisible();
  await expect(page.getByText("210")).toBeVisible();
  await checkLayout(page);
});

for (const [name, chunks, end, message] of [
  ["สายหลุด", [LINE], "unplug", /สาย USB หลุด/],
  ["พอร์ตถูกใช้อยู่", [], "busy", /ปิดหน้าต่าง Serial Monitor/],
] as const) test(`เครื่องวัด USB: ${name} บอกวิธีแก้ และกรอกเองต่อได้`, async ({ page }) => {
  await fakeSerial(page, [...chunks], end);
  await phStep(page);
  await readButton(page).click();
  await expect(page.getByText(message)).toBeVisible();
  await expect(readButton(page)).toBeEnabled();
  await page.getByLabel(/ค่า pH จาก/).fill("6");
  await page.getByRole("button", { name: "ถัดไป" }).click();
  await expect(page.getByLabel("น้ำไม่ขัง")).toBeVisible();
});

test("เครื่องวัด USB: ปิดหน้าต่างเลือกช่องไม่ขึ้นข้อผิดพลาด และเบราว์เซอร์ที่ไม่มี Web Serial ไม่เห็นปุ่ม", async ({ page, context }) => {
  await fakeSerial(page, [], "cancel");
  await phStep(page);
  await readButton(page).click();
  await expect(readButton(page)).toBeEnabled();
  const phone = await context.newPage();
  await phone.addInitScript(() => { delete (Navigator.prototype as unknown as { serial?: unknown }).serial; });
  await phStep(phone);
  await expect(phone.getByLabel(/ค่า pH จาก/)).toBeVisible();
  await expect(readButton(phone)).toHaveCount(0);
});
