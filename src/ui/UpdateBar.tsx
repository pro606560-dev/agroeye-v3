// ติดตั้ง service worker ให้ใช้ออฟไลน์ได้ และบอกเมื่อมีรุ่นใหม่ ไม่โหลดใหม่เองระหว่างที่ผู้ใช้กำลังกรอก
import { useRegisterSW } from "virtual:pwa-register/react";
import s from "./parts.module.css";

export function UpdateBar() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  const update = async () => {
    // อีกแท็บกดอัปเดตไปแล้ว ไม่มีรุ่นที่รออยู่ แค่โหลดหน้านี้ใหม่
    if (!(await navigator.serviceWorker.getRegistration())?.waiting) return window.location.reload();
    // หน้าที่เปิดครั้งแรกสุด workbox ไม่โหลดใหม่ให้ จึงโหลดเองเมื่อรุ่นใหม่เริ่มทำงาน
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    void updateServiceWorker(true);
  };
  return (
    <div role="status">
      {needRefresh && (
        <button type="button" className={s.update} onClick={() => void update()}>
          <strong>มีรุ่นใหม่ แตะเพื่ออัปเดต</strong> แปลงที่บันทึกไว้ยังอยู่ครบ
        </button>
      )}
    </div>
  );
}
