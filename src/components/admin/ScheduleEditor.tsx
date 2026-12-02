"use client";
import { WEEKDAYS } from "@/lib/format";

export type DayRow = { weekday: number; on: boolean; start: string; end: string; bStart: string; bEnd: string };
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Editor semanal de horários (funcionamento ou agenda do profissional). */
export function ScheduleEditor({ rows, onChange, onLabel = "Atende" }: { rows: DayRow[]; onChange: (r: DayRow[]) => void; onLabel?: string }) {
  const set = (w: number, patch: Partial<DayRow>) => onChange(rows.map((r) => (r.weekday === w ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-2">
      {ORDER.map((w) => {
        const r = rows.find((x) => x.weekday === w)!;
        return (
          <div key={w} className={`rounded-xl border p-3 transition-colors ${r.on ? "border-white/10 bg-white/[0.02]" : "border-white/[0.05]"}`}>
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <input type="checkbox" checked={r.on} onChange={(e) => set(w, { on: e.target.checked, start: r.start || "09:00", end: r.end || "18:00" })} className="h-4 w-4 accent-[#c9a45c]" />
                {WEEKDAYS[w]}
              </label>
              {!r.on && <span className="text-xs text-ash">{onLabel === "Aberto" ? "Fechado" : "Folga"}</span>}
            </div>
            {r.on && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label className="text-[11px] text-ash">Início<input type="time" className="field mt-1 !py-2" value={r.start} onChange={(e) => set(w, { start: e.target.value })} required /></label>
                <label className="text-[11px] text-ash">Fim<input type="time" className="field mt-1 !py-2" value={r.end} onChange={(e) => set(w, { end: e.target.value })} required /></label>
                <label className="text-[11px] text-ash">Intervalo de<input type="time" className="field mt-1 !py-2" value={r.bStart} onChange={(e) => set(w, { bStart: e.target.value })} /></label>
                <label className="text-[11px] text-ash">até<input type="time" className="field mt-1 !py-2" value={r.bEnd} onChange={(e) => set(w, { bEnd: e.target.value })} /></label>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const t5 = (v: string | null | undefined) => (v ? v.slice(0, 5) : "");
