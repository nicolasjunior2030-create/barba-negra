"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { CalendarClock, Loader2, XCircle } from "lucide-react";
import type { PublicAppointment, Slot } from "@/lib/types";
import { STATUS_LABEL, formatDateTime, formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { DateTimePicker } from "./DateTimePicker";

export function ManageAppointment({ initial, windowDays, serviceId }: { initial: PublicAppointment; windowDays: number; serviceId: string }) {
  const [a, setA] = useState(initial);
  const [mode, setMode] = useState<"view" | "reschedule" | "cancel">("view");
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function call(method: "DELETE" | "PATCH", body?: unknown) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/appointments/manage/${a.token}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error?.message ?? "Não foi possível concluir.");
      setA(j.data);
      setMode("view");
      setSlot(null);
      setMsg({ ok: true, text: method === "DELETE" ? "Agendamento cancelado." : "Agendamento remarcado com sucesso!" });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const statusColor =
    a.status === "confirmed" ? "border-success/30 bg-success/10 text-success" : a.status === "cancelled" ? "border-danger/30 bg-danger/10 text-danger" : "border-white/10 text-ash";

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">Seu agendamento</p>
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusColor}`}>{STATUS_LABEL[a.status]}</span>
        </div>
        <h1 className="mt-4 font-display text-3xl first-letter:uppercase sm:text-4xl">{formatDateTime(a.starts_at, a.timezone)}</h1>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          {[
            ["Serviço", a.service.name],
            ["Profissional", a.professional.name],
            ["Cliente", a.client.name],
            ["WhatsApp", a.client.whatsapp_masked],
            ["Valor", formatPrice(a.price)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-ash">{k}</dt>
              <dd className="mt-0.5 font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <AnimatePresence>
          {msg && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className={`mt-6 rounded-xl border p-4 text-sm ${msg.ok ? "border-success/30 bg-success/10 text-success" : "border-danger/30 bg-danger/10 text-danger"}`}
            >
              {msg.text}
            </motion.p>
          )}
        </AnimatePresence>

        {a.can_change && mode === "view" && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button onClick={() => setMode("reschedule")}>
              <CalendarClock className="h-4 w-4" /> Remarcar
            </Button>
            <Button variant="danger" onClick={() => setMode("cancel")}>
              <XCircle className="h-4 w-4" /> Cancelar
            </Button>
          </div>
        )}
        {!a.can_change && a.status === "confirmed" && (
          <p className="mt-8 text-sm text-ash">O prazo para alterações online já passou. Para mudanças, fale com a barbearia pelo WhatsApp.</p>
        )}

        {mode === "cancel" && (
          <div className="mt-8 rounded-xl border border-danger/30 p-5">
            <p className="font-semibold">Deseja realmente cancelar este horário?</p>
            <p className="mt-1 text-sm text-ash">O horário ficará livre para outros clientes.</p>
            <div className="mt-5 flex gap-3">
              <Button variant="danger" disabled={busy} onClick={() => call("DELETE")}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sim, cancelar
              </Button>
              <Button variant="ghost" onClick={() => setMode("view")}>Voltar</Button>
            </div>
          </div>
        )}
      </div>

      {mode === "reschedule" && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card mt-6 p-6 sm:p-8">
          <h2 className="mb-6 font-display text-2xl">Escolha o novo horário</h2>
          <DateTimePicker
            professionalId={a.professional.id}
            serviceId={serviceId}
            timezone={a.timezone}
            windowDays={windowDays}
            date={date}
            slot={slot}
            onDate={(d) => {
              setDate(d);
              setSlot(null);
            }}
            onSlot={setSlot}
          />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button disabled={!slot || busy} onClick={() => slot && call("PATCH", { starts_at: slot.slot_start })}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Confirmar novo horário
            </Button>
            <Button variant="ghost" onClick={() => setMode("view")}>Cancelar remarcação</Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
