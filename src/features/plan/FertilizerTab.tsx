// ปุ๋ยตามผลตรวจดินจากห้องแล็บ ตัวเลขทั้งหมดอ่านจากตารางของกรมวิชาการเกษตร
// รับเฉพาะผลแล็บ ค่า N/P/K จากเซนเซอร์ห้ามใช้คำนวณปุ๋ย
import { type FormEvent, useState } from "react";
import { LAB_HINT, NO_DATA_TEXT, NO_VALUE_TEXT } from "../../domain/crop-logic.ts";
import { LAB_TABLES, NOT_SACK_TEXT, fertilizerUnitText, formatAmount, hasLabValue, parseLabForm, recommendFertilizer } from "../../domain/fertilizer-logic.ts";
import { fertilizerSpeechSentences, toSpokenThai } from "../../domain/speech-text.ts";
import type { Guide, Lab, LabKey } from "../../domain/types.ts";
import { type PlotRecord, latestLab, saveLabResult, thaiDate } from "../../storage/plots-store.ts";
import { Notice, Source, SourcedList, SpeakButton, button } from "../../ui/parts.tsx";
import form from "../plot/plot.module.css";
import s from "./plan.module.css";

const FIELDS: [LabKey, string][] = [["om", "อินทรียวัตถุ (%)"], ["p", "ฟอสฟอรัส (mg/kg)"], ["k", "โพแทสเซียม (mg/kg)"]];
const LATE_RAIN_MONTHS = [7, 8]; // ตรงกับข้อความ "ปลายฝน (ก.ค.–ส.ค.)" ในช่องติ๊ก

const textOf = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));

export function FertilizerTab({ guide, record, month }: { guide: Guide; record: PlotRecord | null; month: number | null }) {
  const table = guide.soilTestFertilizer;
  const [savedLab] = useState(() => latestLab(record));
  const [texts, setTexts] = useState<Record<LabKey, string>>({ om: textOf(savedLab?.om), p: textOf(savedLab?.p), k: textOf(savedLab?.k) });
  const [lab, setLab] = useState<Lab | null>(hasLabValue(savedLab) ? savedLab : null);
  const [lateRain, setLateRain] = useState(month !== null && LATE_RAIN_MONTHS.includes(month));
  const [error, setError] = useState<{ text: string; field?: LabKey } | null>(null);
  const [status, setStatus] = useState<string | null>(savedLab ? `ใช้ผลตรวจที่บันทึกไว้เมื่อ ${thaiDate(savedLab.savedAt)}` : null);
  const steps = guide.steps.filter((step) => step.stage === "fertilize");
  const howTo = steps.length > 0 && <section><h2>วิธีใส่ปุ๋ย</h2><SourcedList items={steps} ordered={steps.length > 1} /></section>;
  // ไม่มีตารางตามผลตรวจดิน แต่ยังมีคำแนะนำทั่วไปที่มีแหล่ง (แตงโม)
  if (!table) return howTo ? <><p>พืชนี้ยังไม่มีตารางปุ๋ยตามผลตรวจดิน ใช้คำแนะนำทั่วไปด้านล่าง</p>{howTo}</> : <p>{NO_DATA_TEXT}</p>;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseLabForm(texts);
    if (parsed.error !== null) {
      setLab(null);
      setStatus(null);
      setError({ text: parsed.error, field: parsed.field });
      document.getElementById(`lab-${parsed.field}`)?.focus();
      return;
    }
    if (!hasLabValue(parsed.lab)) {
      setLab(null);
      setStatus(null);
      setError({ text: `กรอกอย่างน้อย 1 ช่อง ถ้ายังไม่มีผลตรวจ ${LAB_HINT}` });
      return;
    }
    setError(null);
    setLab(parsed.lab);
    setStatus(record && saveLabResult(record.id, parsed.lab) ? "บันทึกผลตรวจไว้กับแปลงนี้แล้ว" : "ผลตรวจนี้ยังไม่ได้บันทึก แต่ใช้ดูผลด้านล่างได้");
  };

  const hasLateRain = typeof table.lateRainNFactor === "number";
  const result = lab && recommendFertilizer(guide, lab, { lateRainOrIrrigated: hasLateRain && lateRain });
  return (
    <>
      <h2>ปุ๋ยตามผลตรวจดิน</h2>
      <p>กรอกผลจากห้องแล็บ แล้วแอปจะเปิดตารางของกรมวิชาการเกษตรให้</p>
      {table.basis && (table.unit === "g/tree/year"
        ? <Notice kind="warn" title="โปรดทราบ">ตารางนี้ใช้กับ{table.basis}</Notice>
        : <p>ตารางนี้ใช้กับ{table.basis}</p>)}
      <form onSubmit={submit} noValidate>
        {FIELDS.map(([key, label]) => (
          <label key={key} className={form.field}>{label}
            <input id={`lab-${key}`} inputMode="decimal" autoComplete="off" value={texts[key]} aria-invalid={error?.field === key || undefined}
              onChange={(e) => { setTexts({ ...texts, [key]: e.target.value }); setLab(null); setStatus(null); setError(null); }} /></label>
        ))}
        {hasLateRain && (
          <label className={form.choice}>
            <input type="checkbox" checked={lateRain} onChange={(e) => setLateRain(e.target.checked)} />
            <span>ปลูกปลายฝน (ก.ค.–ส.ค.) หรือมีการให้น้ำ</span>
          </label>
        )}
        <div role="alert">{error && <Notice kind="warn">{error.text}</Notice>}</div>
        <button type="submit" className={button.primary}>คำนวณปุ๋ย</button>
      </form>
      <div role="status">{status && <Notice kind="ok">{status}</Notice>}</div>
      {!result && <p>ยังไม่มีผลตรวจดิน {LAB_HINT} กรอกไม่ครบทุกช่องก็ได้</p>}

      {lab && result && (
        <section>
          <h2>ควรใส่ธาตุอาหาร</h2>
          <dl className={s.amounts}>
            {LAB_TABLES.map((row) => {
              const amount = result[row.amountKey];
              const band = result.bands[row.labKey];
              return (
                <div key={row.labKey}>
                  <dt>{row.name}</dt>
                  <dd>
                    {amount === null ? NO_VALUE_TEXT : <><strong>{formatAmount(amount)}</strong> {fertilizerUnitText(result.unit)}</>}
                    {band && <span>จาก{row.soilName} {formatAmount(lab[row.labKey]!)}{row.soilUnit} อยู่ในช่วง {band.label}</span>}
                    {row.amountKey === "n" && result.nFactor !== null && <span>เพิ่มเป็น {formatAmount(result.nFactor)} เท่าแล้ว เพราะปลูกปลายฝนหรือมีการให้น้ำ</span>}
                  </dd>
                </div>
              );
            })}
          </dl>
          <Source of={table.source} label={`ดูที่มา (${table.table ?? "ตารางปุ๋ย"})`} />
          <Notice title="ยังไม่ใช่สูตรปุ๋ย">{NOT_SACK_TEXT}</Notice>
          <SpeakButton label="ฟังผลปุ๋ย" sentences={() => fertilizerSpeechSentences(result).map(toSpokenThai)} />
          {result.notes.length > 0 && <><h3>ข้อควรรู้</h3><SourcedList items={result.notes.map((text) => ({ text, source: table.source }))} /></>}
        </section>
      )}
      {howTo}
    </>
  );
}
