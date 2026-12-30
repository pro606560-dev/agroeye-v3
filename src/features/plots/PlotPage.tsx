// แปลงเดียว: ข้อมูลแปลง ทางไปแผนปลูก รอบปลูกที่จดไว้ และลบแปลง
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { cropById, guides } from "../../data/index.ts";
import { deleteSavedPlot, findSavedPlot } from "../../storage/plots-store.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { Notice, Page, button } from "../../ui/parts.tsx";
import { editPlotLink, planLink, recommendLink } from "../links.ts";
import { PlotFacts, plotTitle } from "../plot/PlotParts.tsx";
import { SensorValues } from "../plot/SensorReader.tsx";
import { Plantings } from "./Plantings.tsx";

export function PlotPage() {
  const { plotId = "" } = useParams();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const record = findSavedPlot(plotId);
  if (!record) return <Navigate to="/plots" replace />;
  const { plot } = record;
  const kit = ([["N", plot.nitrogen], ["P", plot.phosphorus], ["K", plot.potassium]] as const).filter(([, value]) => typeof value === "number");
  const remove = () => (deleteSavedPlot(record.id) ? navigate("/plots", { replace: true }) : setFailed(true));
  return (
    <Page title={plotTitle(record)} back="/plots">
      <PlotFacts plot={plot} link={(step) => editPlotLink(record.id, null, step, "plots")} />
      {kit.length > 0 && <p>ค่าจากชุดตรวจดินในแอปเดิม: {kit.map(([name, value]) => `${name} ${value}`).join(", ")} mg/kg เก็บไว้ดูเท่านั้น ไม่ใช้คำนวณปุ๋ย</p>}
      {plot.sensor && <><h2>ค่าจากเครื่องวัด</h2><SensorValues reading={plot.sensor} /></>}
      <Link className={button.secondary} to={editPlotLink(record.id, null, "name", "plots")}>แก้ชื่อแปลง</Link>
      <h2>วางแผนปลูกในแปลงนี้</h2>
      {guides.map((guide) => <Link key={guide.cropId} className={button.secondary} to={planLink(guide.cropId, record.id, "plots")}>{cropById(guide.cropId)!.nameTh}</Link>)}
      <Link className={button.primary} to={recommendLink(record.id)}>ดูพืชที่เหมาะกับแปลงนี้</Link>
      <Plantings plotId={record.id} />
      <h2>ลบแปลง</h2>
      {failed && <Notice kind="warn">ลบไม่ได้ เพราะเครื่องนี้เขียนข้อมูลไม่ได้ในตอนนี้</Notice>}
      <ConfirmButton label="ลบแปลงนี้" question="ลบแปลงนี้ ผลแล็บ และรอบปลูกทั้งหมดไหม ลบแล้วเอากลับมาไม่ได้" yes="ลบแปลงนี้" onYes={remove} />
    </Page>
  );
}
