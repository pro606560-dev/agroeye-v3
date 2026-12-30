// ภาพหน้าตัดดิน: วาดจากคำตอบของแปลงจริง (เนื้อดิน น้ำขัง แดด) กับพืชที่เลือก
import type { PlotDrainage, PlotLight, Texture } from "../domain/types.ts";
import s from "./Ground.module.css";

// จุด (0,0) คือผิวดิน ใบอยู่ด้านบน รากอยู่ด้านล่าง
export function CropDrawing({ cropId, root = "#F3E7CF" }: { cropId: string; root?: string }) {
  if (cropId === "cassava") return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 4 V-30 M0 -30 L-14 -46 M0 -30 L13 -48" stroke="#B98A5A" strokeWidth="4" />
      {[[-14, -46], [13, -48], [0, -34]].map(([x, y]) => (
        <path key={x} d={`M${x} ${y} l-13 3 M${x} ${y} l-10 -9 M${x} ${y} l0 -14 M${x} ${y} l10 -9 M${x} ${y} l13 3`} stroke="#8DBB62" strokeWidth="5" />
      ))}
      <path d="M-3 5 C-16 8 -24 14 -30 24 M0 5 C0 14 -2 22 -4 32 M3 5 C15 8 22 13 28 22" stroke={root} strokeWidth="9" />
    </g>
  );
  if (cropId === "maize") return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 2 V-58" stroke="#A9CB72" strokeWidth="4" />
      <path d="M0 -10 C-12 -26 -22 -24 -27 -14 M0 -20 C12 -38 22 -36 28 -25 M0 -34 C-10 -50 -19 -49 -25 -40 M0 -44 C8 -58 16 -57 21 -50" stroke="#8DBB62" strokeWidth="5" />
      <path d="M5 -20 L9 -33" stroke="#F2B233" strokeWidth="8" />
      <path d="M0 -58 l-6 -9 M0 -58 v-12 M0 -58 l6 -9" stroke="#F2B233" strokeWidth="2.5" />
      <path d="M0 3 l-14 15 M0 3 l-6 20 M0 3 l6 20 M0 3 l14 15" stroke={root} strokeWidth="2.5" />
    </g>
  );
  if (cropId === "peanut") return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 3 V-34 M0 -4 L-17 -22 M0 -4 L17 -22" stroke="#A9CB72" strokeWidth="4" />
      <g fill="#8DBB62">{[[-24, -26], [-13, -33], [24, -26], [13, -33], [-8, -44], [8, -44]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="8" ry="6" />)}</g>
      <path d="M0 3 V26 M-3 0 L-18 16 M3 0 L18 16" stroke={root} strokeWidth="2.5" />
      <g fill="#E2B878">{[[-19, 20], [19, 20], [0, 30]].map(([x, y]) => <path key={x} d={`M${x! - 5} ${y! - 4} a5.5 5.5 0 0 1 10 0 q-2 4 0 8 a5.5 5.5 0 0 1 -10 0 q2 -4 0 -8 Z`} />)}</g>
    </g>
  );
  if (cropId === "mango") return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 3 V-30" stroke="#B98A5A" strokeWidth="7" />
      <ellipse cx="0" cy="-46" rx="31" ry="24" fill="#6E9F4E" />
      <path d="M-18 -44 v8 M2 -40 v8 M19 -46 v8" stroke="#A9CB72" strokeWidth="2" />
      <g fill="#F2B233">{[[-18, -30], [2, -26], [19, -32]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="5" ry="7.5" />)}</g>
      <path d="M0 3 C-4 14 -16 16 -25 26 M0 3 V32 M0 3 C4 14 16 16 25 26" stroke={root} strokeWidth="3.5" />
    </g>
  );
  if (cropId === "watermelon") return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-20 2 C-26 -22 -10 -34 4 -32 S24 -40 30 -34" stroke="#A9CB72" strokeWidth="4" />
      <path d="M-22 -18 l-12 -3 M-14 -30 l-8 -12 M6 -32 l2 -14" stroke="#8DBB62" strokeWidth="8" />
      <ellipse cx="12" cy="-11" rx="20" ry="14" fill="#6E9F4E" />
      <path d="M2 -22 q-6 11 0 22 M12 -24 v26 M22 -22 q6 11 0 22" stroke="#2F4A2A" strokeWidth="3" />
      <path d="M-20 3 l-13 14 M-20 3 l-2 20 M-20 3 l12 16" stroke={root} strokeWidth="3" />
    </g>
  );
  if (cropId !== "longan") return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 3 V-40" stroke="#A9CB72" strokeWidth="5" />
      <path d="M0 -18 C-6 -34 -20 -36 -28 -32 C-24 -20 -12 -15 0 -18 Z M0 -32 C5 -48 18 -52 27 -48 C24 -35 13 -28 0 -32 Z" fill="#8DBB62" />
      <path d="M0 3 l-14 15 M0 3 v22 M0 3 l14 15" stroke={root} strokeWidth="3" />
    </g>
  );
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 3 V-26 M0 -20 L-12 -32 M0 -22 L12 -34" stroke="#B98A5A" strokeWidth="6" />
      <path d="M-31 -38 a15 15 0 0 1 14 -20 a19 19 0 0 1 34 0 a15 15 0 0 1 14 20 a11 11 0 0 1 -14 8 a20 20 0 0 1 -34 0 a11 11 0 0 1 -14 -8 Z" fill="#6E9F4E" />
      <g fill="#E2B878">{[[-17, -32], [-11, -27], [-19, -25], [14, -33], [20, -28], [12, -25], [1, -47], [7, -42]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" />)}</g>
      <path d="M0 3 C-4 14 -16 16 -25 26 M0 3 V32 M0 3 C4 14 16 16 25 26" stroke={root} strokeWidth="3.5" />
    </g>
  );
}

