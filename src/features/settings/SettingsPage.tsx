import { type ReactNode, useState } from "react";
import { sources } from "../../data/index.ts";
import { APP_VERSION } from "../../domain/config.ts";
import { clearSavedPlots, loadSavedPlots } from "../../storage/plots-store.ts";
import { type SpeechRate, type TextSize, saveSoundOn, saveSpeechRate, saveTextSize, soundOn, speechRate, textSize } from "../../storage/prefs.ts";
import { removeStorage } from "../../storage/storage.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { Notice, Page, SpeakButton } from "../../ui/parts.tsx";
import { useHasThaiVoice } from "../../ui/speech.ts";
import { Choice } from "../plot/Choice.tsx";
import { ImportLegacy } from "../plot/PlotParts.tsx";
import form from "../plot/plot.module.css";

function Group<T extends string>({ name, legend, options, value, onPick }: { name: string; legend: ReactNode; options: [T, string][]; value: T; onPick: (value: T) => void }) {
  return (
    <fieldset className={form.group}>
      <legend>{legend}</legend>
      {options.map(([key, label]) => <Choice key={key} name={name} title={label} checked={value === key} onPick={() => onPick(key)} />)}
    </fieldset>
  );
}

export function SettingsPage() {
  const hasVoice = useHasThaiVoice();
  const [size, setSize] = useState(textSize);
  const [sound, setSound] = useState(soundOn);
  const [rate, setRate] = useState(speechRate);
  const [count, setCount] = useState(() => loadSavedPlots().length);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const clear = () => {
    const ok = clearSavedPlots() && removeStorage("draft");
    setCount(loadSavedPlots().length);
    setMessage(ok ? { ok, text: "ลบแปลงทั้งหมดในรุ่นนี้แล้ว" } : { ok, text: "ลบไม่ได้ เพราะเครื่องนี้เขียนข้อมูลไม่ได้ในตอนนี้" });
  };
  return (
    <Page title="ตั้งค่า" nav>
      <Group<TextSize> name="size" legend="ขนาดตัวอักษร" options={[["normal", "ปกติ"], ["large", "ใหญ่"], ["xlarge", "ใหญ่มาก"]]} value={size}
        onPick={(value) => { saveTextSize(value); setSize(value); }} />

      <h2>เสียงอ่าน</h2>
      {hasVoice ? (
        <>
          <Group name="sound" legend="ปุ่มฟังในแอป" options={[["on", "เปิด"], ["off", "ปิด"]]} value={sound ? "on" : "off"}
            onPick={(value) => { saveSoundOn(value === "on"); setSound(value === "on"); }} />
          {sound && <Group<SpeechRate> name="rate" legend="ความเร็ว" options={[["normal", "ปกติ"], ["slow", "ช้า"]]} value={rate}
            onPick={(value) => { saveSpeechRate(value); setRate(value); }} />}
          <SpeakButton label="ลองฟังเสียง" sentences={() => ["สวัสดี นี่คือเสียงอ่านของแอป"]} />
        </>
      ) : <p>เครื่องนี้ไม่มีเสียงอ่านภาษาไทย จึงไม่มีปุ่มฟัง ติดตั้งได้ในการตั้งค่าของมือถือ หัวข้อ “แปลงข้อความเป็นเสียง” แล้วเปิดแอปใหม่</p>}

      <h2>แปลงที่บันทึกไว้</h2>
      <p>มี {count} แปลง เก็บในเครื่องนี้เท่านั้น ไม่ได้ส่งไปที่อื่น ถ้าล้างข้อมูลเบราว์เซอร์ แปลงจะหายไปด้วย</p>
      <ImportLegacy onDone={() => setCount(loadSavedPlots().length)} />
      <div role="status">{message && <Notice kind={message.ok ? "ok" : "warn"}>{message.text}</Notice>}</div>
      {count > 0 && <ConfirmButton label="ลบแปลงทั้งหมด" question={`ลบทั้ง ${count} แปลงไหม ลบแล้วเอากลับมาไม่ได้`} yes={`ลบทั้ง ${count} แปลง`} onYes={clear} />}

      <h2>เกี่ยวกับแอป</h2>
      <p>AgroEye {APP_VERSION} คู่มือปลูกพืชสำหรับอำเภอแม่ทะ จังหวัดลำปาง ผลมาจากสูตรที่ตรวจตามได้ ไม่ได้ใช้ AI เลือกพืช</p>
      <details className={form.more}>
        <summary>แหล่งข้อมูลทั้งหมด {sources.size} แหล่ง</summary>
        <ol className={form.sources}>
          {[...sources].map(([code, info]) => (
            <li key={code}>{info.title}{info.url && <a href={info.url} target="_blank" rel="noreferrer">เปิดต้นฉบับ</a>}</li>
          ))}
        </ol>
      </details>
    </Page>
  );
}
