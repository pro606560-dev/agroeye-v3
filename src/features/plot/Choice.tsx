import s from "./plot.module.css";

export function Choice({ name, checked, picture, title, hint, onPick }: {
  name: string; checked: boolean; picture?: string; title: string; hint?: string; onPick: () => void;
}) {
  return (
    <label className={s.choice}>
      <input type="radio" name={name} checked={checked} onChange={onPick} />
      {picture && <img src={`${import.meta.env.BASE_URL}pictures/${picture}.svg`} alt="" width="72" height="72" />}
      <span><strong>{title}</strong>{hint && <span className={s.hint}>{hint}</span>}</span>
    </label>
  );
}
