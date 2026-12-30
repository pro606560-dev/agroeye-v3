// ปุ่มอ่านค่าจากบอร์ดวัดดินผ่านสาย USB เบราว์เซอร์ที่ทำไม่ได้ (เช่น มือถือ) จะไม่เห็นปุ่ม และกรอกเองได้ตามเดิม
import { useEffect, useRef, useState } from "react";
import { READS_WANTED, SENSOR_FIELDS, SENSOR_KEYS } from "../../domain/sensor-line.ts";
import type { SensorReading } from "../../domain/types.ts";
import { Notice, button } from "../../ui/parts.tsx";
import { canReadSensor, readSensor } from "./sensor-port.ts";
import s from "./plot.module.css";

const dateText = (iso: string) => new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });

export function SensorValues({ reading }: { reading: SensorReading }) {
  const { values } = reading;
  return (
    <>
      <p>วัดเมื่อ {dateText(reading.readAt)} ค่ากลางจากการอ่าน {READS_WANTED} ครั้ง</p>
      <dl className={s.sensor}>
        {SENSOR_KEYS.map((key) => {
          const item = values[key];
          if (!item) return null;
          return (
            <div key={key}>
              <dt>{SENSOR_FIELDS[key].label}</dt>
              <dd><strong>{item.value}</strong> {SENSOR_FIELDS[key].unit}{item.min !== item.max && <span> อ่านได้ {item.min} ถึง {item.max}</span>}</dd>
            </div>
          );
        })}
      </dl>
      {(values.N || values.P || values.K) && <p>N P K จากเครื่องนี้เป็นค่าประมาณ แอปไม่ใช้คำนวณปุ๋ย ต้องใช้ผลจากห้องแล็บ</p>}
    </>
  );
}

export function SensorReader({ reading, onRead, onUsePh }: { reading: SensorReading | null; onRead: (reading: SensorReading) => void; onUsePh: (ph: number) => void }) {
  const [count, setCount] = useState<number | null>(null); // null = ไม่ได้กำลังอ่าน
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const start = async () => {
    abort.current = new AbortController();
    const { signal } = abort.current;
    setError(null);
    setCount(0);
    const result = await readSensor(setCount, signal);
    if (signal.aborted) return;
    setCount(null);
    if (!result) return;
    if ("error" in result) setError(result.error);
    else onRead(result.reading);
  };

  if (!canReadSensor() && !reading) return null;
  const ph = reading?.values.PH;
  return (
    <section>
      {canReadSensor() && (
        <button type="button" className={button.secondary} disabled={count !== null} onClick={() => void start()}>
          {count === null ? "อ่านจากเครื่องวัด (สาย USB)" : `กำลังอ่าน ${count} จาก ${READS_WANTED}`}
        </button>
      )}
      <div role="status">{error && <Notice kind="warn">{error}</Notice>}</div>
      {reading && (
        <>
          {ph
            ? <button type="button" className={button.secondary} onClick={() => onUsePh(ph.value)}>ใช้ค่า pH {ph.value.toFixed(1)}</button>
            : <p>เครื่องวัดไม่ได้ส่งค่า pH ให้กรอกจากชุดตรวจดิน</p>}
          <SensorValues reading={reading} />
        </>
      )}
    </section>
  );
}
