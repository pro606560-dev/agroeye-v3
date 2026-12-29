// ชิ้นส่วนของแปลงที่หน้าแผนปลูก แนะนำพืช และแปลงของฉันใช้ร่วมกัน
import { useState } from "react";
import { Link } from "react-router";
import { DRAINAGE_WORDS, LIGHT_WORDS } from "../../domain/crop-logic.ts";
import type { PlotStep } from "../../domain/plot-draft.ts";
import { MONTH_NAMES, TEXTURE_NAMES } from "../../domain/reasons.ts";
import type { Plot } from "../../domain/types.ts";
import { importLegacyPlots, legacyPlotsToImport } from "../../storage/import-legacy.ts";
import { type PlotRecord, thaiDate } from "../../storage/plots-store.ts";
import { Notice, button } from "../../ui/parts.tsx";
import s from "./plot.module.css";

export function plotTitle(record: Pick<PlotRecord, "name" | "date">): string {
  return record.name ?? `แปลงวันที่ ${thaiDate(record.date)}`;
}

export function PlotFacts({ plot, link }: { plot: Plot; link: (step: PlotStep) => string }) {
  const facts: [PlotStep, string, string | null][] = [
    ["soil", "ดิน", plot.texture && TEXTURE_NAMES[plot.texture]],
    ["ph", "pH", plot.ph === null ? null : String(plot.ph)],
    ["water", "น้ำ", plot.drainage && DRAINAGE_WORDS[plot.drainage]],
    ["month", "เดือน", plot.month === null ? null : MONTH_NAMES[plot.month - 1]!],
    ["light", "แดด", plot.light && LIGHT_WORDS[plot.light]],
  ];
  return (
    <ul className={s.facts}>
      {facts.map(([step, label, value]) => (
        <li key={step}>
          <Link to={link(step)} state={{ plot }} className={value ? undefined : s.unknown}>
            <span>{label}</span> <strong>{value ?? "ยังไม่รู้"}</strong><span className={s.edit}>แก้</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PlotPicker({ saved, value, onPick }: { saved: PlotRecord[]; value: PlotRecord | null; onPick: (id: string) => void }) {
  if (!value || saved.length < 2) return null;
  return (
    <label className={s.pick}>เทียบกับแปลง
      <select value={value.id} onChange={(e) => onPick(e.target.value)}>
        {saved.map((item) => <option key={item.id} value={item.id}>{plotTitle(item)}</option>)}
      </select>
    </label>
  );
}

export function UnsavedNotice() {
  return <Notice kind="warn" title="ยังไม่ได้บันทึกแปลงนี้">เครื่องนี้เก็บข้อมูลไม่ได้ ผลจะหายเมื่อปิดหน้า</Notice>;
}

export function ImportLegacy({ onDone }: { onDone?: () => void }) {
  const [count, setCount] = useState(() => legacyPlotsToImport().length);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const run = () => {
    const result = importLegacyPlots();
    setMessage(result === null
      ? { ok: false, text: "นำเข้าไม่ได้ เพราะเครื่องนี้เก็บข้อมูลไม่ได้ในตอนนี้" }
      : { ok: true, text: `นำเข้าแล้ว ${result} แปลง ข้อมูลในแอปเดิมยังอยู่เหมือนเดิม` });
    if (result !== null) { setCount(0); onDone?.(); }
  };
  return (
    <>
      <div role="status">{message && <Notice kind={message.ok ? "ok" : "warn"}>{message.text}</Notice>}</div>
      {count > 0 && (
        <Notice title={`พบ ${count} แปลงจาก AgroEye รุ่นเดิมในเครื่องนี้`}>
          คัดลอกมาใช้ในรุ่นนี้ได้ ของเดิมไม่ถูกแก้หรือลบ
          <button type="button" className={button.secondary} onClick={run}>นำเข้า {count} แปลง</button>
        </Notice>
      )}
    </>
  );
}
