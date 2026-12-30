// แผนปลูก: บนสุดคือคำตัดสินกับสิ่งที่ต้องแก้ ด้านล่างแบ่งแท็บ ผลเทียบ / ปุ๋ย / ขั้นตอน / ปัญหา
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { climate, conflicts, cropById, guideByCropId, guideOrEmpty } from "../../data/index.ts";
import { NO_FIX_TEXT } from "../../domain/crop-logic.ts";
import { TOP_FIX_COUNT, buildPlan, planSpeech } from "../../domain/plan-logic.ts";
import type { VerdictStatus } from "../../domain/verdict.ts";
import { Ground } from "../../ui/Ground.tsx";
import { Notice, Page, SourcedList, SpeakButton, button } from "../../ui/parts.tsx";
import { editPlotLink, newPlotLink, planBackLink, planLink } from "../links.ts";
import { PlotFacts, PlotPicker, UnsavedNotice, plotTitle } from "../plot/PlotParts.tsx";
import { usePlot } from "../plot/usePlot.ts";
import { BothSources } from "./BothSources.tsx";
import { FertilizerTab } from "./FertilizerTab.tsx";
import s from "./plan.module.css";
import { ProblemsTab, SoilTab, StepsTab } from "./tabs.tsx";

const TONES: Record<VerdictStatus, string> = { ready: s.ready!, wait: s.wait!, fix: s.fix!, unsuited: s.fix!, incomplete: s.incomplete! };
const TABS = [["soil", "ผลเทียบ"], ["fertilizer", "ปุ๋ย"], ["steps", "ขั้นตอน"], ["problems", "ปัญหา"]] as const;
type TabId = (typeof TABS)[number][0];

export function PlanPage() {
  const { cropId = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>("soil");
  const { saved, record, plot, isUnsaved, key: plotKey, from } = usePlot();

  const crop = cropById(cropId);
  if (!crop) return <Navigate to="/" replace />;
  if (!plot) return <Navigate to={newPlotLink(crop.id)} replace />;
  const guide = guideOrEmpty(crop.id);
  const hasGuide = guideByCropId(crop.id) !== null;

  const plan = buildPlan(plot, crop, guide, climate, conflicts);
  const topFixes = plan.fixGroups.slice(0, TOP_FIX_COUNT);
  const hidden = plan.fixGroups.length - topFixes.length;
  // ต้องแก้ก่อน: วิธีแก้มาก่อนเรื่องเดือนที่แหล่งข้อมูลไม่ตรงกัน
  const isFix = plan.verdict.status === "fix";
  const fixes = topFixes.length > 0 && (
    <section>
      <h2>{isFix ? "แก้อย่างไร" : "ข้อที่ควรดูแล"}</h2>
      <ol className={s.fixes}>
        {topFixes.map((group) => (
          <li key={group.key}>
            <h3>{group.label}</h3>
            {group.fixes.length > 0 ? <SourcedList items={group.fixes} /> : <p>{NO_FIX_TEXT}</p>}
          </li>
        ))}
      </ol>
      {hidden > 0 && <p>ยังมีอีก {hidden} ข้อในแท็บ “ผลเทียบ”</p>}
    </section>
  );

  return (
    <Page title={`แผนปลูก${crop.nameTh}`} back={planBackLink(plotKey, from)} backState={{ plot }}
      picture={<Ground cropId={crop.id} cropName={crop.nameTh} texture={plot.texture} drainage={plot.drainage} light={plot.light} />}>
      {isUnsaved && <UnsavedNotice />}
      {!hasGuide && <Notice title="พืชนี้ยังไม่มีคู่มือเต็ม">แอปเทียบแปลงให้ได้ แต่ยังไม่มีวิธีแก้และขั้นตอนที่มีแหล่งอ้างอิง</Notice>}

      <section className={`${s.verdict} ${TONES[plan.verdict.status]}`}>
        <h2>{plan.headline}</h2>
        <p>{plan.detail}</p>
        {plan.gaps.map((gap) => <p key={gap.key}>{gap.text}</p>)}
      </section>
      {isFix && fixes}
      {plan.verdict.disputedMonth && <BothSources conflict={plan.verdict.disputedMonth} />}

      {!isFix && fixes}
      <SpeakButton label="ฟังสรุป" sentences={() => planSpeech(plan, crop, NO_FIX_TEXT)} />

      <section>
        <h2>{record ? plotTitle(record) : "แปลงนี้"}</h2>
        <PlotPicker saved={saved} value={record} onPick={(id) => navigate(planLink(crop.id, id, from), { replace: true })} />
        <PlotFacts plot={plot} link={(step) => editPlotLink(plotKey, crop.id, step, from)} />
      </section>

      <div className={s.tabs} role="tablist" aria-label="รายละเอียดแผนปลูก"
        onKeyDown={(event) => {
          const move = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!move) return;
          const next = TABS[(TABS.findIndex(([id]) => id === tab) + move + TABS.length) % TABS.length]![0];
          setTab(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}>
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="tab-panel" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} className={s.panel}>
        {tab === "soil" && <SoilTab crop={crop} plan={plan} />}
        {tab === "fertilizer" && <FertilizerTab key={plotKey} guide={guide} record={record} month={plot.month} />}
        {tab === "steps" && <StepsTab crop={crop} guide={guide} plotId={record?.id ?? null} />}
        {tab === "problems" && <ProblemsTab crop={crop} guide={guide} />}
      </div>

      <Link className={button.secondary} to={newPlotLink(crop.id)}>เพิ่มแปลงใหม่</Link>
    </Page>
  );
}
