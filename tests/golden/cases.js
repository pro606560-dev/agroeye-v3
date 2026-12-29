// ชุดข้อมูลที่ใช้เทียบแกนเดิม (JavaScript) กับแกนใหม่ (TypeScript)
// core = ฟังก์ชันของฝั่งไหนก็ได้ ข้อมูลชุดเดียวกันต้องได้ผลเหมือนกันทุกตัวอักษร

export const SECTIONS = ["scores", "rankings", "reasons", "guides", "fertilizer", "speech"];

export function buildCases(core, { crops, guides, scenarios, points, climate }) {
  const areas = [...scenarios, ...points];
  const out = { table: {}, scores: [], rankings: [], reasons: [], guides: [], fertilizer: [], speech: [] };

  for (const area of areas) for (let month = 1; month <= 12; month++) for (const weather of [null, climate]) {
    const plot = core.plotFromScenario(area, month);
    const label = `${area.id}/${month}/${weather ? "climate" : "none"}`;
    const results = crops.map((crop) => core.scoreCrop(plot, crop, weather));
    out.table[label] = results.map((r) => r.score);
    out.scores.push(results);
    const ranking = core.rankCrops(plot, crops, weather);
    const split = core.splitRecommendations(ranking);
    out.rankings.push(ranking, split);
    results.forEach((result, i) => out.reasons.push(
      core.buildReasons(result, crops[i]), result.score === null ? null : core.pickReasons(result, crops[i]),
      core.factorRows(result), core.matchingRisks(plot, crops[i]), core.missingDataText(result)));
    out.speech.push(core.resultSpeechSentences(split.recommended, crops, "จบ"));
    for (const guide of guides) {
      const crop = crops.find((c) => c.id === guide.cropId);
      const compare = core.guideCompare(plot, crop, weather);
      const fixes = core.guideFixGroups(guide, compare);
      const steps = core.guideStepGroups(guide.steps);
      out.guides.push(compare, fixes, steps, core.guideProblemCards(guide, crop), core.guideNeedRows(crop, core.createCitations()));
      out.speech.push(core.guideSpeechSentences(crop, fixes, steps));
    }
  }

  const oms = [null, 0, 0.59, 0.6, 0.99, 1, 1.5, 1.99, 2, 3, 50];
  const nutrients = [null, 0, 4.9, 5, 9.9, 10, 14.9, 15, 20, 25, 29.9, 30, 45, 50, 60, 80, 90, 100, 120, 500];
  for (const guide of guides) for (const om of oms) for (const value of nutrients) for (const lateRainOrIrrigated of [false, true]) {
    const lab = { om, p: value, k: value };
    const result = core.recommendFertilizer(guide, lab, { lateRainOrIrrigated });
    out.fertilizer.push(result, core.approxLevel(guide, "p", value), core.approxLevel(guide, "k", value));
    out.speech.push(core.guideSpeechSentences(crops.find((c) => c.id === guide.cropId), null, [], result));
  }
  return out;
}
