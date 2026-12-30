// ทุกค่าที่เติมเพิ่มจากชุดเดิมต้องมีหลักฐานใน docs/data-evidence.csv และค่าเดิมต้องไม่ถูกทับ
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { conflicts, crops, guides, sources } from "../src/data/index.ts";
import { goldenCrops, goldenGuides } from "./golden/data.js";

function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const row = rows.at(-1);
    if (quoted) {
      if (ch !== '"') row[row.length - 1] += ch;
      else if (text[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; }
      else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") row.push("");
    else if (ch === "\n") rows.push([""]);
    else row[row.length - 1] += ch;
  }
  return rows.filter((row) => row.length > 1);
}

const [header, ...body] = parseCsv(readFileSync("docs/data-evidence.csv", "utf8").replace(/^\uFEFF/, ""));
const evidence = body.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i]])));
const codesOf = (source) => (source ?? "").split(",").map((code) => code.replace(/\s*\(.*?\)/, "").trim());
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// แจกค่าใหม่เป็นรายการ { crop, field, value, source } และเก็บค่าเดิมที่หายหรือเปลี่ยนไว้ใน broken
const FREE_KEYS = ["source", "todo"];
const added = [];
const broken = [];

function compareCrop(old, now) {
  for (const key of Object.keys(old)) {
    if (FREE_KEYS.includes(key)) continue;
    if (Array.isArray(old[key])) {
      now[key].forEach((item, i) => {
        const before = old[key][i];
        if (!before) added.push({ crop: now.id, field: `${key}[${i}]`, value: item.text ?? `${item.risk} → ${item.fix}`, source: item.source });
        else if (before.fix === null && item.fix !== null) added.push({ crop: now.id, field: `${key}[${i}].fix`, value: item.fix, source: item.source });
        else if (!same(before, item)) broken.push(`${now.id}.${key}[${i}]`);
      });
      if (now[key].length < old[key].length) broken.push(`${now.id}.${key}`);
    } else if (old[key] !== null && typeof old[key] === "object") {
      for (const part of new Set([...Object.keys(old[key]), ...Object.keys(now[key])])) {
        const before = old[key][part] ?? null;
        const after = now[key][part] ?? null;
        if (part === "source") {
          if (before !== null && !codesOf(before).every((code) => codesOf(after).includes(code))) broken.push(`${now.id}.${key}.source`);
        } else if (before === null && part !== "note") {
          if (after !== null && after.length !== 0) added.push({ crop: now.id, field: `${key}.${part}`, value: after, source: now[key].source });
        } else if (before !== null && !same(before, after) && !(part === "note" && String(after).includes(before))) broken.push(`${now.id}.${key}.${part}`);
      }
    } else if (!same(old[key], now[key])) broken.push(`${now.id}.${key}`);
  }
}

function addGuideItems(cropId, guide, field, start = 0) {
  guide[field].slice(start).forEach((item, i) => added.push({
    crop: cropId, field: `guide.${field}[${start + i}]`, value: item.text ?? `${item.name}: ${item.sign} → ${item.fix}`, source: item.source,
  }));
}

for (const old of goldenCrops) compareCrop(old, crops.find((crop) => crop.id === old.id));
for (const guide of guides) {
  const old = goldenGuides.find((item) => item.cropId === guide.cropId);
  if (old) {
    for (const field of ["summary", "fixes", "steps", "quality"]) {
      if (!same(old[field], guide[field])) broken.push(`${guide.cropId}.guide.${field}`);
    }
    // ตารางปุ๋ยเดิม: เพิ่มได้เฉพาะ maxInclusive (ขอบบนตามต้นฉบับ) ตัวเลขห้ามเปลี่ยน และต้องมีหลักฐาน
    const table = guide.soilTestFertilizer;
    const plain = JSON.parse(JSON.stringify(table), (key, value) => (key === "maxInclusive" ? undefined : value));
    if (!same(old.soilTestFertilizer, plain)) broken.push(`${guide.cropId}.guide.soilTestFertilizer`);
    for (const part of ["om", "p", "k"]) table[part].forEach((value, i) => {
      if (value.maxInclusive) added.push({ crop: guide.cropId, field: `guide.soilTestFertilizer.${part}[${i}]`, value, source: table.source });
    });
    old.problems.forEach((before, i) => {
      const after = guide.problems[i];
      if (same(before, after)) return;
      if (before.fix === null && same({ ...before, fix: after.fix }, after)) added.push({ crop: guide.cropId, field: `guide.problems[${i}].fix`, value: after.fix, source: after.source });
      else broken.push(`${guide.cropId}.guide.problems[${i}]`);
    });
    addGuideItems(guide.cropId, guide, "problems", old.problems.length);
  } else {
    added.push({ crop: guide.cropId, field: "guide.summary", value: guide.summary.text, source: guide.summary.source });
    for (const field of ["fixes", "steps", "quality", "problems"]) addGuideItems(guide.cropId, guide, field);
    const table = guide.soilTestFertilizer;
    if (table) {
      for (const part of ["om", "p", "k", "notes"]) {
        table[part].forEach((value, i) => added.push({ crop: guide.cropId, field: `guide.soilTestFertilizer.${part}[${i}]`, value, source: table.source }));
      }
      added.push({ crop: guide.cropId, field: "guide.soilTestFertilizer.basis", value: table.basis, source: table.source });
    }
  }
}

describe("หลักฐานของข้อมูลที่เติมเพิ่ม", () => {
  test("ค่าเดิมทุกค่ายังอยู่ครบ ไม่ถูกทับ", () => {
    expect(broken).toEqual([]);
  });

  test("ค่าใหม่ทุกค่ามีแถวหลักฐานที่ค่าตรงกัน และแหล่งในแถวเป็นแหล่งที่แอปแสดง", () => {
    expect(added.length).toBeGreaterThan(100);
    const missing = added.filter(({ crop, field, value, source }) => {
      const rows = evidence.filter((row) => row.crop === crop && row.field === field);
      const asText = (text) => (typeof value === "string" ? text : JSON.stringify(JSON.parse(text)));
      const expected = typeof value === "string" ? value : JSON.stringify(value);
      return rows.length === 0 || !rows.every((row) => asText(row.value) === expected && codesOf(source).includes(row.source));
    });
    expect(missing).toEqual([]);
  });

  test("ทุกแถวมีข้อความต้นฉบับ หน้า วันที่เปิด และลิงก์ตรงกับ SOURCES.md", () => {
    const bad = evidence.filter((row) => !row.quote || !row.page || !/^\d{4}-\d{2}-\d{2}$/.test(row.opened) || sources.get(row.source)?.url !== row.link);
    expect(bad).toEqual([]);
  });

  test("เดือนปลูกถั่วลิสงที่แหล่งไม่ตรงกันมีหลักฐานของแหล่งที่สอง", () => {
    const second = conflicts.find((conflict) => conflict.cropId === "peanut").positions[1];
    const row = evidence.find((item) => item.crop === "peanut" && item.field === "conflict.plantingMonths");
    expect(JSON.parse(row.value)).toEqual(second.months);
    expect(row.source).toBe(second.source);
  });
});
