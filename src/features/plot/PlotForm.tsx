// กรอกแปลง หน้าละ 1 คำถาม ใช้ทั้งเพิ่มแปลงใหม่ (5 คำถาม) และแก้คำตอบทีละข้อ
// ขั้นอยู่ใน URL (?step=) ปุ่มย้อนกลับของโทรศัพท์จึงถอยทีละคำถาม
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { climate, cropById, crops } from "../../data/index.ts";
import { LAB_HINT } from "../../domain/crop-logic.ts";
import { PH_NORMAL_MAX, PH_NORMAL_MIN, PH_SLIDER_MAX, PH_SLIDER_MIN } from "../../domain/config.ts";
import { PLOT_STEPS, type PlotDraft, type PlotStep, UNKNOWN, buildPlot, createDraft, draftFromPlot, phError, phWord, stepError } from "../../domain/plot-draft.ts";
import { MONTH_NAMES, TEXTURE_NAMES } from "../../domain/reasons.ts";
import { splitRecommendations } from "../../domain/result-logic.ts";
import { rankCrops } from "../../domain/scoring.ts";
import { agreedTexture, soilTestResults } from "../../domain/soil-test.ts";
import type { Plot } from "../../domain/types.ts";
import { parseDecimal } from "../../domain/util.ts";
import { correctLatestRound, findSavedPlot, makeRound, saveRound } from "../../storage/plots-store.ts";
import { readStorage, removeStorage, writeStorage } from "../../storage/storage.ts";
import { Notice, Page, button } from "../../ui/parts.tsx";
import { NEW_PLOT, UNSAVED, afterEditLink, editPlotLink, newPlotLink, readFrom } from "../links.ts";
import { Choice } from "./Choice.tsx";
import { SensorReader } from "./SensorReader.tsx";
import { SoilTest } from "./SoilTest.tsx";
import s from "./plot.module.css";

const HISTORY_WAIT_MS = 1000;
const DRAFT_KEY = "draft"; // คำตอบที่กรอกค้างไว้ เผื่อปิดแอปกลางทาง

const TITLES: Record<PlotStep | "soil-test", string> = {
  soil: "ดินในแปลงเป็นแบบไหน",
  "soil-test": "ช่วยดูว่าเป็นดินอะไร",
  ph: "ดินเปรี้ยวแค่ไหน",
  water: "ฝนตกหนักแล้ว น้ำขังนานไหม",
  month: "จะปลูกเดือนไหน",
  light: "แปลงได้แดดแบบไหน",
  name: "ชื่อแปลง",
};

type StepProps = { draft: PlotDraft; change: (part: Partial<PlotDraft>) => void };

function SoilStep({ draft, change, openTest }: StepProps & { openTest: () => void }) {
  const results = soilTestResults(draft);
  const tested = results.some((result) => result !== null);
  const agreed = agreedTexture(results);
  return (
    <>
      {tested && (agreed
        ? <Notice kind="ok" title={`น่าจะเป็น${TEXTURE_NAMES[agreed]}`}>{results.filter((r) => r === agreed).length} วิธีได้ผลตรงกัน</Notice>
        : <Notice kind="warn" title="ยังไม่แน่ใจ">ยังไม่มี 2 วิธีที่ได้ผลตรงกัน ให้เลือกรูปที่ใกล้ที่สุด</Notice>)}
      <fieldset className={s.group}>
        <legend className={s.hidden}>{TITLES.soil}</legend>
        <Choice name="soil" picture="soil-heavy" title={TEXTURE_NAMES.heavy} hint="เนื้อแน่น แตกเป็นร่อง" checked={draft.texture === "heavy"} onPick={() => change({ texture: "heavy" })} />
        <Choice name="soil" picture="soil-medium" title={TEXTURE_NAMES.medium} hint="เป็นก้อนเล็ก ร่วนซุย" checked={draft.texture === "medium"} onPick={() => change({ texture: "medium" })} />
        <Choice name="soil" picture="soil-light" title={TEXTURE_NAMES.light} hint="เม็ดละเอียด หลุดจากมือง่าย" checked={draft.texture === "light"} onPick={() => change({ texture: "light" })} />
        <Choice name="soil" title="ไม่ทราบ" checked={draft.texture === UNKNOWN} onPick={() => change({ texture: UNKNOWN })} />
      </fieldset>
      <button type="button" className={button.secondary} onClick={openTest}>ไม่แน่ใจ ช่วยดูให้หน่อย</button>
    </>
  );
}

