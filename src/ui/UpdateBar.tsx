// ติดตั้ง service worker ให้ใช้ออฟไลน์ได้ และบอกเมื่อมีรุ่นใหม่ ไม่โหลดใหม่เองระหว่างที่ผู้ใช้กำลังกรอก
import { useRegisterSW } from "virtual:pwa-register/react";
import s from "./parts.module.css";

export function UpdateBar() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  return (
    <div role="status">
      {needRefresh && (
        <button type="button" className={s.update} onClick={() => void updateServiceWorker(true)}>
          <strong>มีรุ่นใหม่ แตะเพื่ออัปเดต</strong> แปลงที่บันทึกไว้ยังอยู่ครบ
        </button>
      )}
    </div>
  );
}
