import { NavLink } from "react-router";
import s from "./parts.module.css";

const ITEMS = [
  ["/", "หน้าแรก", "M4 11 12 4l8 7v9h-5v-6H9v6H4z"],
  ["/plots", "แปลง", "M3 8h18M3 13h18M3 18h18M8 8c0-3 1-4 4-5 0 3-1 5-4 5z"],
  ["/calendar", "ปฏิทิน", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"],
  ["/settings", "ตั้งค่า", "M4 7h8M16 7h4M14 5v4M4 12h3M11 12h9M9 10v4M4 17h10M18 17h2M16 15v4"],
] as const;

export function Nav() {
  return (
    <nav className={s.nav} aria-label="เมนูหลัก">
      {ITEMS.map(([to, label, path]) => (
        <NavLink key={to} to={to} end>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
