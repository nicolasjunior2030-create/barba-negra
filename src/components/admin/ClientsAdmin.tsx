"use client";
import { useCallback, useEffect, useState } from "react";
import { History, MessageCircle, Pencil, Search, Trash2 } from "lucide-react";
import { api } from "./client";
import { Empty, Field, Modal, PageHeader, Spinner, useToast } from "./ui";
import type { Appointment, Client } from "@/lib/types";
import { STATUS_LABEL, formatDateTime, formatPrice, formatWhatsapp, whatsappLink } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { maskPhone } from "@/components/booking/phone";

export function ClientsAdmin() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [list, setList] = useState<Client[] | null>(null);
  const [edit, setEdit] = useState<{ id: string; name: string; whatsapp: string; notes: string } | null>(null);
  const [history, setHistory] = useState<{ client: Client; items: Appointment[] | null } | null>(null);

  const load = useCallback((term: string) => api<Client[]>(`/api/clients?q=${encodeURIComponent(term)}`).then(setList).catch((e) => toast(false, e.message)), [toast]);
  useEffect(() => {
    const t = setTimeout(() => load(q), 250);
    return () => clearTimeout(t);
  }, [q, load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    try {
      await api(`/api/clients/${edit.id}`, { method: "PATCH", body: { name: edit.name, whatsapp: edit.whatsapp, notes: edit.notes || null } });
      toast(true, "Cliente atualizado.");
      setEdit(null);
      load(q);
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  async function remove(c: Client) {
    if (!confirm(`Excluir ${c.name}? Só é possível para clientes sem agendamentos.`)) return;
    try {
      await api(`/api/clients/${c.id}`, { method: "DELETE" });
      toast(true, "Cliente excluído.");
      load(q);
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  async function openHistory(c: Client) {
    setHistory({ client: c, items: null });
    try {
      const items = await api<Appointment[]>(`/api/appointments?client_id=${c.id}&order=desc&limit=100`);
      setHistory({ client: c, items });
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Clientes" text="Clientes são cadastrados automaticamente ao agendar." />
      <div className="relative mb-6 max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ash" />
        <input className="field !pl-11" placeholder="Buscar por nome ou número" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar clientes" />
      </div>
      {!list ? <Spinner /> : list.length === 0 ? <Empty>Nenhum cliente encontrado.</Empty> : (
        <ul className="grid gap-2 md:grid-cols-2">
          {list.map((c) => {
            const wa = whatsappLink(c.whatsapp);
            return (
              <li key={c.id} className="card flex items-center gap-3 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/10 font-display text-gold">{c.name[0]?.toUpperCase()}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="text-xs text-ash">{formatWhatsapp(c.whatsapp)} · {c.appointments?.[0]?.count ?? 0} agendamento(s)</p>
                  {c.notes && <p className="truncate text-xs italic text-bone/60">{c.notes}</p>}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openHistory(c)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/5" aria-label="Histórico"><History className="h-4 w-4" /></button>
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="grid h-8 w-8 place-items-center rounded-full hover:text-[#25D366]" aria-label="WhatsApp"><MessageCircle className="h-4 w-4" /></a>}
                  <button onClick={() => setEdit({ id: c.id, name: c.name, whatsapp: maskPhone(c.whatsapp), notes: c.notes ?? "" })} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/5" aria-label="Editar"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(c)} className="grid h-8 w-8 place-items-center rounded-full text-danger hover:bg-danger/10" aria-label="Excluir"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Editar cliente">
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Nome"><input className="field" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></Field>
            <Field label="WhatsApp"><input className="field" value={edit.whatsapp} onChange={(e) => setEdit({ ...edit, whatsapp: maskPhone(e.target.value) })} required /></Field>
            <Field label="Observações internas"><textarea className="field min-h-24" value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} maxLength={1000} placeholder="Preferências, alergias…" /></Field>
            <Button type="submit">Salvar</Button>
          </form>
        )}
      </Modal>

      <Modal open={!!history} onClose={() => setHistory(null)} title={`Histórico — ${history?.client.name ?? ""}`}>
        {!history?.items ? <Spinner /> : history.items.length === 0 ? <p className="text-sm text-ash">Sem agendamentos.</p> : (
          <ul className="divide-y divide-white/[0.06] text-sm">
            {history.items.map((a) => (
              <li key={a.id} className="py-3">
                <p className="font-medium first-letter:uppercase">{formatDateTime(a.starts_at)}</p>
                <p className="text-xs text-ash">{a.services?.name} · {a.professionals?.name} · {formatPrice(a.price)} · {STATUS_LABEL[a.status]}</p>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}
