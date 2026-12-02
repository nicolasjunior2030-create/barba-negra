"use client";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api } from "./client";
import { Empty, Field, PageHeader, Spinner, Toggle, useToast } from "./ui";
import { ScheduleEditor, t5, type DayRow } from "./ScheduleEditor";
import type { BlockedTime, BusinessHour, Professional, Settings } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/Button";

export function HoursAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState<DayRow[] | null>(null);
  const [blocks, setBlocks] = useState<BlockedTime[] | null>(null);
  const [pros, setPros] = useState<Professional[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [b, setB] = useState({ professional_id: "", start_date: "", end_date: "", allDay: true, start_time: "", end_time: "", reason: "" });

  const load = useCallback(async () => {
    try {
      const [h, bl, p, s] = await Promise.all([api<BusinessHour[]>("/api/business-hours"), api<BlockedTime[]>("/api/blocked-times"), api<Professional[]>("/api/professionals"), api<Settings>("/api/settings")]);
      setRows([0, 1, 2, 3, 4, 5, 6].map((w) => {
        const x = h.find((r) => r.weekday === w);
        return { weekday: w, on: !!x?.is_open, start: t5(x?.open_time), end: t5(x?.close_time), bStart: t5(x?.break_start), bEnd: t5(x?.break_end) };
      }));
      setBlocks(bl);
      setPros(p);
      setSettings(s);
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  async function saveHours() {
    if (!rows) return;
    setBusy(true);
    try {
      await api("/api/business-hours", {
        method: "PUT",
        body: rows.map((r) => ({ weekday: r.weekday, is_open: r.on, open_time: r.on ? r.start || null : null, close_time: r.on ? r.end || null : null, break_start: r.on ? r.bStart || null : null, break_end: r.on ? r.bEnd || null : null })),
      });
      toast(true, "Horários de funcionamento salvos.");
    } catch (e) {
      toast(false, (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveRules(patch: Partial<Settings>) {
    try {
      const s = await api<Settings>("/api/settings", { method: "PATCH", body: patch });
      setSettings(s);
      toast(true, "Regras de agendamento salvas.");
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }

  async function addBlock(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/blocked-times", {
        method: "POST",
        body: {
          professional_id: b.professional_id || null,
          start_date: b.start_date,
          end_date: b.end_date || b.start_date,
          start_time: b.allDay ? null : b.start_time,
          end_time: b.allDay ? null : b.end_time,
          reason: b.reason || null,
        },
      });
      toast(true, "Bloqueio criado.");
      setB({ ...b, start_date: "", end_date: "", reason: "" });
      load();
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  async function removeBlock(id: string) {
    try {
      await api(`/api/blocked-times/${id}`, { method: "DELETE" });
      setBlocks((l) => l?.filter((x) => x.id !== id) ?? null);
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  if (!rows || !settings) return <Spinner />;
  const tz = settings.timezone;

  return (
    <>
      <PageHeader title="Horários e bloqueios" text="Funcionamento da barbearia, intervalos, regras de agendamento, folgas e feriados." />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-display text-xl">Funcionamento da barbearia</h2>
          <p className="mb-4 mt-1 text-xs text-ash">O intervalo (ex.: almoço) bloqueia agendamentos para todos.</p>
          <ScheduleEditor rows={rows} onChange={setRows} onLabel="Aberto" />
          <Button onClick={saveHours} disabled={busy} className="mt-5">{busy ? "Salvando…" : "Salvar horários"}</Button>
        </section>

        <div className="space-y-6">
          <RulesCard settings={settings} onSave={saveRules} />

          <section className="card p-5">
            <h2 className="font-display text-xl">Bloquear horários / folgas</h2>
            <form onSubmit={addBlock} className="mt-4 space-y-4">
              <Field label="Para quem">
                <select className="field" value={b.professional_id} onChange={(e) => setB({ ...b, professional_id: e.target.value })}>
                  <option value="">Barbearia inteira (feriado, evento…)</option>
                  {pros.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="De"><input type="date" className="field" value={b.start_date} onChange={(e) => setB({ ...b, start_date: e.target.value })} required /></Field>
                <Field label="Até"><input type="date" className="field" value={b.end_date} min={b.start_date} onChange={(e) => setB({ ...b, end_date: e.target.value })} /></Field>
              </div>
              <Toggle checked={b.allDay} onChange={(v) => setB({ ...b, allDay: v })} label="Dia inteiro" />
              {!b.allDay && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Das"><input type="time" className="field" value={b.start_time} onChange={(e) => setB({ ...b, start_time: e.target.value })} required /></Field>
                  <Field label="Às"><input type="time" className="field" value={b.end_time} onChange={(e) => setB({ ...b, end_time: e.target.value })} required /></Field>
                </div>
              )}
              <Field label="Motivo (opcional)"><input className="field" value={b.reason} onChange={(e) => setB({ ...b, reason: e.target.value })} maxLength={120} placeholder="Ex.: Feriado, consulta médica" /></Field>
              <Button type="submit" variant="outline">Adicionar bloqueio</Button>
            </form>
            <h3 className="mt-8 text-xs font-bold uppercase tracking-wider text-ash">Próximos bloqueios</h3>
            {!blocks?.length ? <div className="mt-3"><Empty>Nenhum bloqueio futuro.</Empty></div> : (
              <ul className="mt-3 space-y-2">
                {blocks.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] p-3 text-sm">
                    <div>
                      <p className="font-medium">{x.professionals?.name ?? "Barbearia inteira"}{x.reason && <span className="text-ash"> · {x.reason}</span>}</p>
                      <p className="text-xs text-ash first-letter:uppercase">{formatDateTime(x.starts_at, tz, { weekday: "short", month: "short" })} → {formatDateTime(x.ends_at, tz, { weekday: "short", month: "short" })}</p>
                    </div>
                    <button onClick={() => removeBlock(x.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-danger hover:bg-danger/10" aria-label="Remover bloqueio"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function RulesCard({ settings, onSave }: { settings: Settings; onSave: (p: Partial<Settings>) => void }) {
  const [r, setR] = useState({
    slot_interval_minutes: settings.slot_interval_minutes,
    min_notice_minutes: settings.min_notice_minutes,
    booking_window_days: settings.booking_window_days,
    cancel_notice_minutes: settings.cancel_notice_minutes,
    max_active_per_client: settings.max_active_per_client,
    booking_enabled: settings.booking_enabled,
  });
  const num = (k: keyof typeof r) => (e: React.ChangeEvent<HTMLInputElement>) => setR({ ...r, [k]: Number(e.target.value) });
  return (
    <section className="card p-5">
      <h2 className="font-display text-xl">Regras de agendamento</h2>
      <form onSubmit={(e) => { e.preventDefault(); onSave(r); }} className="mt-4 space-y-4">
        <Toggle checked={r.booking_enabled} onChange={(v) => setR({ ...r, booking_enabled: v })} label="Agendamento online ativo" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Intervalo entre horários" hint="minutos (ex.: 30)"><input type="number" min={5} max={120} className="field" value={r.slot_interval_minutes} onChange={num("slot_interval_minutes")} /></Field>
          <Field label="Antecedência mínima" hint="minutos"><input type="number" min={0} className="field" value={r.min_notice_minutes} onChange={num("min_notice_minutes")} /></Field>
          <Field label="Agenda aberta por" hint="dias à frente"><input type="number" min={1} max={365} className="field" value={r.booking_window_days} onChange={num("booking_window_days")} /></Field>
          <Field label="Prazo p/ cancelar/remarcar" hint="minutos antes"><input type="number" min={0} className="field" value={r.cancel_notice_minutes} onChange={num("cancel_notice_minutes")} /></Field>
          <Field label="Agendamentos ativos por cliente" hint="limite anti-abuso"><input type="number" min={1} max={20} className="field" value={r.max_active_per_client} onChange={num("max_active_per_client")} /></Field>
        </div>
        <Button type="submit" variant="outline">Salvar regras</Button>
      </form>
    </section>
  );
}
