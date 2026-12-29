// ตัวช่วยเล็ก ๆ ที่หลายไฟล์ใช้ร่วมกัน

export function asList<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

// ช่อง source อาจมีหลายรหัส เช่น "ก (optimal), ข (tolerable)"
export function splitSourceCodes(source: string): string[] {
  return source.split(",").map((part) => part.replace(/\(.*?\)/g, "").trim());
}

// แปลงข้อความเป็นตัวเลข ยอมรับจุลภาคแทนจุด คืน null ถ้าว่างหรือไม่ใช่ตัวเลข
export function parseDecimal(text: string | null | undefined): number | null {
  const clean = String(text ?? "").trim().replace(",", ".");
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(clean)) return null;
  return Number(clean);
}

export function isBlank(text: string | null | undefined): boolean {
  return String(text ?? "").trim() === "";
}

export function isTextInRange(text: string, min: number, max: number): boolean {
  const value = parseDecimal(text);
  return value !== null && value >= min && value <= max;
}
