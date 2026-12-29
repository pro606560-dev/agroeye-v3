// แนะนำพืช: จัดกลุ่มตามคำตัดสินเดียวกับหน้าแผนปลูก กลุ่มพร้อมปลูกอยู่บนสุด
import { Link, Navigate, useNavigate } from "react-router";
import { CLIMATE_NOTE } from "../../data/climate.ts";
import { climate, conflicts, crops, guideByCropId, guideOrEmpty } from "../../data/index.ts";
import { buildPlan } from "../../domain/plan-logic.ts";
import { toSpokenThai } from "../../domain/speech-text.ts";
import { type VerdictStatus, groupCrops } from "../../domain/verdict.ts";
import { Notice, Page, SpeakButton } from "../../ui/parts.tsx";
import { editPlotLink, newPlotLink, planLink, recommendLink } from "../links.ts";
import { PlotFacts, PlotPicker, UnsavedNotice, plotTitle } from "../plot/PlotParts.tsx";
import { usePlot } from "../plot/usePlot.ts";
import s from "./recommend.module.css";

const GROUP_TITLES: Record<VerdictStatus, string> = {
  ready: "พร้อมปลูก", wait: "รอเดือนปลูก", fix: "ต้องแก้แปลงก่อน", unsuited: "อากาศที่นี่ไม่เหมาะ", incomplete: "ข้อมูลยังไม่ครบ",
};

export function RecommendPage() {
  const navigate = useNavigate();
  const { saved, record, plot, isUnsaved, key } = usePlot();
  if (!plot) return <Navigate to={newPlotLink(null)} replace />;

  const groups = groupCrops(plot, crops, climate, conflicts).map((group) => ({
    ...group,
    items: group.items.map(({ crop }) => ({ crop, plan: buildPlan(plot, crop, guideOrEmpty(crop.id), climate, conflicts) })),
  }));
  const ready = groups.find((group) => group.status === "ready");
  const speech = () => groups.filter((group) => group.status !== "incomplete")
    .flatMap((group) => [GROUP_TITLES[group.status], ...group.items.map((item) => item.crop.nameTh)]).map(toSpokenThai);
  return (
    <Page title="พืชที่เหมาะกับแปลง" nav>
      {isUnsaved && <UnsavedNotice />}
      <PlotPicker saved={saved} value={record} onPick={(id) => navigate(recommendLink(id), { replace: true })} />
      {!ready && <Notice title="ตอนนี้ยังไม่มีพืชที่พร้อมปลูก">ดูด้านล่างว่าต้องแก้อะไร รอเดือนไหน หรือต้องตอบข้อไหนเพิ่ม</Notice>}
      <SpeakButton label="ฟังรายชื่อพืช" sentences={speech} />
      {groups.map((group) => (
        <section key={group.status} className={s[group.status]}>
          <h2>{GROUP_TITLES[group.status]}</h2>
          <ul className={s.crops}>
            {group.items.map(({ crop, plan }) => (
              <li key={crop.id}>
                <Link to={planLink(crop.id, key, "recommend")} state={{ plot }}>
                  <strong>{crop.nameTh}</strong>
                  {guideByCropId(crop.id) && <span className={s.guide}>มีคู่มือ</span>}
                  <span className={s.detail}>{plan.detail}</span>
                  {plan.gaps.filter((gap) => gap.key === "plantingMonths").map((gap) => <span key={gap.key} className={s.detail}>{gap.text}</span>)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <h2>{record ? plotTitle(record) : "แปลงนี้"}</h2>
      <PlotFacts plot={plot} link={(step) => editPlotLink(key, null, step)} />
      <p>ในแต่ละกลุ่ม เรียงพืชตามคะแนนจากสูตร ไม่ได้ดูราคาขาย ต้นทุน หรือแหล่งรับซื้อ</p>
      <p>{CLIMATE_NOTE}</p>
    </Page>
  );
}
