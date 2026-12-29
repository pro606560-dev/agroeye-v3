// ที่อยู่ของแต่ละหน้า รวมไว้ที่เดียว
import type { PlotStep } from "../domain/plot-draft.ts";

export const NEW_PLOT = "new";
export const planLink = (cropId: string, plotId?: string | null) => `/plan/${cropId}${plotId ? `?plot=${plotId}` : ""}`;
export const newPlotLink = (cropId: string) => `/plot/${NEW_PLOT}?crop=${cropId}&step=soil`;
export const editPlotLink = (plotId: string, cropId: string, step: PlotStep) => `/plot/${plotId}?crop=${cropId}&step=${step}`;
