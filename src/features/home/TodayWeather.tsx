// อากาศวันนี้ แสดงอย่างเดียว ไม่มีผลกับคะแนน ไม่มีเน็ตก็ไม่แสดง
import { useEffect, useState } from "react";
import { type TodayWeather as Today, getToday } from "../../data/forecast.ts";
import s from "./Home.module.css";

export function TodayWeather() {
  const [today, setToday] = useState<Today | null>(null);
  useEffect(() => {
    let open = true;
    void getToday().then((result) => { if (open) setToday(result); });
    return () => { open = false; };
  }, []);
  if (!today) return null;
  const temp = today.minC !== null && today.maxC !== null ? `${Math.round(today.minC)}–${Math.round(today.maxC)} องศา`
    : today.tempC !== null ? `${Math.round(today.tempC)} องศา` : null;
  return (
    <section className={s.weather}>
      <h2>อากาศวันนี้ที่แม่ทะ</h2>
      <p>{[temp, today.rainChance === null ? null : `โอกาสฝน ${Math.round(today.rainChance)}%`].filter(Boolean).join(" ")}</p>
      <p className={s.latest}>พยากรณ์จาก Open-Meteo{today.updatedAt && ` เวลา ${today.updatedAt} น.`}</p>
    </section>
  );
}
