// ปฏิทินปลูก เริ่มจากเดือนนี้แล้ววนครบ 12 เดือน เดือนปลูกอ่านจากข้อมูลพืชเท่านั้น
import { Link } from "react-router";
import { climateFile, conflicts, cropById, crops } from "../../data/index.ts";
import { MONTH_FULL_NAMES, cropsByMonth, cropsWithoutMonths, maxMonthlyRain, monthClimate } from "../../domain/calendar-logic.ts";
import type { Crop } from "../../domain/types.ts";
import { isDisputedMonth } from "../../domain/verdict.ts";
import { Page } from "../../ui/parts.tsx";
import { planLink } from "../links.ts";
import s from "./calendar.module.css";

function CropLink({ crop, note }: { crop: Crop; note?: string }) {
  return <li><Link to={planLink(crop.id, null, "calendar")}>{crop.nameTh}{note && <span>{note}</span>}</Link></li>;
}

export function CalendarPage() {
  const thisMonth = new Date().getMonth() + 1;
  const all = cropsByMonth(crops);
  const months = [...all.slice(thisMonth - 1), ...all.slice(0, thisMonth - 1)];
  const rainMax = maxMonthlyRain(climateFile) ?? 1;
  return (
    <Page title="เดือนไหนปลูกอะไร" nav>
      <p>แตะชื่อพืชเพื่อดูแผนปลูก</p>
      <ol className={s.months}>
        {months.map(({ month, crops: list }) => {
          const { tempC, rainMm } = monthClimate(climateFile, month);
          const disputed = conflicts.filter((conflict) => isDisputedMonth(conflict, month)).map((conflict) => cropById(conflict.cropId)!);
          return (
            <li key={month} aria-current={month === thisMonth ? "date" : undefined}>
              <h2>{MONTH_FULL_NAMES[month - 1]}{month === thisMonth && <small>เดือนนี้</small>}</h2>
              <p>{tempC !== null && `${tempC.toFixed(1)} องศา`} {rainMm !== null && `ฝน ${rainMm} มม.`}</p>
              {rainMm !== null && <div className={s.rain} aria-hidden="true"><i style={{ width: `${Math.round((rainMm / rainMax) * 100)}%` }} /></div>}
              {list.length + disputed.length === 0 ? <p>ไม่มีพืชในแอปที่เริ่มปลูกเดือนนี้</p> : (
                <ul>
                  {list.map((crop) => <CropLink key={crop.id} crop={crop} />)}
                  {disputed.map((crop) => <CropLink key={crop.id} crop={crop} note="แหล่งข้อมูลแนะนำไม่ตรงกัน" />)}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
      <h2>ยังไม่มีข้อมูลเดือนปลูก</h2>
      <p>แอปยังไม่มีแหล่งอ้างอิงเดือนปลูกของพืชเหล่านี้ ควรถามเกษตรอำเภอแม่ทะก่อน</p>
      <ul className={s.none}>{cropsWithoutMonths(crops).map((crop) => <CropLink key={crop.id} crop={crop} />)}</ul>
      <p>อุณหภูมิและฝนเฉลี่ยของแม่ทะ ปี 2559–2568 จาก Open-Meteo</p>
    </Page>
  );
}
