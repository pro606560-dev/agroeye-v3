// สร้าง tests/golden/legacy.json จากโค้ดของแอปรุ่นเดิม (repo agroeye)
// วิธีใช้: node scripts/make-golden.mjs <โฟลเดอร์ของ repo agroeye>
// ไฟล์ผลลัพธ์คือ "คำตอบของแอปเดิม" ห้ามแก้ด้วยมือ และห้ามสร้างจากโค้ดใหม่
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { buildCases, SECTIONS } from "../tests/golden/cases.js";

const legacy = process.argv[2];
if (!legacy) throw new Error("ต้องบอกโฟลเดอร์ของ repo agroeye");
const read = (path) => readFileSync(`${legacy}/${path}`, "utf8");
const json = (path) => JSON.parse(read(path));

const FILES = ["config", "validate", "data", "scoring", "weather", "reasons", "wizard", "result-logic", "crop-logic",
  "guide-logic", "fertilizer-logic", "calendar-logic", "speech-text"];
const NAMES = ["plotFromScenario", "scoreCrop", "rankCrops", "splitRecommendations", "buildReasons", "pickReasons", "factorRows",
  "matchingRisks", "missingDataText", "resultSpeechSentences", "guideCompare", "guideFixGroups", "guideStepGroups",
  "guideProblemCards", "guideNeedRows", "createCitations", "guideSpeechSentences", "recommendFertilizer", "approxLevel", "climateForScoring"];
const core = vm.runInNewContext(`${FILES.map((name) => read(`js/${name}.js`)).join("\n")}\n({ ${NAMES.join(", ")} })`, { console });

const cases = buildCases(core, {
  crops: json("data/crops.json").crops,
  guides: json("data/crop-guides.json").guides,
  scenarios: json("data/test-scenarios.json").scenarios,
  points: json("data/survey-points.json").points,
  climate: core.climateForScoring(json("data/climate-maetha.json")),
});
const sha256 = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const golden = {
  _readme: "ผลจากโค้ดของแอปรุ่นเดิม สร้างด้วย scripts/make-golden.mjs ห้ามแก้ด้วยมือ / table = คะแนนของพืชตามลำดับใน crops.json",
  hashes: Object.fromEntries(SECTIONS.map((name) => [name, { count: cases[name].length, sha256: sha256(cases[name]) }])),
  table: cases.table,
};
const rows = Object.entries(golden.table).map(([key, scores]) => `    ${JSON.stringify(key)}: ${JSON.stringify(scores)}`).join(",\n");
writeFileSync(new URL("../tests/golden/legacy.json", import.meta.url),
  `{\n  "_readme": ${JSON.stringify(golden._readme)},\n  "hashes": ${JSON.stringify(golden.hashes)},\n  "table": {\n${rows}\n  }\n}\n`);
console.log(golden.hashes);
