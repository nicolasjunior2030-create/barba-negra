"use client";
import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api } from "./client";
import { Empty, Field, Modal, PageHeader, Spinner, Toggle, useToast } from "./ui";
import type { Review } from "@/lib/types";
import { Button } from "@/components/ui/Button";

type Form = { id?: string; author_name: string; rating: number; comment: string; source: string; review_date: string; published: boolean };
const blank: Form = { author_name: "", rating: 5, comment: "", source: "", review_date: "", published: true };

export function ReviewsAdmin() {
  const toast = useToast();
  const [list, setList] = useState<Review[] | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const load = useCallback(() => api<Review[]>("/api/reviews").then(setList).catch((e) => toast(false, e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const { id, ...body } = form;
    try {
      await api(id ? `/api/reviews/${id}` : "/api/reviews", { method: id ? "PATCH" : "POST", body: { ...body, source: body.source || null, review_date: body.review_date || null } });
      toast(true, "Avaliação salva.");
      setForm(null);
      load();
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }
  async function remove(r: Review) {
    if (!confirm("Excluir esta avaliação?")) return;
    await api(`/api/reviews/${r.id}`, { method: "DELETE" }).then(load).catch((e) => toast(false, e.message));
  }

  return (
    <>
      <PageHeader title="Avaliações" text="Cadastre apenas avaliações reais de clientes (ex.: copiadas do Google ou Instagram, com autorização)." action={<Button size="sm" onClick={() => setForm(blank)}><Plus className="h-4 w-4" /> Nova avaliação</Button>} />
      {!list ? <Spinner /> : list.length === 0 ? <Empty>Nenhuma avaliação cadastrada. A seção do site mostra “em breve” até que haja avaliações.</Empty> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((r) => (
            <li key={r.id} className={`card p-5 ${r.published ? "" : "opacity-50"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.author_name}</p>
                  <div className="mt-1 flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? "fill-gold text-gold" : "text-smoke"}`} />)}</div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setForm({ id: r.id, author_name: r.author_name, rating: r.rating, comment: r.comment, source: r.source ?? "", review_date: r.review_date ?? "", published: r.published })} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/5" aria-label="Editar"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(r)} className="grid h-8 w-8 place-items-center rounded-full text-danger hover:bg-danger/10" aria-label="Excluir"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <p className="mt-3 text-sm text-bone/80">“{r.comment}”</p>
              <p className="mt-2 text-xs text-ash">{[r.source, r.review_date].filter(Boolean).join(" · ")}</p>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Editar avaliação" : "Nova avaliação"}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Nome do cliente"><input className="field" value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} required minLength={2} /></Field>
            <div>
              <span className="label">Nota</span>
              <div className="flex gap-1" role="radiogroup" aria-label="Nota">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={form.rating === n} onClick={() => setForm({ ...form, rating: n })} aria-label={`${n} estrela(s)`}>
                    <Star className={`h-7 w-7 ${n <= form.rating ? "fill-gold text-gold" : "text-smoke"}`} />
                  </button>
                ))}
              </div>
            </div>
            <Field label="Comentário"><textarea className="field min-h-24" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} required minLength={3} maxLength={800} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Origem"><input className="field" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Google, Instagram…" /></Field>
              <Field label="Data"><input type="date" className="field" value={form.review_date} onChange={(e) => setForm({ ...form, review_date: e.target.value })} /></Field>
            </div>
            <Toggle checked={form.published} onChange={(v) => setForm({ ...form, published: v })} label="Publicar no site" />
            <Button type="submit">Salvar</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