function PhStep({ draft, change }: StepProps) {
  const value = phError(draft.phText) === null ? parseDecimal(draft.phText) : null;
  return (
    <>
      <label className={s.field}>ค่า pH จากเครื่องวัดหรือชุดตรวจดิน
        <input className={s.ph} inputMode="decimal" autoComplete="off" value={draft.phText}
          onChange={(e) => change({ phText: e.target.value, phUnknown: false })} /></label>
      <output className={s.phWord}>{value === null ? "" : phWord(value)}</output>
      <input className={s.slider} type="range" aria-label="เลื่อนเพื่อเลือกค่า pH" min={PH_SLIDER_MIN} max={PH_SLIDER_MAX} step="0.1"
        value={value ?? 7} onChange={(e) => change({ phText: Number(e.target.value).toFixed(1), phUnknown: false })} />
      <div className={s.scale} aria-hidden="true"><span>เปรี้ยว</span><span>ด่าง</span></div>
      <p>ปกติคือ {PH_NORMAL_MIN}–{PH_NORMAL_MAX}</p>
      <SensorReader reading={draft.sensor ?? null} onRead={(sensor) => change({ sensor })}
        onUsePh={(ph) => change({ phText: ph.toFixed(1), phUnknown: false })} />
      <Choice name="ph" title="ไม่ทราบ ยังไม่ได้วัด" checked={draft.phUnknown} onPick={() => change({ phText: "", phUnknown: true })} />
      <div role="status">{draft.phUnknown && <p>{LAB_HINT}</p>}</div>
    </>
  );
}

function WaterStep({ draft, change }: StepProps) {
  return (
    <fieldset className={s.group}>
      <legend className={s.hidden}>{TITLES.water}</legend>
      <Choice name="water" picture="water-poor" title="น้ำขังนาน" checked={draft.drainage === "poor"} onPick={() => change({ drainage: "poor" })} />
      <Choice name="water" picture="water-good" title="น้ำไม่ขัง" checked={draft.drainage === "good"} onPick={() => change({ drainage: "good" })} />
      <Choice name="water" picture="unknown" title="ไม่ทราบ" checked={draft.drainage === UNKNOWN} onPick={() => change({ drainage: UNKNOWN })} />
    </fieldset>
  );
}

function NameField({ draft, change }: StepProps) {
  return (
    <label className={s.field}>ชื่อแปลง (ไม่ใส่ก็ได้)
      <input maxLength={40} autoComplete="off" value={draft.nameText} onChange={(e) => change({ nameText: e.target.value })} />
      <span className={s.hint}>เช่น แปลงหลังบ้าน ใช้ชื่อแปลงแทนชื่อคน</span></label>
  );
}

function MonthStep({ draft, change }: StepProps) {
  const thisMonth = new Date().getMonth() + 1;
  return (
    <fieldset className={s.group}>
      <legend className={s.hidden}>{TITLES.month}</legend>
      <div className={s.months}>
        {MONTH_NAMES.map((name, index) => (
          <label key={name}>
            <input type="radio" name="month" checked={draft.month === index + 1} onChange={() => change({ month: index + 1 })} />
            <span>{name}{index + 1 === thisMonth && <small>เดือนนี้</small>}</span>
          </label>
        ))}
      </div>
      <Choice name="month" title="ยังไม่รู้เดือน" checked={draft.month === UNKNOWN} onPick={() => change({ month: UNKNOWN })} />
    </fieldset>
  );
}

function LightStep({ draft, change }: StepProps) {
  return (
    <fieldset className={s.group}>
      <legend className={s.hidden}>{TITLES.light}</legend>
      <Choice name="light" picture="light-sun" title="แดดจัด" checked={draft.light === "full-sun"} onPick={() => change({ light: "full-sun" })} />
      <Choice name="light" picture="light-shade" title="ร่มรำไร" checked={draft.light === "shade"} onPick={() => change({ light: "shade" })} />
      <Choice name="light" picture="unknown" title="ไม่ทราบ" checked={draft.light === UNKNOWN} onPick={() => change({ light: UNKNOWN })} />
    </fieldset>
  );
}

