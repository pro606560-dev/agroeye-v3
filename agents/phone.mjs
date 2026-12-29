// มือถือจำลองให้ agent ใช้แอปแบบคนจริง: เห็นแค่ภาพหน้าจอ แตะด้วยพิกัด ไม่เห็นโค้ดหรือชื่อปุ่ม
//   node agents/phone.mjs serve <ชื่อ> <โฟลเดอร์เก็บผล> <โฟลเดอร์ dist> [--blur]   เปิดเครื่องค้างไว้
//   node agents/phone.mjs <ชื่อ> <คำสั่ง> [ค่า...]                                 สั่งงานเครื่องที่เปิดอยู่
//   node agents/phone.mjs replay <log.jsonl> <โฟลเดอร์เก็บผล> <โฟลเดอร์ dist> [--blur]  เล่นซ้ำทุกก้าว
import { appendFileSync, createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const SCREEN = { width: 360, height: 800 };
const WEATHER = { current: { temperature_2m: 24.2, time: "2026-12-29T09:15" }, daily: { precipitation_probability_max: [10], temperature_2m_min: [15.4], temperature_2m_max: [29.8] } };
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", ttf: "font/ttf", webmanifest: "application/manifest+json" };
const socketOf = (name) => path.join(os.tmpdir(), `phone-${name}.sock`);

const HELP = `คำสั่ง: look | tap <x> <y> | type <ข้อความ> | choose <ลำดับ> | scroll <down|up> | back | reopen | offline | online`;

function serveApp(dist) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/agroeye-v3\//, "") || "index.html";
    const file = path.join(dist, path.normalize(rel).replace(/^(\.\.\/?)+/, ""));
    if (!existsSync(file) || statSync(file).isDirectory()) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done({ server, url: `http://localhost:${server.address().port}/agroeye-v3/` })));
}

