import { useState } from "react";
import { Link } from "react-router";
import { PLOT_STEPS } from "../../domain/plot-draft.ts";
import { TEXTURE_NAMES } from "../../domain/reasons.ts";
import { canUseStorage, loadSavedPlots, thaiDate } from "../../storage/plots-store.ts";
import { Notice, Page, button } from "../../ui/parts.tsx";
import { newPlotLink, plotLink } from "../links.ts";
import { ImportLegacy, plotTitle } from "../plot/PlotParts.tsx";
import s from "./plots.module.css";

export function PlotsPage() {
  const [plots, setPlots] = useState(loadSavedPlots);
  return (
    <Page title="แปลงของฉัน" nav>
      {!canUseStorage() && <Notice kind="warn" title="เครื่องนี้เก็บแปลงไม่ได้ในตอนนี้">ยังดูแผนปลูกได้ แต่บันทึกไว้ดูทีหลังไม่ได้ ลองปิดโหมดไม่ระบุตัวตนแล้วเปิดใหม่</Notice>}
      <ImportLegacy onDone={() => setPlots(loadSavedPlots())} />
      {plots.length === 0 && <p>ยังไม่มีแปลงที่บันทึกไว้ เพิ่มแปลงแรกด้วยการตอบ {PLOT_STEPS.length} ข้อ</p>}
      <ul className={s.list}>
        {plots.map((record) => (
          <li key={record.id}>
            <Link to={plotLink(record.id)}>
              <strong>{plotTitle(record)}</strong>
              <span>{record.plot.texture ? TEXTURE_NAMES[record.plot.texture] : "ยังไม่รู้ประเภทดิน"}</span>
              <span>บันทึกเมื่อ {thaiDate(record.date)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link className={button.primary} to={newPlotLink(null)}>เพิ่มแปลงใหม่</Link>
    </Page>
  );
}
