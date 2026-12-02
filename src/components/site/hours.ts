import type { BusinessHour } from "@/lib/types";
import { WEEKDAYS } from "@/lib/format";

const fmt = (t: string | null) => (t ? t.slice(0, 5).replace(":00", "h").replace(":", "h") : "");

/** Agrupa dias consecutivos com o mesmo horário: "Terça a Sexta · 09h – 19h". */
export function groupHours(hours: BusinessHour[]) {
  const configured = hours.some((h) => h.is_open);
  if (!configured) return [];
  const order = [1, 2, 3, 4, 5, 6, 0];
  const value = (h?: BusinessHour) =>
    !h || !h.is_open ? "Fechado" : `${fmt(h.open_time)} – ${fmt(h.close_time)}`;
  const out: { label: string; value: string; closed: boolean }[] = [];
  let start = 0;
  for (let i = 1; i <= order.length; i++) {
    const prev = hours.find((h) => h.weekday === order[i - 1]);
    const cur = i < order.length ? hours.find((h) => h.weekday === order[i]) : undefined;
    if (i === order.length || value(cur) !== value(prev)) {
      const a = WEEKDAYS[order[start]];
      const b = WEEKDAYS[order[i - 1]];
      out.push({ label: start === i - 1 ? a : `${a} a ${b}`, value: value(prev), closed: !prev?.is_open });
      start = i;
    }
  }
  return out;
}
