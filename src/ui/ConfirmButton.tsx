// ปุ่มลบ 2 ขั้น กันกดพลาด โฟกัสไปที่ปุ่ม "ไม่ลบ" ก่อนเสมอ
import { useState } from "react";
import { button } from "./parts.tsx";
import s from "./parts.module.css";

export function ConfirmButton({ label, question, yes, onYes }: { label: string; question: string; yes: string; onYes: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className={`${button.secondary} ${s.danger}`} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <div className={`${s.notice} ${s.warn}`} role="alertdialog" aria-label={question}>
      <strong>{question}</strong>
      <button type="button" className={button.secondary} autoFocus onClick={() => setAsking(false)}>ไม่ลบ เก็บไว้</button>
      <button type="button" className={`${button.primary} ${s.dangerFill}`} onClick={() => { setAsking(false); onYes(); }}>{yes}</button>
    </div>
  );
}
