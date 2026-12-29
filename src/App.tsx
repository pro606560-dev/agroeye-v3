import { cropById, guides } from "./data/index.ts";

// หน้าชั่วคราวของจุดตรวจ A มีไว้ยืนยันว่า build แล้วแกนกับข้อมูลโหลดได้ หน้าจอจริงเริ่มทำในจุดตรวจ B
export function App() {
  return (
    <main style={{ maxWidth: "var(--page-width)", margin: "0 auto", padding: "var(--space-4) var(--space-3)" }}>
      <h1>AgroEye 3.0</h1>
      <p>กำลังสร้างหน้าจอใหม่ ข้อมูลที่พร้อมแล้ว:</p>
      <ul>
        {guides.map((guide) => (
          <li key={guide.cropId}>คู่มือ{cropById(guide.cropId)?.nameTh}</li>
        ))}
      </ul>
    </main>
  );
}
