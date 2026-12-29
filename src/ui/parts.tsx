// ชิ้นส่วนเล็กที่หลายหน้าใช้ร่วมกัน
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import { sources } from "../data/index.ts";
import { sourceCodesOf } from "../domain/crop-logic.ts";
import { Nav } from "./Nav.tsx";
import s from "./parts.module.css";
import { speak, stopSpeaking, useCanSpeak, useSpeakingId } from "./speech.ts";

// โครงของทุกหน้า เปิดหน้าใหม่แล้วเลื่อนขึ้นบนสุดและย้ายโฟกัสไปที่หัวข้อ เพื่อให้โปรแกรมอ่านจอรู้ว่าเปลี่ยนหน้าแล้ว
export function Page({ title, back, backState, picture, nav = false, children }: { title: string; nav?: boolean; back?: string; backState?: unknown; picture?: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${title} | AgroEye`;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
    return stopSpeaking;
  }, [title]);
  return (
    <>
      <header className={s.bar}>
        {back ? <Link className={s.back} to={back} state={backState}><span aria-hidden="true">‹</span> กลับ</Link> : <span className={s.brand}>AgroEye</span>}
      </header>
      {picture}
      <main className={nav ? `${s.page} ${s.withNav}` : s.page}>
        <h1 ref={heading} tabIndex={-1} className={s.title}>{title}</h1>
        {children}
      </main>
      {nav && <Nav />}
    </>
  );
}

function SourceDetails({ codes, label }: { codes: string[]; label: string }) {
  if (codes.length === 0) return null;
  return (
    <details className={s.source}>
      <summary>{label}</summary>
      {codes.map((code) => {
        const info = sources.get(code);
        return (
          <p key={code}>
            {info?.title ?? code}
            {info?.url && <a href={info.url} target="_blank" rel="noreferrer">เปิดเอกสารต้นฉบับ (ใช้อินเทอร์เน็ต)</a>}
          </p>
        );
      })}
    </details>
  );
}

export function Source({ of, label = "ดูที่มา" }: { of: string | null | undefined; label?: string }) {
  return <SourceDetails codes={sourceCodesOf(of)} label={label} />;
}

// รายการคำแนะนำ ถ้าทุกข้อมาจากแหล่งเดียวกัน แสดงที่มาครั้งเดียวท้ายรายการ
export function SourcedList({ items, ordered = false }: { items: { text: ReactNode; source: string | null }[]; ordered?: boolean }) {
  const same = new Set(items.map((item) => item.source)).size === 1;
  const List = ordered ? "ol" : "ul";
  return (
    <>
      <List className={s.list}>
        {items.map((item, index) => <li key={index}>{item.text}{!same && <Source of={item.source} />}</li>)}
      </List>
      {same && <Source of={items[0]!.source} label={items.length > 1 ? "ดูที่มาของข้อด้านบน" : "ดูที่มา"} />}
    </>
  );
}

export function SpeakButton({ label, sentences }: { label: string; sentences: () => string[] }) {
  const id = useId();
  const canSpeak = useCanSpeak();
  const active = useSpeakingId() === id;
  if (!canSpeak) return null;
  return (
    <button type="button" className={s.secondary} aria-pressed={active} onClick={() => (active ? stopSpeaking() : speak(id, sentences()))}>
      {active ? "หยุดฟัง" : label}
    </button>
  );
}

export function Notice({ kind = "info", title, children, live = false }: { kind?: "info" | "ok" | "warn"; title?: string; children?: ReactNode; live?: boolean }) {
  return (
    <div className={`${s.notice} ${s[kind]}`} role={live ? "status" : undefined}>
      {title && <strong>{title}</strong>}
      {children && <div>{children}</div>}
    </div>
  );
}

export const button = { primary: s.primary!, secondary: s.secondary!, plain: s.plain! };
