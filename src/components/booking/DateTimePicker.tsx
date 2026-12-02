"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { WEEKDAYS_SHORT, addDaysISO, localDateISO } from "@/lib/format";
import type { Slot } from "@/lib/types";

type Props = {
  professionalId: string;
  serviceId: string;
  timezone: string;
  windowDays: number;
  date: string | null;
  slot: Slot | null;
  onDate: (d: string) => void;
  onSlot: (s: Slot) => void;
};

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function DateTimePicker({ professionalId, serviceId, timezone, windowDays, date, slot, onDate, onSlot }: Props) {
  const today = useMemo(() => localDateISO(new Date(), timezone), [timezone]);
  const last = addDaysISO(today, Math.min(windowDays, 62));
  const days = useMemo(() => {
    const out: string[] = [];
    for (let d = today; d <= last; d = addDaysISO(d, 1)) out.push(d);
    return out;
  }, [today, last]);

  const [available, setAvailable] = useState<Record<string, number> | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // dias com horários livres
  useEffect(() => {
    let alive = true;
    setAvailable(null);
    setError(null);
    fetch(`/api/availability?professional_id=${professionalId}&service_id=${serviceId}&from=${today}&to=${last}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        if (j.error) throw new Error(j.error.message);
        const map: Record<string, number> = {};
        for (const d of j.data.days) map[d.available_date] = d.slots_count;
        setAvailable(map);
        if (!date || !map[date]) {
          const first = Object.keys(map).sort()[0];
          if (first) onDate(first);
        }
      })
      .catch((e) => alive && setError(e.message || "Não foi possível carregar a agenda."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [professionalId, serviceId, today, last]);

  // horários do dia
  useEffect(() => {
    if (!date) return;
    let alive = true;
    setSlots(null);
    fetch(`/api/availability?professional_id=${professionalId}&service_id=${serviceId}&date=${date}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        if (j.error) throw new Error(j.error.message);
        setSlots(j.data.slots);
      })
      .catch((e) => alive && setError(e.message || "Não foi possível carregar os horários."));
    return () => {
      alive = false;
    };
  }, [date, professionalId, serviceId]);

  useEffect(() => {
    if (!date || !scroller.current) return;
    scroller.current.querySelector<HTMLElement>(`[data-day="${date}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [date, available]);

  const scrollBy = (d: number) => scroller.current?.scrollBy({ left: d * 280, behavior: "smooth" });
  const groups = useMemo(() => {
    if (!slots) return [];
    const g: [string, Slot[]][] = [
      ["Manhã", slots.filter((s) => s.slot_label < "12:00")],
      ["Tarde", slots.filter((s) => s.slot_label >= "12:00" && s.slot_label < "18:00")],
      ["Noite", slots.filter((s) => s.slot_label >= "18:00")],
    ];
    return g.filter(([, l]) => l.length);
  }, [slots]);

  if (error) return <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{error}</p>;

  const noDays = available && Object.keys(available).length === 0;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="label !mb-0">Data</h3>
        <div className="hidden gap-1 sm:flex">
          <button type="button" onClick={() => scrollBy(-1)} className="grid h-8 w-8 place-items-center rounded-full border border-white/10 hover:border-gold/50" aria-label="Dias anteriores">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => scrollBy(1)} className="grid h-8 w-8 place-items-center rounded-full border border-white/10 hover:border-gold/50" aria-label="Próximos dias">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div ref={scroller} className="scrollbar-none -mx-5 mt-3 flex snap-x gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0" role="listbox" aria-label="Escolha a data">
        {days.map((d) => {
          const dt = new Date(d + "T12:00:00Z");
          const count = available?.[d] ?? 0;
          const disabled = !available || !count;
          const active = d === date;
          return (
            <button
              key={d}
              data-day={d}
              type="button"
              role="option"
              aria-selected={active}
              disabled={disabled}
              onClick={() => onDate(d)}
              className={`relative flex w-[68px] shrink-0 snap-start flex-col items-center rounded-2xl border py-3 transition-all ${
                active
                  ? "border-gold bg-gold text-ink shadow-[0_8px_24px_-8px_rgba(201,164,92,.6)]"
                  : disabled
                    ? "border-white/[0.04] text-ash/40"
                    : "border-white/10 bg-white/[0.02] hover:border-gold/50"
              }`}
            >
              <span className="text-[11px] font-semibold uppercase">{d === today ? "Hoje" : WEEKDAYS_SHORT[dt.getUTCDay()]}</span>
              <span className="font-display text-2xl leading-tight">{dt.getUTCDate()}</span>
              <span className="text-[10px] uppercase">{MONTHS[dt.getUTCMonth()]}</span>
              {!available && <span className="absolute inset-0 animate-pulse rounded-2xl bg-white/[0.03]" />}
            </button>
          );
        })}
      </div>

      <h3 className="label mt-8">Horários disponíveis</h3>
      {noDays ? (
        <p className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-sm text-ash">
          Não há horários livres nos próximos dias para esta combinação. Tente outro profissional ou fale conosco pelo WhatsApp.
        </p>
      ) : !slots ? (
        <div className="flex items-center gap-2 py-6 text-sm text-ash">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando horários…
        </div>
      ) : slots.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-sm text-ash">Nenhum horário livre nesta data. Escolha outro dia.</p>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={date} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            {groups.map(([label, list]) => (
              <div key={label}>
                <p className="mb-2 text-xs text-ash">{label}</p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {list.map((s) => {
                    const active = slot?.slot_start === s.slot_start;
                    return (
                      <motion.button
                        key={s.slot_start}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onSlot(s)}
                        aria-pressed={active}
                        className={`h-11 rounded-xl border text-sm font-semibold transition-colors ${
                          active ? "border-gold bg-gold text-ink" : "border-white/10 bg-white/[0.02] hover:border-gold/60 hover:text-gold-light"
                        }`}
                      >
                        {s.slot_label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
