// แปลงที่หน้านี้ใช้: จาก ?plot= ใน URL ถ้าไม่มีใช้แปลงล่าสุด ถ้าเครื่องเก็บไม่ได้อ่านจาก state ของหน้า
import { useLocation, useSearchParams } from "react-router";
import type { Plot } from "../../domain/types.ts";
import { type PlotRecord, findSavedPlot, loadSavedPlots } from "../../storage/plots-store.ts";
import { type From, UNSAVED, readFrom } from "../links.ts";

export interface PlotInUse {
  saved: PlotRecord[];
  record: PlotRecord | null;
  plot: Plot | null;
  isUnsaved: boolean;
  /** รหัสที่ใช้ในลิงก์ */
  key: string;
  from: From | null;
}

export function usePlot(): PlotInUse {
  const [params] = useSearchParams();
  const state = useLocation().state as { plot?: Plot } | null;
  const id = params.get("plot");
  const saved = loadSavedPlots();
  const unsaved = id === UNSAVED ? state?.plot ?? null : null;
  const record = unsaved ? null : findSavedPlot(id ?? "") ?? saved[0] ?? null;
  return { saved, record, plot: unsaved ?? record?.plot ?? null, isUnsaved: unsaved !== null, key: record?.id ?? UNSAVED, from: readFrom(params.get("from")) };
}
