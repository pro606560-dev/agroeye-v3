// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LEGACY_PLOTS_KEY, importLegacyPlots, legacyPlotsToImport } from "../src/storage/import-legacy.ts";
import { deleteSavedPlot, loadSavedPlots } from "../src/storage/plots-store.ts";
import { applyTextSize, saveSoundOn, saveTextSize, soundOn, speechRate, textSize } from "../src/storage/prefs.ts";
import { writeStorage } from "../src/storage/storage.ts";

const OLD = readFileSync("tests/fixtures/plots-v1.json", "utf8");
const old = () => JSON.parse(OLD);
const setOld = (value) => localStorage.setItem(LEGACY_PLOTS_KEY, typeof value === "string" ? value : JSON.stringify(value));

beforeEach(() => localStorage.clear());

describe("นำเข้าแปลงจากแอปเดิม", () => {
  it("คัดลอกครบ และคีย์ของแอปเดิมไม่เปลี่ยนแม้แต่ตัวเดียว", () => {
    setOld(OLD);
    expect(importLegacyPlots()).toBe(old().length);
    expect(loadSavedPlots().map((p) => p.id)).toEqual(old().map((p) => p.id));
    expect(loadSavedPlots()[1].plot).toMatchObject({ name: "นาบนหลังบ้าน", ph: 6, texture: "heavy", drainage: "poor", month: 6 });
    expect(localStorage.getItem(LEGACY_PLOTS_KEY)).toBe(OLD);
  });

  it("กดซ้ำไม่เกิดแปลงซ้ำ และลบแปลงในรุ่นนี้ไม่กระทบของเดิม", () => {
    setOld(OLD);
    importLegacyPlots();
    expect(importLegacyPlots()).toBe(0);
    deleteSavedPlot(old()[0].id);
    expect(loadSavedPlots()).toHaveLength(old().length - 1);
    expect(localStorage.getItem(LEGACY_PLOTS_KEY)).toBe(OLD);
    expect(legacyPlotsToImport().map((p) => p.id)).toEqual([old()[0].id]);
  });

  it("แปลงที่มีอยู่ในรุ่นนี้แล้วไม่ถูกเขียนทับ", () => {
    setOld(OLD);
    writeStorage("plots", [{ ...old()[0], id: "mine", plantings: [] }]);
    importLegacyPlots();
    expect(loadSavedPlots()[0].id).toBe("mine");
    expect(loadSavedPlots()).toHaveLength(old().length + 1);
  });

  it("ค่าที่ผิดกลายเป็นไม่รู้ ไม่เดา และรอบปลูกที่เสียถูกข้าม", () => {
    const [first] = old();
    setOld([{ ...first, plot: { ...first.plot, ph: "6", texture: "clay", month: 13, drainage: undefined },
      plantings: [{ id: "a", cropId: "cassava", plantedOn: "15/6/2569" }, { id: "b" }, null] }, first, null, { id: "x" }]);
    const list = legacyPlotsToImport();
    expect(list).toHaveLength(1);
    expect(list[0].plot).toMatchObject({ ph: null, texture: null, month: null, drainage: null });
    expect(list[0].plantings).toEqual([{ id: "a", cropId: "cassava", otherName: null, plantedOn: null, harvestedOn: null, note: null }]);
  });

  it("ข้อมูลเดิมเสียหรือไม่มี ไม่ทำให้แอปพัง", () => {
    expect(legacyPlotsToImport()).toEqual([]);
    for (const bad of ["{เสีย", "null", "{}", "5"]) { setOld(bad); expect(legacyPlotsToImport()).toEqual([]); }
  });

  it("เครื่องเก็บไม่ได้ คืน null", () => {
    setOld(OLD);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("เต็ม"); });
    expect(importLegacyPlots()).toBeNull();
    spy.mockRestore();
  });
});

describe("การตั้งค่า", () => {
  it("เปลี่ยนขนาดตัวอักษรแล้วเหลือคลาสเดียว และจำค่าได้", () => {
    saveTextSize("large");
    saveTextSize("xlarge");
    expect([...document.documentElement.classList]).toEqual(["text-xlarge"]);
    expect(textSize()).toBe("xlarge");
    applyTextSize("normal");
    expect(document.documentElement.classList).toHaveLength(0);
  });

  it("ค่าที่ไม่รู้จักใช้ค่าเริ่มต้น", () => {
    writeStorage("text-size", "toString");
    writeStorage("speechRate", 9);
    expect(textSize()).toBe("normal");
    expect(speechRate()).toBe("normal");
    expect(soundOn()).toBe(true);
    saveSoundOn(false);
    expect(soundOn()).toBe(false);
  });
});
