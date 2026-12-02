"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, MessageCircle, Plus, UserX, X } from "lucide-react";
import { api } from "./client";
import { Empty, Field, Modal, PageHeader, Spinner, useToast } from "./ui";
import type { Appointment, AppointmentStatus, Professional, Service, Slot } from "@/lib/types";
import { STATUS_LABEL, addDaysISO, formatDateTime, formatPrice, formatTime, formatWhatsapp, localDateISO, whatsappLink } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { DateTimePicker } from "@/components/booking/DateTimePicker";
import { maskPhone } from "@/components/booking/phone";

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  confirmed: "border-gold/40 text-gold-light",
  completed: "border-success/40 text-success",
  cancelled: "border-danger/40 text-danger",
  no_show: "border-white/20 text-ash",
};

type Props = { timezone: string; windowDays: number; services: Service[]; professionals: Professional[] };

export function AppointmentsAdmin({ timezone, windowDays, services, professionals }: Props) {
  const toast = useToast();
  const today = useMemo(() => localDateISO(new Date(), timezone), [timezone]);
  const [mode, setMode] = useState<"day" | "upcoming">("day");
  const [day, setDay] = useState(today);
  const [pro, setPro] = useState("");
  const [list, setList] = useState<Appointment[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingPrice, setEditingPrice] = useState<Appointment | null>(null);

  const load = useCallback(async () => {
    setList(null);
    const p = new URLSearchParams();
    if (mode === "day") {
      // margem de 1 dia para cobrir o fuso; filtragem exata é local
      p.set("from", new Date(`${addDaysISO(day, -1)}T00:00:00Z`).toISOString());
      p.set("to", new Date(`${addDaysISO(day, 2)}T00:00:00Z`).toISOString());
    } else {
      p.set("from", new Date().toISOString());
      p.set("status", "confirmed");
      p.set("limit", "300");
    }
    if (pro) p.set("professional_id", pro);
    try {
      let l = await api<Appointment[]>(`/api/appointments?${p}`);
      if (mode === "day") l = l.filter((a) => localDateISO(new Date(a.starts_at), timezone) === day);
      setList(l);
    } catch (e) {
      toast(false, (e as Error).message);
      setList([]);
    }
  }, [mode, day, pro, timezone, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(a: Appointment, body: Record<string, unknown>, msg: string) {
    try {
      const upd = await api<Appointment>(`/api/appointments/${a.id}`, { method: "PATCH", body });
      setList((l) => l?.map((x) => (x.id === a.id ? upd : x)) ?? null);
      toast(true, msg);
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }

  const dayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
  const totals = list?.reduce(
    (acc, a) => {
      if (a.status === "completed") acc.done += Number(a.price ?? 0);
      if (a.status === "confirmed") acc.expected += Number(a.price ?? 0);
      return acc;
    },
    { done: 0, expected: 0 },
  );

  return (
    <>
      <PageHeader
        title="Agendamentos"
        text="Marque atendimentos como realizados para registrar o faturamento."
        action={
          <Button onClick={() => setCreating(true)} size="sm">
            <Plus className="h-4 w-4" /> Novo agendamento
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 rounded-full border border-white/10 p-1 self-start">
          {(["day", "upcoming"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${mode === m ? "bg-gold text-ink" : "text-ash"}`}>
              {m === "day" ? "Por dia" : "Próximos"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mode === "day" && (
            <div className="flex items-center gap-1">
              <button onClick={() => setDay(addDaysISO(day, -1))} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 hover:border-gold/50" aria-label="Dia anterior"><ChevronLeft className="h-4 w-4" /></button>
              <input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="field !h-10 !w-auto !py-0 !rounded-full" aria-label="Data" />
              <button onClick={() => setDay(addDaysISO(day, 1))} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 hover:border-gold/50" aria-label="Próximo dia"><ChevronRight className="h-4 w-4" /></button>
              {day !== today && <button onClick={() => setDay(today)} className="px-2 text-xs text-gold">Hoje</button>}
            </div>
          )}
          <select value={pro} onChange={(e) => setPro(e.target.value)} className="field !h-10 !w-auto !py-0 !rounded-full" aria-label="Profissional">
            <option value="">Todos os profissionais</option>
            {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {mode === "day" && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-display text-xl first-letter:uppercase">{dayLabel}</p>
          {totals && <p className="text-xs text-ash">Realizado: <span className="text-success">{formatPrice(totals.done)}</span> · Previsto: <span className="text-bone">{formatPrice(totals.expected)}</span></p>}
        </div>
      )}

      {!list ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty>Nenhum agendamento {mode === "day" ? "neste dia" : "futuro"}.</Empty>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {list.map((a) => {
              const wa = whatsappLink(a.clients?.whatsapp, `Olá, ${a.clients?.name?.split(" ")[0]}! Sobre seu horário na Barbearia Barba Negra em ${formatDateTime(a.starts_at, timezone)}:`);
              return (
                <motion.li key={a.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4 sm:w-48">
                    <div className="text-center">
                      <p className="font-display text-2xl leading-none text-gold-light">{formatTime(a.starts_at, timezone)}</p>
                      <p className="mt-1 text-[10px] text-ash">até {formatTime(a.ends_at, timezone)}</p>
                    </div>
                    {mode === "upcoming" && <p className="text-xs text-ash">{formatDateTime(a.starts_at, timezone, { hour: undefined, minute: undefined, weekday: "short" })}</p>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{a.clients?.name}</p>
                    <p className="text-sm text-ash">
                      {a.services?.name} · {a.professionals?.name} ·{" "}
                      <button onClick={() => setEditingPrice(a)} className="underline decoration-dotted underline-offset-2 hover:text-gold">{formatPrice(a.price)}</button>
                    </p>
                    <p className="text-xs text-ash">{formatWhatsapp(a.clients?.whatsapp)}{a.source === "admin" ? " · criado no painel" : ""}</p>
                    {a.notes && <p className="mt-1 text-xs italic text-bone/70">“{a.notes}”</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full border border-white/10 hover:border-[#25D366] hover:text-[#25D366]" aria-label="Enviar WhatsApp">
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    )}
                    {a.status !== "completed" && (
                      <button onClick={() => update(a, { status: "completed" }, "Atendimento marcado como realizado.")} className="inline-flex h-9 items-center gap-1 rounded-full border border-success/40 px-3 text-xs text-success hover:bg-success/10">
                        <Check className="h-3.5 w-3.5" /> Realizado
                      </button>
                    )}
                    {a.status === "confirmed" && (
                      <>
                        <button onClick={() => update(a, { status: "no_show" }, "Falta registrada.")} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-ash hover:text-bone" aria-label="Não compareceu" title="Não compareceu">
                          <UserX className="h-4 w-4" />
                        </button>
                        <button onClick={() => confirm("Cancelar este agendamento?") && update(a, { status: "cancelled" }, "Agendamento cancelado.")} className="grid h-9 w-9 place-items-center rounded-full border border-danger/30 text-danger hover:bg-danger/10" aria-label="Cancelar" title="Cancelar">
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    {a.status !== "confirmed" && (
                      <button onClick={() => update(a, { status: "confirmed" }, "Status revertido para confirmado.")} className="text-[11px] text-ash hover:text-gold">desfazer</button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <PriceModal a={editingPrice} onClose={() => setEditingPrice(null)} onSave={(a, price) => update(a, { price }, "Valor atualizado.").then(() => setEditingPrice(null))} />
      <CreateModal open={creating} onClose={() => setCreating(false)} onCreated={() => { setCreating(false); load(); }} services={services} professionals={professionals} timezone={timezone} windowDays={windowDays} />
    </>
  );
}

function PriceModal({ a, onClose, onSave }: { a: Appointment | null; onClose: () => void; onSave: (a: Appointment, price: number | null) => void }) {
  const [v, setV] = useState("");
  useEffect(() => setV(a?.price != null ? String(a.price) : ""), [a]);
  return (
    <Modal open={!!a} onClose={onClose} title="Valor do atendimento">
      <form onSubmit={(e) => { e.preventDefault(); if (a) onSave(a, v === "" ? null : Number(v.replace(",", "."))); }} className="space-y-4">
        <Field label="Valor cobrado (R$)" hint="Usado no cálculo do faturamento registrado.">
          <input className="field" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="0,00" />
        </Field>
        <Button type="submit">Salvar</Button>
      </form>
    </Modal>
  );
}

function CreateModal({ open, onClose, onCreated, services, professionals, timezone, windowDays }: { open: boolean; onClose: () => void; onCreated: () => void } & Omit<Props, "timezone" | "windowDays"> & { timezone: string; windowDays: number }) {
  const toast = useToast();
  const [serviceId, setServiceId] = useState("");
  const [proId, setProId] = useState("");
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const pros = professionals.filter((p) => p.is_available && p.professional_services?.some((s) => s.service_id === serviceId));

  useEffect(() => {
    if (!open) { setServiceId(""); setProId(""); setDate(null); setSlot(null); setName(""); setPhone(""); setNotes(""); }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setBusy(true);
    try {
      await api("/api/appointments", { method: "POST", body: { service_id: serviceId, professional_id: proId, starts_at: slot.slot_start, name, whatsapp: phone, notes: notes || null } });
      toast(true, "Agendamento criado.");
      onCreated();
    } catch (err) {
      toast(false, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo agendamento" wide>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Serviço">
            <select className="field" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setProId(""); setSlot(null); }} required>
              <option value="">Selecione…</option>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Profissional">
            <select className="field" value={proId} onChange={(e) => { setProId(e.target.value); setSlot(null); setDate(null); }} required disabled={!serviceId}>
              <option value="">Selecione…</option>
              {pros.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        </div>
        {serviceId && proId && (
          <DateTimePicker professionalId={proId} serviceId={serviceId} timezone={timezone} windowDays={windowDays} date={date} slot={slot} onDate={(d) => { setDate(d); setSlot(null); }} onSlot={setSlot} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do cliente"><input className="field" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></Field>
          <Field label="WhatsApp"><input className="field" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} required inputMode="tel" placeholder="(00) 00000-0000" /></Field>
        </div>
        <Field label="Observações"><input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></Field>
        <Button type="submit" disabled={!slot || busy}>{busy ? "Salvando…" : "Criar agendamento"}</Button>
      </form>
    </Modal>
  );
}
