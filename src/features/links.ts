// ที่อยู่ของแต่ละหน้า รวมไว้ที่เดียว
// from = หน้าที่มา ใช้ให้ปุ่มกลับพาไปถูกหน้า แม้จะแวะแก้คำตอบระหว่างทาง
import type { PlotStep } from "../domain/plot-draft.ts";

export const NEW_PLOT = "new";
export const UNSAVED = "unsaved"; // แปลงที่เครื่องเก็บไม่ได้ ข้อมูลส่งต่อทาง state ของหน้า
export type From = "recommend" | "plots" | "calendar";

function withQuery(path: string, query: Record<string, string | null | undefined>): string {
  const text = new URLSearchParams(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString();
  return text ? `${path}?${text}` : path;
}

export const readFrom = (value: string | null): From | null =>
  (value === "recommend" || value === "plots" || value === "calendar" ? value : null);

export const planLink = (cropId: string, plotId?: string | null, from?: From | null) => withQuery(`/plan/${cropId}`, { plot: plotId, from });
export const recommendLink = (plotId?: string | null) => withQuery("/recommend", { plot: plotId });
export const plotLink = (plotId: string) => `/plots/${plotId}`;
/** cropId = null คือยังไม่ได้เลือกพืช ตอบเสร็จแล้วไปหน้าแนะนำพืช */
export const newPlotLink = (cropId: string | null, step: PlotStep | "soil-test" = "soil") => withQuery(`/plot/${NEW_PLOT}`, { crop: cropId, step });
export const editPlotLink = (plotId: string, cropId: string | null, step: PlotStep | "soil-test", from?: From | null) =>
  withQuery(`/plot/${plotId}`, { crop: cropId, step, from });
/** หน้าที่ต้องกลับไปหลังแก้คำตอบ */
export function afterEditLink(plotId: string, cropId: string | null, from: From | null): string {
  if (cropId) return planLink(cropId, plotId, from);
  return from === "plots" && plotId !== UNSAVED ? plotLink(plotId) : recommendLink(plotId);
}
export function planBackLink(plotId: string, from: From | null): string {
  if (from === "recommend" || (from === "plots" && plotId === UNSAVED)) return recommendLink(plotId);
  if (from === "plots") return plotLink(plotId);
  return from === "calendar" ? "/calendar" : "/";
}
