// จดว่าปลูกอะไรจริง ปลูกและเก็บเกี่ยวเมื่อไร ไม่มีผลกับคะแนน
import { type FormEvent, useState } from "react";
import { cropById, crops } from "../../data/index.ts";
import { OTHER_CROP, PLANTING_NOTE_MAX, PLANTING_OTHER_MAX, type PlantingInput, addPlanting, deletePlanting, makePlanting, plantingErrors, sortedPlantings, thaiDay } from "../../storage/plantings-store.ts";
import { findSavedPlot } from "../../storage/plots-store.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { Notice, button } from "../../ui/parts.tsx";
import form from "../plot/plot.module.css";
import s from "./plots.module.css";

const EMPTY: PlantingInput = { cropId: "", otherName: "", plantedOn: "", harvestedOn: "", note: "" };
const NO_WRITE = "เครื่องนี้เก็บข้อมูลไม่ได้ในตอนนี้ ลองปิดแอปแล้วเปิดใหม่";

export function Plantings({ plotId }: { plotId: string }) {
  const [list, setList] = useState(() => findSavedPlot(plotId)?.plantings ?? []);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(EMPTY);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const change = (part: Partial<PlantingInput>) => { setInput({ ...input, ...part }); setMessage(null); };
  const finish = (ok: boolean, text: string) => {
    if (ok) setList(findSavedPlot(plotId)?.plantings ?? []);
    setMessage(ok ? { ok, text } : { ok, text: NO_WRITE });
    return ok;
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const errors = plantingErrors(input);
    if (errors.length > 0) return setMessage({ ok: false, text: errors.join(" และ") });
    if (finish(addPlanting(plotId, makePlanting(input)), "บันทึกรอบปลูกแล้ว")) { setInput(EMPTY); setOpen(false); }
  };
  return (
    <section>
      <h2>รอบปลูกที่จดไว้</h2>
      {list.length === 0 && <p>ยังไม่มี จดไว้ดูย้อนหลังได้ว่าปลูกอะไร เมื่อไร</p>}
      <ul className={s.rounds}>
        {sortedPlantings(list).map((item) => (
          <li key={item.id}>
            <h3>{item.cropId ? cropById(item.cropId)?.nameTh ?? item.cropId : item.otherName}</h3>
            <p>ปลูก {item.plantedOn ? thaiDay(item.plantedOn) : "ไม่ได้จดวัน"}</p>
            <p>เก็บเกี่ยว {item.harvestedOn ? thaiDay(item.harvestedOn) : "ยังไม่ได้จด"}</p>
            {item.note && <p>{item.note}</p>}
            <ConfirmButton label="ลบรอบนี้" question="ลบรอบปลูกนี้ไหม ลบแล้วเอากลับมาไม่ได้" yes="ลบรอบนี้" onYes={() => finish(deletePlanting(plotId, item.id), "ลบรอบปลูกแล้ว")} />
          </li>
        ))}
      </ul>
      {open && (
        <form onSubmit={submit} noValidate>
          <label className={form.pick}>พืชที่ปลูก
            <select value={input.cropId} onChange={(e) => change({ cropId: e.target.value })}>
              <option value="">เลือกพืช</option>
              {crops.map((crop) => <option key={crop.id} value={crop.id}>{crop.nameTh}</option>)}
              <option value={OTHER_CROP}>พืชอื่น</option>
            </select></label>
          {input.cropId === OTHER_CROP && <label className={form.field}>ชื่อพืช
            <input maxLength={PLANTING_OTHER_MAX} autoComplete="off" value={input.otherName} onChange={(e) => change({ otherName: e.target.value })} /></label>}
          <label className={form.field}>วันที่ปลูก (ไม่ใส่ก็ได้)
            <input type="date" value={input.plantedOn} onChange={(e) => change({ plantedOn: e.target.value })} /></label>
          <label className={form.field}>วันที่เก็บเกี่ยว (ไม่ใส่ก็ได้)
            <input type="date" value={input.harvestedOn} onChange={(e) => change({ harvestedOn: e.target.value })} /></label>
          <label className={form.field}>หมายเหตุ (ไม่ใส่ก็ได้)
            <input maxLength={PLANTING_NOTE_MAX} autoComplete="off" value={input.note} onChange={(e) => change({ note: e.target.value })} />
            <span className={form.hint}>เช่น ผลผลิตที่ได้โดยประมาณ</span></label>
          <button type="submit" className={button.primary}>บันทึกรอบปลูก</button>
        </form>
      )}
      <div role="status">{message && <Notice kind={message.ok ? "ok" : "warn"}>{message.text}</Notice>}</div>
      <button type="button" className={open ? button.plain : button.secondary} onClick={() => { setOpen(!open); setMessage(null); }}>{open ? "ยกเลิก" : "จดรอบปลูก"}</button>
    </section>
  );
}
