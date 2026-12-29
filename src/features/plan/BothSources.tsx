// แสดงคำแนะนำของทุกแหล่งเมื่อแหล่งทางการแนะนำไม่ตรงกัน
import { DISPUTED_TITLE } from "../../domain/plan-logic.ts";
import type { SourceConflict } from "../../domain/types.ts";
import { Source } from "../../ui/parts.tsx";
import s from "./plan.module.css";

export function BothSources({ conflict }: { conflict: SourceConflict }) {
  return (
    <section className={s.both}>
      <h3>{DISPUTED_TITLE}</h3>
      {conflict.positions.map((position, index) => (
        <div key={position.source}>
          <strong>แหล่งที่ {index + 1}</strong>
          <p>{position.text}</p>
          <Source of={position.source} />
        </div>
      ))}
      <p>แอปไม่ตัดสินแทน ถ้าไม่แน่ใจให้ถามเกษตรอำเภอแม่ทะ</p>
    </section>
  );
}
