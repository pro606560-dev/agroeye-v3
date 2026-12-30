import { Link } from "react-router";
import { CLIMATE_NOTE } from "../../data/climate.ts";
import { conflicts } from "../../data/index.ts";
import { LAB_HINT, NO_DATA_TEXT, NO_FIX_TEXT, monthNames, sourcedNote } from "../../domain/crop-logic.ts";
import { guideProblemCards, guideStepGroups } from "../../domain/guide-logic.ts";
import { type Plan, TOP_FIX_COUNT } from "../../domain/plan-logic.ts";
import { fixSpeechSentences, toSpokenThai } from "../../domain/speech-text.ts";
import type { Crop, Guide } from "../../domain/types.ts";
import { monthConflict } from "../../domain/verdict.ts";
import { Source, SourcedList, SpeakButton, button } from "../../ui/parts.tsx";
import { plotLink } from "../links.ts";
import { BothSources } from "./BothSources.tsx";
import s from "./plan.module.css";

export function SoilTab({ crop, plan }: { crop: Crop; plan: Plan }) {
  const hasMoreFixes = plan.fixGroups.length > TOP_FIX_COUNT;
  const { score, coverage, factors } = plan.verdict.result;
  const phUnknown = factors.some((factor) => factor.key === "ph" && factor.plotValue === null);
  return (
    <>
      {/* ถ้าวิธีแก้แสดงครบด้านบนแล้ว ไม่ต้องแสดงซ้ำ */}
      {hasMoreFixes && <>
        <h2>วิธีแก้ทุกข้อ</h2>
        <SpeakButton label="ฟังวิธีแก้ทั้งหมด" sentences={() => fixSpeechSentences(plan.fixGroups).map((text) => toSpokenThai(text === NO_DATA_TEXT ? NO_FIX_TEXT : text))} />
      </>}
      {hasMoreFixes && plan.fixGroups.map((group) => (
        <section key={group.key}>
          <h3>{group.label}</h3>
          {group.fixes.length > 0 ? <SourcedList items={group.fixes} /> : <p>{NO_FIX_TEXT}</p>}
        </section>
      ))}
      <h2>เทียบทีละข้อ</h2>
      <ul className={s.compare}>
        {plan.rows.map((row) => (
          <li key={row.key}>
            <div className={s.compareHead}><h3>{row.label}</h3><strong data-verdict={row.verdict}>{row.verdict}</strong></div>
            <p>แปลงนี้: {row.plotText}</p>
            {row.key === "ph" && phUnknown && <p>{LAB_HINT}</p>}
            <p>พืชต้องการ: {row.needText}</p>
            <Source of={crop[row.key].source} />
          </li>
        ))}
      </ul>
      {score !== null && <p>คะแนนความเหมาะจากสูตร {score} จาก 100 คิดจากข้อมูล {Math.round(coverage * 100)}% ของทั้งหมด คะแนนรวมไม่ได้ใช้ตัดสินว่าพร้อมปลูก {plan.verdict.status === "fix" ? `เพราะไม่ผ่านแม้ข้อเดียวก็${plan.headline}` : "เพราะข้อเดียวที่ไม่ผ่านก็ทำให้ปลูกไม่ได้"}</p>}
      <p>{CLIMATE_NOTE}</p>
    </>
  );
}

export function StepsTab({ crop, guide, plotId }: { crop: Crop; guide: Guide; plotId: string | null }) {
  const groups = guideStepGroups(guide.steps);
  const conflict = monthConflict(crop.id, conflicts);
  const months = crop.plantingMonths;
  const note = sourcedNote(months);
  const speech = () => groups.flatMap((group) => [group.label, ...group.steps.map((step) => step.text)]).map(toSpokenThai);
  return (
    <>
      {plotId && <Link className={button.secondary} to={plotLink(plotId)}>ปลูกแล้ว ไปจดรอบปลูก</Link>}
      {groups.length > 0 && <SpeakButton label="ฟังขั้นตอน" sentences={speech} />}
      {conflict ? <BothSources conflict={conflict} /> : (
        <section>
          <h2>เดือนปลูก</h2>
          <p>{months.months ? monthNames(months.months) : NO_DATA_TEXT}</p>
          {note && <p>{note}</p>}
          <Source of={months.source} />
        </section>
      )}
      {groups.length === 0 && <section><h2>ขั้นตอนปลูก</h2><p>{NO_DATA_TEXT}</p></section>}
      {groups.map((group) => (
        <section key={group.stage}>
          <h2>{group.label}</h2>
          <SourcedList items={group.steps} ordered={group.steps.length > 1} />
        </section>
      ))}
      {crop.care.length > 0 && <section><h2>ควรรู้ก่อนลงมือ</h2><SourcedList items={crop.care} /></section>}
      {guide.quality.length > 0 && <section><h2>ให้ได้ผลผลิตคุณภาพดี</h2><SourcedList items={guide.quality} /></section>}
    </>
  );
}

export function ProblemsTab({ crop, guide }: { crop: Crop; guide: Guide }) {
  const cards = guideProblemCards(guide, crop);
  if (cards.length === 0) return <p>{NO_DATA_TEXT}</p>;
  return (
    <>
      <p>แตะชื่อปัญหาเพื่อดูอาการและวิธีแก้</p>
      {cards.map((card) => (
        <details key={card.name} className={s.problem}>
          <summary>{card.name}</summary>
          {card.sign && <><h3>อาการ</h3><p>{card.sign}</p></>}
          <h3>วิธีแก้</h3>
          <p>{card.fix ?? NO_FIX_TEXT}</p>
          <Source of={card.source} />
        </details>
      ))}
    </>
  );
}
