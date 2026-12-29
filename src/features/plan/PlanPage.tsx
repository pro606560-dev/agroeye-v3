// แผนปลูก: บนสุดคือคำตัดสินกับสิ่งที่ต้องแก้ ด้านล่างแบ่งแท็บ ผลเทียบ / ปุ๋ย / ขั้นตอน / ปัญหา
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { climate, conflicts, cropById, guideByCropId } from "../../data/index.ts";
import { DRAINAGE_WORDS, LIGHT_WORDS, NO_DATA_TEXT } from "../../domain/crop-logic.ts";
import { TOP_FIX_COUNT, buildPlan, planSpeech } from "../../domain/plan-logic.ts";
import type { PlotStep } from "../../domain/plot-draft.ts";
import { MONTH_NAMES, TEXTURE_NAMES } from "../../domain/reasons.ts";
import type { Plot } from "../../domain/types.ts";
import type { VerdictStatus } from "../../domain/verdict.ts";
import { findSavedPlot, loadSavedPlots } from "../../storage/plots-store.ts";
import { Ground } from "../../ui/Ground.tsx";
import { Notice, Page, SourcedList, SpeakButton, button } from "../../ui/parts.tsx";
import { plotTitle } from "../home/Home.tsx";
import { editPlotLink, newPlotLink, planLink } from "../links.ts";
import { UNSAVED } from "../plot/PlotForm.tsx";
import { BothSources } from "./BothSources.tsx";
import { FertilizerTab } from "./FertilizerTab.tsx";
import { ProblemsTab, SoilTab, StepsTab } from "./tabs.tsx";
import s from "./plan.module.css";

const TONES: Record<VerdictStatus, string> = { ready: s.ready!, wait: s.wait!, fix: s.fix!, unsuited: s.fix!, incomplete: s.incomplete! };
const TABS = [["soil", "ผลเทียบ"], ["fertilizer", "ปุ๋ย"], ["steps", "ขั้นตอน"], ["problems", "ปัญหา"]] as const;
type TabId = (typeof TABS)[number][0];

function PlotFacts({ plot, link }: { plot: Plot; link: (step: PlotStep) => { to: string; state: unknown } }) {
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
          <Link {...link(step)} className={value ? undefined : s.unknown}>
            <span>{label}</span> <strong>{value ?? "ยังไม่รู้"}</strong><span className={s.edit}>แก้</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PlanPage() {
  const { cropId = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = useLocation().state as { plot?: Plot } | null;
  const [tab, setTab] = useState<TabId>("soil");

  const crop = cropById(cropId);
  const guide = guideByCropId(cropId);
  if (!crop || !guide) return <Navigate to="/" replace />;

  const saved = loadSavedPlots();
  const plotParam = params.get("plot");
  const unsaved = plotParam === UNSAVED ? state?.plot ?? null : null;
  const record = unsaved ? null : findSavedPlot(plotParam ?? "") ?? saved[0] ?? null;
  const plot = unsaved ?? record?.plot;
  if (!plot) return <Navigate to={newPlotLink(crop.id)} replace />;

  const plan = buildPlan(plot, crop, guide, climate, conflicts);
  const topFixes = plan.fixGroups.slice(0, TOP_FIX_COUNT);
  const hidden = plan.fixGroups.length - topFixes.length;
  const plotKey = record?.id ?? UNSAVED;

  return (
    <Page title={`แผนปลูก${crop.nameTh}`} back="/"
      picture={<Ground cropId={crop.id} cropName={crop.nameTh} texture={plot.texture} drainage={plot.drainage} light={plot.light} />}>
      {unsaved && <Notice kind="warn" title="ยังไม่ได้บันทึกแปลงนี้">เครื่องนี้เก็บข้อมูลไม่ได้ แผนจะหายเมื่อปิดหน้า</Notice>}

      <section className={`${s.verdict} ${TONES[plan.verdict.status]}`}>
        <h2>{plan.headline}</h2>
        <p>{plan.detail}</p>
      </section>
      {plan.verdict.disputedMonth && <BothSources conflict={plan.verdict.disputedMonth} />}

      {topFixes.length > 0 && (
        <section>
          <h2>{plan.verdict.status === "fix" ? "แก้อย่างไร" : "ข้อที่ควรดูแล"}</h2>
          <ol className={s.fixes}>
            {topFixes.map((group) => (
              <li key={group.key}>
                <h3>{group.label}</h3>
                {group.fixes.length > 0 ? <SourcedList items={group.fixes} /> : <p>{NO_DATA_TEXT}</p>}
              </li>
            ))}
          </ol>
          {hidden > 0 && <p>ยังมีอีก {hidden} ข้อในแท็บ “ผลเทียบ”</p>}
        </section>
      )}
      <SpeakButton label="ฟังสรุป" sentences={() => planSpeech(plan, crop, NO_DATA_TEXT)} />

      <section>
        <h2>{record ? plotTitle(record) : "แปลงนี้"}</h2>
        {saved.length > 1 && record && (
          <label className={s.pick}>เทียบกับแปลง
            <select value={record.id} onChange={(e) => navigate(planLink(crop.id, e.target.value), { replace: true })}>
              {saved.map((item) => <option key={item.id} value={item.id}>{plotTitle(item)}</option>)}
            </select>
          </label>
        )}
        <PlotFacts plot={plot} link={(step) => ({ to: editPlotLink(plotKey, crop.id, step), state: { plot } })} />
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
        {tab === "steps" && <StepsTab crop={crop} guide={guide} />}
        {tab === "problems" && <ProblemsTab crop={crop} guide={guide} />}
      </div>

      <Link className={button.secondary} to={newPlotLink(crop.id)}>เพิ่มแปลงใหม่</Link>
    </Page>
  );
}
