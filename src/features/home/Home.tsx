import { Link } from "react-router";
import { cropById, guides } from "../../data/index.ts";
import { type PlotRecord, loadSavedPlots, thaiDate } from "../../storage/plots-store.ts";
import { CropDrawing } from "../../ui/Ground.tsx";
import { Page } from "../../ui/parts.tsx";
import { newPlotLink, planLink } from "../links.ts";
import s from "./Home.module.css";

export function plotTitle(record: Pick<PlotRecord, "name" | "date">): string {
  return record.name ?? `แปลงวันที่ ${thaiDate(record.date)}`;
}

export function Home() {
  const latest = loadSavedPlots()[0] ?? null;
  return (
    <Page title="อยากปลูกอะไร">
      <p>เลือกพืช แล้วบอกสภาพแปลง 4 ข้อ แอปจะบอกว่าต้องแก้อะไรก่อนปลูก</p>
      <ul className={s.layers}>
        {guides.map((guide) => {
          const crop = cropById(guide.cropId)!;
          return (
            <li key={crop.id}>
              <Link to={latest ? planLink(crop.id, latest.id) : newPlotLink(crop.id)}>
                <svg viewBox="-40 -76 80 116" aria-hidden="true"><CropDrawing cropId={crop.id} /></svg>
                <span>{crop.nameTh}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {latest && <p className={s.latest}>จะเทียบกับ <strong>{plotTitle(latest)}</strong> เปลี่ยนแปลงหรือเพิ่มแปลงใหม่ได้ในหน้าถัดไป</p>}
      <p className={s.latest}>ทุกคำแนะนำมีที่มาให้กดดู ถ้าไม่มีข้อมูล แอปจะบอกว่าไม่มี</p>
    </Page>
  );
}
