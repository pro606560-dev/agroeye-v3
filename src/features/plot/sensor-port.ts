// คุยกับบอร์ด UNO ผ่านสาย USB ด้วย Web Serial มีเฉพาะ Chrome และ Edge บนคอมพิวเตอร์
import { READS_WANTED, parseSensorLine, summarizeReads } from "../../domain/sensor-line.ts";
import type { SensorReading } from "../../domain/types.ts";

const BAUD = 115200;
const TIMEOUT_MS = 40_000; // บอร์ดเริ่มใหม่ราว 4 วินาทีหลังเปิดพอร์ต แล้วส่งทุก 2 วินาทีขึ้นไป

interface SerialPort {
  readable: ReadableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
}
interface Serial { requestPort(): Promise<SerialPort> }

const serial = () => (navigator as Navigator & { serial?: Serial }).serial;
export const canReadSensor = () => serial() !== undefined;

export type SensorResult = { reading: SensorReading } | { error: string } | null;

/** คืน null ถ้าผู้ใช้ปิดหน้าต่างเลือกพอร์ตหรือออกจากหน้า ต้องเรียกจากการกดปุ่มโดยตรง */
export async function readSensor(onProgress: (count: number) => void, signal: AbortSignal): Promise<SensorResult> {
  let port: SerialPort;
  try {
    port = await serial()!.requestPort();
  } catch {
    return null;
  }
  try {
    await port.open({ baudRate: BAUD });
  } catch {
    return { error: "เปิดช่อง USB ไม่ได้ ปิดหน้าต่าง Serial Monitor ใน Arduino IDE แล้วลองอีกครั้ง" };
  }

  const reader = port.readable!.getReader();
  const stop = () => { void reader.cancel().catch(() => {}); };
  const timer = window.setTimeout(stop, TIMEOUT_MS);
  signal.addEventListener("abort", stop);
  if (signal.aborted) stop();

  const lines: NonNullable<ReturnType<typeof parseSensorLine>>[] = [];
  let heard = false;
  let unplugged = false;
  try {
    const decoder = new TextDecoder();
    let rest = "";
    while (lines.length < READS_WANTED) {
      const { value, done } = await reader.read();
      if (done) break;
      heard = true;
      const parts = (rest + decoder.decode(value, { stream: true })).split("\n");
      rest = parts.pop()!.slice(-500);
      for (const part of parts) {
        const line = parseSensorLine(part);
        if (line && lines.length < READS_WANTED) onProgress(lines.push(line));
      }
    }
  } catch {
    unplugged = true;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener("abort", stop);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
    await port.close().catch(() => {});
  }

  if (signal.aborted) return null;
  if (unplugged) return { error: "สาย USB หลุดระหว่างอ่าน เสียบใหม่แล้วกดอ่านอีกครั้ง" };
  if (lines.length < READS_WANTED) {
    return { error: heard ? "ได้ข้อมูลแต่อ่านไม่ครบ ตรวจว่าอัปโหลดโปรแกรม agroeye-uno ลงบอร์ดแล้ว" : "บอร์ดไม่ส่งข้อมูล ตรวจสาย USB และเลือกช่องที่มีคำว่า USB หรือ CH340" };
  }
  const reading = summarizeReads(lines);
  return reading ? { reading } : { error: "บอร์ดตอบแล้ว แต่ไม่มีเซนเซอร์ตัวไหนส่งค่า ตรวจสายเซนเซอร์" };
}
