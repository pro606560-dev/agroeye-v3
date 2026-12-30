import { Link } from "react-router";
import { cropById, guides } from "../../data/index.ts";
import { PLOT_STEPS } from "../../domain/plot-draft.ts";
import { loadSavedPlots } from "../../storage/plots-store.ts";
import { CropDrawing } from "../../ui/Ground.tsx";
import { Page, button } from "../../ui/parts.tsx";
import { newPlotLink, planLink, recommendLink } from "../links.ts";
import { ImportLegacy, plotTitle } from "../plot/PlotParts.tsx";
import s from "./Home.module.css";
import { TodayWeather } from "./TodayWeather.tsx";

export function Home() {
  const latest = loadSavedPlots()[0] ?? null;
  return (
    <Page title="อยากปลูกอะไร" nav>
      <p>{latest ? <>จะเทียบกับ <strong>{plotTitle(latest)}</strong></> : `เลือกพืช แล้วบอกสภาพแปลง ${PLOT_STEPS.length} ข้อ แอปจะบอกว่าต้องแก้อะไรก่อนปลูก`}</p>
      <Link className={button.secondary} to={latest ? recommendLink(latest.id) : newPlotLink(null)}>ยังไม่รู้จะปลูกอะไร</Link>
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
      {!latest && <ImportLegacy />}
      <TodayWeather />
      <p className={s.latest}>ทุกคำแนะนำมีที่มาให้กดดู ถ้าไม่มีข้อมูล แอปจะบอกว่าไม่มี</p>
    </Page>
  );
}
