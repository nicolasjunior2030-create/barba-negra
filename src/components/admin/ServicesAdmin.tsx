"use client";
import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api } from "./client";
import { Empty, Field, Modal, PageHeader, Spinner, Toggle, useToast } from "./ui";
import type { Service } from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/Button";

type Form = { id?: string; name: string; description: string; category: string; duration_minutes: number; price: string; is_featured: boolean; active: boolean; sort_order: number };
const blank: Form = { name: "", description: "", category: "", duration_minutes: 30, price: "", is_featured: false, active: true, sort_order: 0 };

export function ServicesAdmin() {
  const toast = useToast();
  const [list, setList] = useState<Service[] | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<Service[]>("/api/services").then(setList).catch((e) => toast(false, e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const { id, ...rest } = form;
    const body = { ...rest, description: rest.description || null, category: rest.category || null, price: rest.price === "" ? null : Number(rest.price.replace(",", ".")) };
    try {
      await api(id ? `/api/services/${id}` : "/api/services", { method: id ? "PATCH" : "POST", body });
      toast(true, "Serviço salvo.");
      setForm(null);
      load();
    } catch (err) {
      toast(false, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(s: Service) {
    if (!confirm(`Excluir o serviço “${s.name}”?`)) return;
    try {
      await api(`/api/services/${s.id}`, { method: "DELETE" });
      toast(true, "Serviço excluído.");
      load();
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  const up = (p: Partial<Form>) => form && setForm({ ...form, ...p });

  return (
    <>
      <PageHeader title="Serviços e preços" text="Preço vazio aparece no site como “a confirmar”. Profissionais podem ter preço próprio." action={<Button size="sm" onClick={() => setForm(blank)}><Plus className="h-4 w-4" /> Novo serviço</Button>} />
      {!list ? <Spinner /> : list.length === 0 ? <Empty>Nenhum serviço cadastrado.</Empty> : (
        <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
          <table className="w-full text-sm">
            <thead className="bg-white/[0.03] text-left text-[11px] uppercase tracking-wider text-ash">
              <tr><th className="p-3">Serviço</th><th className="hidden p-3 sm:table-cell">Duração</th><th className="p-3 text-right">Preço</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className={`border-t border-white/[0.05] ${s.active ? "" : "opacity-50"}`}>
                  <td className="p-3">
                    <p className="flex items-center gap-1.5 font-medium">{s.is_featured && <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-label="Destaque" />}{s.name}</p>
                    <p className="text-xs text-ash">{[s.category, !s.active && "inativo"].filter(Boolean).join(" · ")}<span className="sm:hidden"> {formatDuration(s.duration_minutes)}</span></p>
                  </td>
                  <td className="hidden p-3 text-ash sm:table-cell">{formatDuration(s.duration_minutes)}</td>
                  <td className="p-3 text-right tabular-nums">{formatPrice(s.price)}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/5" aria-label={`Editar ${s.name}`} onClick={() => setForm({ id: s.id, name: s.name, description: s.description ?? "", category: s.category ?? "", duration_minutes: s.duration_minutes, price: s.price != null ? String(s.price) : "", is_featured: s.is_featured, active: s.active, sort_order: s.sort_order })}><Pencil className="h-4 w-4" /></button>
                      <button className="grid h-8 w-8 place-items-center rounded-full text-danger hover:bg-danger/10" aria-label={`Excluir ${s.name}`} onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Editar serviço" : "Novo serviço"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Nome"><input className="field" value={form.name} onChange={(e) => up({ name: e.target.value })} required minLength={2} maxLength={80} /></Field>
            <Field label="Descrição"><textarea className="field min-h-20" value={form.description} onChange={(e) => up({ description: e.target.value })} maxLength={500} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Duração (min)"><input type="number" min={5} max={480} step={5} className="field" value={form.duration_minutes} onChange={(e) => up({ duration_minutes: Number(e.target.value) })} required /></Field>
              <Field label="Preço (R$)" hint="Vazio = a confirmar"><input className="field" inputMode="decimal" value={form.price} onChange={(e) => up({ price: e.target.value })} placeholder="0,00" /></Field>
              <Field label="Categoria"><input className="field" value={form.category} onChange={(e) => up({ category: e.target.value })} maxLength={40} placeholder="Ex.: Cabelo" /></Field>
              <Field label="Ordem"><input type="number" min={0} className="field" value={form.sort_order} onChange={(e) => up({ sort_order: Number(e.target.value) })} /></Field>
            </div>
            <div className="flex flex-wrap gap-6 pt-1">
              <Toggle checked={form.active} onChange={(v) => up({ active: v })} label="Ativo" />
              <Toggle checked={form.is_featured} onChange={(v) => up({ is_featured: v })} label="Destaque na página inicial" />
            </div>
            <Button type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