export function PlotForm() {
  const { plotId = NEW_PLOT } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { plot?: Plot; depth?: number } | null;
  const unsavedPlot = state?.plot ?? null;
  const depth = state?.depth ?? 0; // หน้านี้อยู่ห่างจากหน้าแรกของฟอร์มกี่ครั้งย้อนกลับ
  const finished = useRef(false);
  const isNew = plotId === NEW_PLOT;
  const [previous] = useState<Plot | null>(() => (isNew ? null : plotId === UNSAVED ? unsavedPlot : findSavedPlot(plotId)?.plot ?? null));
  const [draft, setDraft] = useState<PlotDraft>(() => (previous ? draftFromPlot(previous) : { ...createDraft(), ...readStorage<Partial<PlotDraft>>(DRAFT_KEY, {}) }));
  const [error, setError] = useState<string | null>(null);

  const cropParam = params.get("crop") ?? "";
  const cropId = cropById(cropParam)?.id ?? null; // null = ยังไม่ได้เลือกพืช
  const from = readFrom(params.get("from"));
  const stepParam = params.get("step") ?? "soil";
  const step = (stepParam in TITLES ? stepParam : "soil") as PlotStep | "soil-test";
  const index = PLOT_STEPS.indexOf(step as PlotStep);

  const leftStep = useRef<string | null>(null);
  useEffect(() => { leftStep.current = null; }, [step]);
  useEffect(() => {
    // ย้อนกลับก่อนหน้าใหม่ทันขึ้น step ไม่เปลี่ยน ต้องปลดล็อกปุ่มเอง
    const unlock = () => { leftStep.current = null; };
    window.addEventListener("popstate", unlock);
    return () => window.removeEventListener("popstate", unlock);
  }, []);

  if (!isNew && !previous) return <Navigate to="/" replace />;
  // เปิดข้ามขั้นมาโดยยังไม่ได้ตอบข้อก่อนหน้า ให้กลับไปข้อแรกที่ยังไม่ได้ตอบ
  const firstMissing = isNew ? PLOT_STEPS.slice(0, Math.max(index, 0)).find((item) => stepError(draft, item)) : undefined;
  if (firstMissing) return <Navigate to={newPlotLink(cropId, firstMissing)} replace state={state} />;

  const change = (part: Partial<PlotDraft>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    setError(null);
    if (isNew) writeStorage(DRAFT_KEY, next);
  };
  const nextState = { plot: previous, depth: depth + 1 };
  const goTo = (next: PlotStep | "soil-test") => {
    if (leftStep.current === step) return; // แตะซ้ำก่อนหน้าใหม่ขึ้น ต้องไม่นับเป็นสองขั้น
    leftStep.current = step;
    setError(null);
    navigate(isNew ? newPlotLink(cropId, next) : editPlotLink(plotId, cropId, next, from), { state: nextState });
  };

  const finish = () => {
    if (finished.current) return; // แตะซ้ำระหว่างย้อนประวัติ ต้องไม่บันทึกสองแปลง
    finished.current = true;
    const plot = buildPlot(draft, previous);
    const recommended = splitRecommendations(rankCrops(plot, crops, climate)).recommended;
    const round = makeRound(plot, draft, recommended, true);
    const savedId = isNew || plotId === UNSAVED ? saveRound(null, round) : correctLatestRound(plotId, round) ? plotId : null;
    if (isNew) removeStorage(DRAFT_KEY);
    // เครื่องเก็บข้อมูลไม่ได้ ก็ยังดูแผนได้ แค่หายเมื่อปิดหน้า
    const leave = () => {
      // ไม่มีหน้าก่อนฟอร์ม (เปิดลิงก์ตรง) ให้หน้าแรกอยู่ข้างหลังแทน กดย้อนกลับจึงไม่ออกจากแอป
      const opened = (window.history.state as { idx?: number } | null)?.idx === 0;
      if (opened) navigate("/", { replace: true });
      navigate(afterEditLink(savedId ?? UNSAVED, cropId, from), { replace: !opened, state: savedId ? null : { plot } });
    };
    // ถอยไปหน้าแรกของฟอร์มก่อน แล้วแทนที่ด้วยผลลัพธ์ กดย้อนกลับครั้งเดียวจึงถึงหน้าก่อนเริ่มฟอร์ม
    if (depth === 0) return leave();
    const go = () => {
      window.removeEventListener("popstate", go);
      window.clearTimeout(timer);
      leave();
    };
    // เบราว์เซอร์เก็บประวัติราว 50 หน้า ถ้าถอยไม่ถึงจะไม่มี popstate ให้ไปหน้าผลเลย
    const timer = window.setTimeout(go, HISTORY_WAIT_MS);
    window.addEventListener("popstate", go);
    navigate(-depth);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = stepError(draft, step as PlotStep);
    if (problem) return setError(problem);
    const next = PLOT_STEPS[index + 1];
    if (isNew && index >= 0 && next) goTo(next);
    else finish();
  };

  if (step === "soil-test") {
    return (
      <Page title={TITLES["soil-test"]} back={isNew ? newPlotLink(cropId) : editPlotLink(plotId, cropId, "soil", from)} backState={nextState}>
        <SoilTest draft={draft} change={change} onDone={() => {
          const agreed = agreedTexture(soilTestResults(draft));
          if (agreed) change({ texture: agreed });
          goTo("soil");
        }} />
      </Page>
    );
  }

  const back = !isNew ? afterEditLink(plotId, cropId, from) : index > 0 ? newPlotLink(cropId, PLOT_STEPS[index - 1]) : "/";
  const props = { draft, change };
  const isLast = !isNew || index === PLOT_STEPS.length - 1;
  return (
    <Page key={step} title={TITLES[step]} back={back} backState={nextState}>
      {isNew && index >= 0 && (
        <div className={s.progress}>
          <span>ข้อ {index + 1} จาก {PLOT_STEPS.length}</span>
          <progress max={PLOT_STEPS.length} value={index + 1} aria-hidden="true" />
        </div>
      )}
      <form onSubmit={submit} noValidate>
        {step === "soil" && <SoilStep {...props} openTest={() => goTo("soil-test")} />}
        {step === "ph" && <PhStep {...props} />}
        {step === "water" && <WaterStep {...props} />}
        {step === "month" && <MonthStep {...props} />}
        {step === "light" && <LightStep {...props} />}
        {isNew && isLast && <NameField {...props} />}
        {step === "name" && <NameField {...props} />}
        <div role="alert">{error && <Notice kind="warn">{error}</Notice>}</div>
        <button type="submit" className={button.primary}>{!isNew ? "บันทึกคำตอบ" : isLast ? (cropId ? "ดูแผนปลูก" : "ดูพืชที่เหมาะ") : "ถัดไป"}</button>
      </form>
    </Page>
  );
}