export async function openPhone(outDir, dist, blur) {
  mkdirSync(outDir, { recursive: true });
  const { server, url } = await serveApp(path.resolve(dist));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: SCREEN, hasTouch: true, isMobile: true, locale: "th-TH", timezoneId: "Asia/Bangkok" });
  await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: WEATHER }));
  // เสียงไทยจำลอง: จดข้อความที่แอปสั่งให้อ่าน
  await context.addInitScript(() => {
    window.__said = [];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, "speechSynthesis", { value: Object.assign(new EventTarget(), {
      getVoices: () => [{ lang: "th-TH", name: "ไทย" }], cancel() {}, speak(u) { window.__said.push(u.text); setTimeout(() => u.onend?.(), 50); } }) });
  });
  const errors = [];
  let page, shots = 0, options = null;
  const openPage = async () => {
    page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(url).catch(() => {});
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)).catch(() => {});
  };
  await openPage();

  const shoot = async () => {
    await page.waitForTimeout(250);
    const file = path.join(outDir, `${String(++shots).padStart(3, "0")}.png`);
    await page.screenshot({ path: file, style: blur ? "html{filter:blur(1.1px)}" : undefined });
    return path.resolve(file);
  };
  const state = () => page.evaluate(() => `${location.hash}|${scrollY}|${document.body.innerHTML.length}|${document.activeElement?.matches("input") ? document.activeElement.id + document.activeElement.type : ""}|${[...document.querySelectorAll("input")].map((i) => i.checked + i.value)}`);

  const run = async (command, args) => {
    const notes = [];
    let miss = false;
    const before = await state();
    await page.evaluate(() => { window.__said = []; });
    if (command === "tap") {
      const [x, y] = args.map(Number);
      if (!(x >= 0 && x < SCREEN.width && y >= 0 && y < SCREEN.height)) return { text: `แตะไม่ได้ จอกว้าง ${SCREEN.width} สูง ${SCREEN.height}`, miss: true };
      options = await page.evaluate(([px, py]) => {
        const el = document.elementFromPoint(px, py)?.closest("select, label")?.closest("select") ?? null;
        if (!el) return null;
        el.focus();
        return [...el.options].map((o) => o.text);
      }, [x, y]);
      if (options) notes.push(`มีรายการให้เลือก ใช้คำสั่ง choose <ลำดับ>:\n${options.map((o, i) => `${i + 1}. ${o}`).join("\n")}`);
      else {
        const popup = context.waitForEvent("page", { timeout: 400 }).catch(() => null);
        await page.touchscreen.tap(x, y);
        const opened = await popup;
        if (opened) { notes.push("เปิดเว็บอื่นในแท็บใหม่ แล้วคุณกลับมาที่แอป"); await opened.close(); }
        else {
          await page.waitForTimeout(150);
          miss = before === await state() && (await page.evaluate(() => window.__said.length)) === 0;
          if (miss) notes.push("แตะแล้วไม่มีอะไรเกิดขึ้น");
          const type = await page.evaluate(() => (document.activeElement?.matches("input:not([type=radio]):not([type=range])") ? document.activeElement.type : null));
          if (type) notes.push(type === "date" ? "แป้นวันที่เปิดอยู่ ใช้ type <ปี ค.ศ.-เดือน-วัน> เช่น type 2026-01-31" : "แป้นพิมพ์เปิดอยู่ ใช้ type <ข้อความ>");
        }
      }
    } else if (command === "choose") {
      const index = Number(args[0]) - 1;
      if (!options?.[index]) return { text: "ไม่มีรายการลำดับนี้", miss: true };
      await page.locator("select:focus").selectOption({ index });
      options = null;
    } else if (command === "type") {
      const field = page.locator("input:focus, textarea:focus");
      if (await field.count() === 0) return { text: "ยังไม่ได้แตะช่องกรอก จึงพิมพ์ไม่ได้", miss: true };
      await field.fill(args.join(" ")).catch(() => { miss = true; notes.push("ช่องนี้ไม่รับข้อความแบบนี้"); });
    } else if (command === "scroll") {
      await page.evaluate((d) => window.scrollBy({ top: d, behavior: "instant" }), args[0] === "up" ? -560 : 560);
      if (before === await state()) notes.push("สุดหน้าแล้ว");
    } else if (command === "back") {
      await page.goBack({ timeout: 2000 }).catch(() => {});
    } else if (command === "reopen") {
      await page.close(); await openPage(); notes.push("ปิดแอปแล้วเปิดใหม่");
    } else if (command === "offline" || command === "online") {
      await context.setOffline(command === "offline"); notes.push(command === "offline" ? "เน็ตหลุดแล้ว" : "เน็ตกลับมาแล้ว");
    } else if (command !== "look") return { text: HELP, miss: true };
    const said = await page.evaluate(() => window.__said).catch(() => []);
    if (said.length) notes.push(`เสียงจากมือถือ: ${said.join(" / ")}`);
    return { text: [...notes, `ภาพหน้าจอ: ${await shoot()}`].join("\n"), miss, url: page.url().split("#")[1] ?? "" };
  };
  const step = async (command, args) => {
    const result = await run(command, args).catch((error) => ({ text: `มือถือค้าง: ${error.message.split("\n")[0]}`, miss: true }));
    appendFileSync(path.join(outDir, "log.jsonl"), `${JSON.stringify({ command, args, shot: shots, miss: result.miss, url: result.url, errors: errors.splice(0) })}\n`);
    return result.text;
  };
  return { step, close: async () => { await browser.close(); server.close(); server.closeAllConnections(); }, page: () => page };
}

const [first, ...rest] = process.argv.slice(2);
const blur = rest.includes("--blur");
const plain = rest.filter((item) => item !== "--blur");
if (first === "serve") {
  const [name, outDir, dist] = plain;
  const phone = await openPhone(outDir, dist, blur);
  rmSync(socketOf(name), { force: true });
  let queue = Promise.resolve();
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (part) => { body += part; }).on("end", () => {
      const [command, ...args] = JSON.parse(body);
      if (command === "stop") { res.end("ปิดเครื่องแล้ว"); server.close(); rmSync(socketOf(name), { force: true }); void phone.close().then(() => process.exit(0)); return; }
      queue = queue.then(() => phone.step(command, args)).then((text) => res.end(text));
    });
  }).listen(socketOf(name), () => console.log("พร้อม"));
} else if (first === "replay") {
  const [log, outDir, dist] = plain;
  const phone = await openPhone(outDir, dist, blur);
  for (const line of readFileSync(log, "utf8").trim().split("\n")) {
    const { command, args } = JSON.parse(line);
    console.log(command, args.join(" "), "→", (await phone.step(command, args)).replaceAll("\n", " | "));
  }
  await phone.close();
} else if (first) {
  const [command = "help", ...args] = rest;
  const req = http.request({ socketPath: socketOf(first), method: "POST" }, (res) => { res.setEncoding("utf8"); res.on("data", (t) => process.stdout.write(t)).on("end", () => console.log()); });
  req.on("error", () => { console.log("ไม่พบเครื่องนี้"); process.exitCode = 1; });
  req.end(JSON.stringify([command, ...args]));
} else console.log(HELP);
