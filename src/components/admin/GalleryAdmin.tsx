"use client";
import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { api } from "./client";
import { Empty, Field, ImageInput, Modal, PageHeader, Spinner, Toggle, useToast } from "./ui";
import type { GalleryPhoto, Professional } from "@/lib/types";
import { Button } from "@/components/ui/Button";

const blank = { title: "", category: "Cortes", image_url: null as string | null, image_path: null as string | null, before_image_url: null as string | null, before_image_path: null as string | null, professional_id: "", published: true, sort_order: 0 };

export function GalleryAdmin() {
  const toast = useToast();
  const [list, setList] = useState<GalleryPhoto[] | null>(null);
  const [pros, setPros] = useState<Professional[]>([]);
  const [form, setForm] = useState<typeof blank | null>(null);

  const load = useCallback(async () => {
    try {
      const [g, p] = await Promise.all([api<GalleryPhoto[]>("/api/gallery"), api<Professional[]>("/api/professionals")]);
      setList(g);
      setPros(p);
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const categories = Array.from(new Set(["Cortes", "Barba", "Antes e depois", "Ambiente", ...(list ?? []).map((p) => p.category)]));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form?.image_url) return toast(false, "Envie a imagem.");
    try {
      await api("/api/gallery", { method: "POST", body: { ...form, title: form.title || null, professional_id: form.professional_id || null, is_demo: false } });
      toast(true, "Foto adicionada à galeria.");
      setForm(null);
      load();
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  async function patch(p: GalleryPhoto, body: Partial<GalleryPhoto>) {
    try {
      const u = await api<GalleryPhoto>(`/api/gallery/${p.id}`, { method: "PATCH", body });
      setList((l) => l?.map((x) => (x.id === p.id ? u : x)) ?? null);
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  async function remove(p: GalleryPhoto) {
    if (!confirm("Excluir esta foto?")) return;
    try {
      await api(`/api/gallery/${p.id}`, { method: "DELETE" });
      setList((l) => l?.filter((x) => x.id !== p.id) ?? null);
      toast(true, "Foto excluída.");
    } catch (err) {
      toast(false, (err as Error).message);
    }
  }

  const demos = list?.filter((p) => p.is_demo).length ?? 0;

  return (
    <>
      <PageHeader title="Galeria" text="Envie fotos reais dos cortes. Para antes e depois, envie as duas imagens." action={<Button size="sm" onClick={() => setForm(blank)}><Plus className="h-4 w-4" /> Adicionar foto</Button>} />
      {demos > 0 && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-gold/25 bg-gold/[0.05] p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-gold-light">{demos} imagem(ns) de demonstração ainda publicadas. Substitua pelas fotos oficiais.</p>
          <Button size="sm" variant="outline" onClick={async () => { if (!confirm("Excluir todas as imagens de demonstração?")) return; for (const p of list!.filter((x) => x.is_demo)) await api(`/api/gallery/${p.id}`, { method: "DELETE" }).catch(() => {}); load(); }}>Remover demonstrações</Button>
        </div>
      )}
      {!list ? <Spinner /> : list.length === 0 ? <Empty>Nenhuma foto na galeria.</Empty> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <div key={p.id} className={`group relative overflow-hidden rounded-xl border border-white/[0.07] bg-coal ${p.published ? "" : "opacity-50"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image_url} alt={p.title ?? ""} className="aspect-[4/5] w-full object-cover" loading="lazy" />
              <div className="absolute inset-x-0 top-0 flex justify-between p-2">
                {p.is_demo ? <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-bold text-gold">DEMO</span> : <span />}
                {p.before_image_url && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">Antes/Depois</span>}
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink to-transparent p-3 pt-10">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-gold">{p.category}</p>
                  <p className="truncate text-xs">{p.title}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => patch(p, { published: !p.published })} className="grid h-8 w-8 place-items-center rounded-full bg-ink/80" aria-label={p.published ? "Ocultar" : "Publicar"}>{p.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                  <button onClick={() => remove(p)} className="grid h-8 w-8 place-items-center rounded-full bg-ink/80 text-danger" aria-label="Excluir"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title="Adicionar foto">
        {form && (
          <form onSubmit={save} className="space-y-5">
            <ImageInput label="Foto (depois / principal)" folder="gallery" value={form.image_url} onChange={(u, p) => setForm({ ...form, image_url: u, image_path: p })} />
            <ImageInput label="Foto de antes (opcional)" folder="gallery" value={form.before_image_url} onChange={(u, p) => setForm({ ...form, before_image_url: u, before_image_path: p })} />
            <Field label="Título"><input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={100} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Categoria">
                <input className="field" list="cats" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required maxLength={40} />
                <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </Field>
              <Field label="Profissional">
                <select className="field" value={form.professional_id} onChange={(e) => setForm({ ...form, professional_id: e.target.value })}>
                  <option value="">—</option>
                  {pros.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            </div>
            <Toggle checked={form.published} onChange={(v) => setForm({ ...form, published: v })} label="Publicar no site" />
            <Button type="submit" disabled={!form.image_url}>Salvar foto</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
