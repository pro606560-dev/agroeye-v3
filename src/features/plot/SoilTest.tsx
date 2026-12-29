// ช่วยดูว่าดินเป็นแบบไหน เปิดเมื่อผู้ใช้กด "ไม่แน่ใจ" ทำข้อไหนก่อนก็ได้ ไม่ต้องทำครบ
import { useState } from "react";
import { RIBBON_CLAY_MIN_CM, RIBBON_SAND_MAX_CM } from "../../domain/config.ts";
import type { PlotDraft } from "../../domain/plot-draft.ts";
import { type FeelKey, type YesNo, bottleError, soilTestResults } from "../../domain/soil-test.ts";
import { Notice, button } from "../../ui/parts.tsx";
import { Choice } from "./Choice.tsx";
import s from "./plot.module.css";

const FEEL_QUESTIONS: [FeelKey, string][] = [
  ["feelSticky", "หน้าฝน ดินติดจอบเป็นก้อนเหนียวไหม"],
  ["feelCracks", "หน้าแล้ง ดินแตกระแหง หรือแข็งมากไหม"],
  ["feelPonding", "ฝนตกแล้ว น้ำขังเป็นวันไหม"],
  ["feelSandy", "ดินแห้งเร็ว เป็นเม็ดทราย ต้องรดน้ำบ่อยไหม"],
];

const BALL_CHOICES: [string, string, string, string?][] = [
  ["crumble", "soil-light", "บีบแล้วก้อนแตกร่วน"],
  ["long", "soil-heavy", `เส้นยาว ${RIBBON_CLAY_MIN_CM} ซม. ขึ้นไป`],
  ["short-gritty", "soil-light", `เส้นสั้นกว่า ${RIBBON_SAND_MAX_CM} ซม.`, "และสากมือมาก"],
  ["middle", "soil-medium", "แบบอื่น", `เช่น เส้นยาว ${RIBBON_SAND_MAX_CM}–${RIBBON_CLAY_MIN_CM} ซม.`],
];

function YesNoQuestion({ name, question, value, onPick }: { name: string; question: string; value: YesNo | null; onPick: (value: YesNo) => void }) {
  return (
    <fieldset className={s.yesNo}>
      <legend>{question}</legend>
      {(["yes", "no"] as const).map((option) => (
        <label key={option}><input type="radio" name={name} checked={value === option} onChange={() => onPick(option)} />{option === "yes" ? "ใช่" : "ไม่ใช่"}</label>
      ))}
    </fieldset>
  );
}

export function SoilTest({ draft, change, onDone }: { draft: PlotDraft; change: (part: Partial<PlotDraft>) => void; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const finish = () => {
    const problem = bottleError(draft)
      ?? (soilTestResults(draft).every((r) => r === null) ? "ยังไม่ได้ทำวิธีไหนเลย ลองอย่างน้อย 1 วิธี หรือกด “กลับ”" : null);
    setError(problem);
    if (!problem) onDone();
  };
  return (
    <>
      <p>ลอง 2 วิธีขึ้นไป ถ้าผลตรงกันจะค่อนข้างมั่นใจ ถ้าสะดวก ให้ถามหมอดินอาสาหรือสถานีพัฒนาที่ดินลำปาง</p>

      <h2>ตอบจากที่เคยเห็น</h2>
      {FEEL_QUESTIONS.map(([key, question]) => (
        <YesNoQuestion key={key} name={key} question={question} value={draft[key]} onPick={(value) => change({ [key]: value })} />
      ))}

      <h2>ปั้นดินเป็นเส้น</h2>
      <ol className={s.how}>
        <li>ขุดดินลึกประมาณ 1 คืบ จาก 3–5 จุดในแปลง เก็บหินและกรวดออก</li>
        <li>หยิบดินขนาดลูกปิงปอง พรมน้ำ แล้วนวดจนเหนียวเหมือนดินน้ำมัน</li>
        <li>บีบเป็นก้อนแล้วแบมือ ถ้าก้อนแตกร่วน ให้เลือกข้อแรก</li>
        <li>ถ้ายังเป็นก้อน ใช้นิ้วโป้งดันดินเป็นแผ่นยื่นเลยนิ้วชี้จนหักเอง แล้ววัดความยาวด้วยไม้บรรทัด</li>
      </ol>
      <fieldset className={s.group}>
        <legend>ผลเป็นแบบไหน</legend>
        {BALL_CHOICES.map(([value, picture, title, hint]) => (
          <Choice key={value} name="ball" checked={draft.ballAnswer === value} picture={picture} title={title} hint={hint} onPick={() => change({ ballAnswer: value })} />
        ))}
      </fieldset>

      <details className={s.more}>
        <summary>วิธีขวดน้ำใส (รอ 1 วัน)</summary>
        <ol className={s.how}>
          <li>ใส่ดินประมาณ 1 ใน 3 ของขวดน้ำใสขนาด 600 มล.</li>
          <li>เติมน้ำเกือบเต็ม ใส่น้ำยาล้างจานครึ่งช้อนชา ปิดฝา เขย่า 2–3 นาที</li>
          <li>วางนิ่งครบ 1 นาที ขีดเส้นที่ชั้นทรายก้นขวด</li>
          <li>ทิ้งไว้ 1 วัน แล้วขีดเส้นที่ผิวดินทั้งหมด วัดความสูงจากก้นขวด</li>
        </ol>
        <label className={s.field}>ชั้นทราย สูงกี่ ซม.
          <input inputMode="decimal" autoComplete="off" value={draft.bottleSandText} onChange={(e) => change({ bottleSandText: e.target.value })} /></label>
        <label className={s.field}>ดินทั้งหมด สูงกี่ ซม.
          <input inputMode="decimal" autoComplete="off" value={draft.bottleTotalText} onChange={(e) => change({ bottleTotalText: e.target.value })} /></label>
        <YesNoQuestion name="cloudy" question="ผ่านไป 1 วัน น้ำยังขุ่นอยู่ไหม" value={draft.bottleCloudy} onPick={(bottleCloudy) => change({ bottleCloudy })} />
        <p>ผลจากขวดเป็นค่าประมาณ เกณฑ์นี้ยังไม่ได้ทดสอบกับดินจริง</p>
      </details>

      <div role="alert">{error && <Notice kind="warn">{error}</Notice>}</div>
      <button type="button" className={button.primary} onClick={finish}>ดูว่าเป็นดินอะไร</button>
    </>
  );
}