const GROUND: Record<Texture | "unknown", { top: string; deep: string; name: string }> = {
  heavy: { top: "#5C4326", deep: "#46311A", name: "ดินเหนียว" },
  medium: { top: "#7A5632", deep: "#5C4326", name: "ดินร่วน" },
  light: { top: "#A8743F", deep: "#8A5B2E", name: "ดินทราย" },
  unknown: { top: "#777B6E", deep: "#62665A", name: "ยังไม่รู้ประเภทดิน" },
};

const SOIL_LINE = 104;

export function Ground({ cropId, cropName, texture, drainage, light }: {
  cropId: string; cropName: string; texture: Texture | null; drainage: PlotDrainage | null; light: PlotLight | null;
}) {
  const ground = GROUND[texture ?? "unknown"];
  const label = [`ภาพหน้าตัดแปลง ปลูก${cropName}`, ground.name,
    drainage === "poor" ? "น้ำขัง" : drainage === "good" ? "น้ำไม่ขัง" : "ยังไม่รู้ว่าน้ำขังไหม",
    light === "shade" ? "ร่มรำไร" : light === "full-sun" ? "แดดจัด" : ""].filter(Boolean).join(", ");
  const spots = Array.from({ length: 34 }, (_, i) => [Math.round(((i * 0.7549) % 1) * 400), Math.round(SOIL_LINE + 14 + ((i * 0.5698) % 1) * 60)] as const);
  return (
    <svg className={s.ground} viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" role="img" aria-label={label}>
      <rect width="400" height="180" fill={light === "shade" ? "#C5D0C4" : "#DCE6EE"} />
      {light === "full-sun" && <circle cx="316" cy="34" r="17" fill="#F2B233" />}
      {light === "shade" && <path d="M250 0 h150 v34 a20 20 0 0 1 -36 8 a24 24 0 0 1 -44 -4 a22 22 0 0 1 -42 -8 a18 18 0 0 1 -28 -30 Z" fill="#2F4A2A" />}
      <rect y={SOIL_LINE} width="400" height="80" fill={ground.top} />
      <rect y={SOIL_LINE + 44} width="400" height="40" fill={ground.deep} />
      {texture === "heavy" && <path d="M40 104 l9 22 -8 20 10 34 M112 104 l-8 26 11 18 -7 32 M283 104 l9 24 -9 24 7 28 M352 104 l-7 20 10 26 -6 30 M49 126 l55 4 M292 128 l53 -4" fill="none" stroke="#2B1E10" strokeWidth="2.5" />}
      {texture === "medium" && spots.slice(0, 22).map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="6" ry="4" fill="#4A331B" opacity=".55" />)}
      {texture === "light" && spots.map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#EBCB97" />)}
      <rect y={SOIL_LINE} width="400" height="5" fill="#2F4A2A" />
      <g transform={`translate(200 ${SOIL_LINE + 1}) scale(1.35)`}><CropDrawing cropId={cropId} /></g>
      {drainage === "poor" && <>
        <rect y={SOIL_LINE - 20} width="400" height="22" fill="#4C7BB8" opacity=".82" />
        <path d="M24 95 q9 -6 18 0 t18 0 M118 92 q9 -6 18 0 t18 0 M250 96 q9 -6 18 0 t18 0 M340 92 q9 -6 18 0 t18 0" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </>}
    </svg>
  );
}
