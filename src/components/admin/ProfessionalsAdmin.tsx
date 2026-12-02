"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { api } from "./client";
import { Empty, Field, ImageInput, Modal, PageHeader, Spinner, Toggle, useToast } from "./ui";
import { ScheduleEditor, t5, type DayRow } from "./ScheduleEditor";
import type { BusinessHour, Professional, Service } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/site/ProfessionalCard";

type SvcRow = { on: boolean; price: string; duration: string };
type Form = {
  id?: string;
  name: string;
  slug: string;
  role_title: string;
  bio: string;
  specialties: string[];
  instagram: string;
  is_available: boolean;
  sort_order: number;
  photo_url: string | null;
  photo_path: string | null;
  services: Record<string, SvcRow>;
  schedule: DayRow[];
};

const emptySchedule = (): DayRow[] => [0, 1, 2, 3, 4, 5, 6].map((w) => ({ weekday: w, on: false, start: "", end: "", bStart: "", bEnd: "" }));

function toForm(p?: Professional, bh: BusinessHour[] = []): Form {
  const services: Record<string, SvcRow> = {};
  p?.professional_services?.forEach((s) => (services[s.service_id] = { on: true, price: s.price != null ? String(s.price) : "", duration: s.duration_minutes != null ? String(s.duration_minutes) : "" }));
  const schedule = emptySchedule().map((d) => {
    const s = p?.professional_schedules?.find((x) => x.weekday === d.weekday);
    const b = !p ? bh.find((x) => x.weekday === d.weekday) : undefined;
    if (b) return { weekday: d.weekday, on: b.is_open, start: t5(b.open_time), end: t5(b.close_time), bStart: t5(b.break_start), bEnd: t5(b.break_end) };
    return s ? { weekday: d.weekday, on: s.is_working, start: t5(s.start_time), end: t5(s.end_time), bStart: t5(s.break_start), bEnd: t5(s.break_end) } : d;
  });
  return {
    id: p?.id,
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    role_title: p?.role_title ?? "",
    bio: p?.bio ?? "",
    specialties: p?.specialties ?? [],
    instagram: p?.instagram ?? "",
    is_available: p?.is_available ?? true,
    sort_order: p?.sort_order ?? 0,
    photo_url: p?.photo_url ?? null,
    photo_path: p?.photo_path ?? null,
    services,
    schedule,
  };
}

export function ProfessionalsAdmin() {
  const toast = useToast();
  const [list, setList] = useState<Professional[] | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [form, setForm] = useState<Form | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, s, h] = await Promise.all([api<Professional[]>("/api/professionals"), api<Service[]>("/api/services"), api<BusinessHour[]>("/api/business-hours")]);
      setList(p);
      setHours(h);
      setServices(s);
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }, [toast]);
  useEffect(() => {
    load();
  }, [load]);

  async function toggleAvailable(p: Professional) {
    try {
      await api(`/api/professionals/${p.id}`, { method: "PATCH", body: { is_available: !p.is_available } });
      setList((l) => l?.map((x) => (x.id === p.id ? { ...x, is_available: !p.is_available } : x)) ?? null);
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }

  async function remove(p: Professional) {
    if (!confirm(`Excluir ${p.name}? Esta ação não pode ser desfeita.`)) return;
    try {
      await api(`/api/professionals/${p.id}`, { method: "DELETE" });
      toast(true, "Profissional excluído.");
      load();
    } catch (e) {
      toast(false, (e as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Profissionais" text="Cadastre a equipe, serviços realizados, preços e dias de atendimento." action={<Button size="sm" onClick={() => setForm(toForm(undefined, hours))}><Plus className="h-4 w-4" /> Novo profissional</Button>} />
      {!list ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty>Nenhum profissional cadastrado ainda.</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card flex gap-4 p-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl"><Avatar p={p} /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-xs text-ash">{p.role_title || "—"}</p>
                <p className="mt-1 text-xs text-ash">{p.professional_services?.length ?? 0} serviço(s) · {p.professional_schedules?.filter((s) => s.is_working).length ?? 0} dia(s)/semana</p>
                <div className="mt-3 flex items-center justify-between">
                  <Toggle checked={p.is_available} onChange={() => toggleAvailable(p)} label={p.is_available ? "Disponível" : "Indisponível"} />
                  <div className="flex gap-1">
                    <button onClick={() => setForm(toForm(p))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/5" aria-label={`Editar ${p.name}`}><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => remove(p)} className="grid h-8 w-8 place-items-center rounded-full text-danger hover:bg-danger/10" aria-label={`Excluir ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      <ProfessionalForm form={form} setForm={setForm} services={services} onSaved={() => { setForm(null); load(); }} />
    </>
  );
}

function ProfessionalForm({ form, setForm, services, onSaved }: { form: Form | null; setForm: (f: Form | null) => void; services: Service[]; onSaved: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [spec, setSpec] = useState("");
  if (!form) return <Modal open={false} onClose={() => {}} title="">{null}</Modal>;
  const up = (patch: Partial<Form>) => setForm({ ...form, ...patch });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const body = {
      name: form.name,
      slug: form.slug || undefined,
      role_title: form.role_title || null,
      bio: form.bio || null,
      specialties: form.specialties,
      instagram: form.instagram || null,
      is_available: form.is_available,
      sort_order: Number(form.sort_order) || 0,
      photo_url: form.photo_url,
      photo_path: form.photo_path,
      services: Object.entries(form.services)
        .filter(([, v]) => v.on)
        .map(([service_id, v]) => ({ service_id, price: v.price === "" ? null : Number(v.price.replace(",", ".")), duration_minutes: v.duration === "" ? null : Number(v.duration) })),
      schedule: form.schedule.map((d) => ({
        weekday: d.weekday,
        is_working: d.on,
        start_time: d.on ? d.start || null : null,
        end_time: d.on ? d.end || null : null,
        break_start: d.on ? d.bStart || null : null,
        break_end: d.on ? d.bEnd || null : null,
      })),
    };
    try {
      await api(form.id ? `/api/professionals/${form.id}` : "/api/professionals", { method: form.id ? "PATCH" : "POST", body });
      toast(true, form.id ? "Profissional atualizado." : "Profissional cadastrado.");
      onSaved();
    } catch (err) {
      toast(false, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const addSpec = () => {
    const v = spec.trim();
    if (v && !form.specialties.includes(v)) up({ specialties: [...form.specialties, v] });
    setSpec("");
  };

  return (
    <Modal open onClose={() => setForm(null)} title={form.id ? "Editar profissional" : "Novo profissional"} wide>
      <form onSubmit={save} className="space-y-6">
        <ImageInput label="Foto de perfil" round value={form.photo_url} folder="professionals" onChange={(url, path) => up({ photo_url: url, photo_path: path })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome"><input className="field" value={form.name} onChange={(e) => up({ name: e.target.value })} required minLength={2} maxLength={80} /></Field>
          <Field label="Cargo / título" hint="Ex.: Barbeiro, Barbeiro sênior"><input className="field" value={form.role_title} onChange={(e) => up({ role_title: e.target.value })} maxLength={60} /></Field>
        </div>
        <Field label="Descrição"><textarea className="field min-h-24" value={form.bio} onChange={(e) => up({ bio: e.target.value })} maxLength={1500} /></Field>
        <div>
          <span className="label">Especialidades</span>
          <div className="flex gap-2">
            <input className="field" value={spec} onChange={(e) => setSpec(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSpec(); } }} placeholder="Digite e pressione Enter" maxLength={40} />
            <Button type="button" variant="outline" onClick={addSpec}>Adicionar</Button>
          </div>
          {form.specialties.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {form.specialties.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs text-gold-light">
                  {s}
                  <button type="button" onClick={() => up({ specialties: form.specialties.filter((x) => x !== s) })} aria-label={`Remover ${s}`}><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Instagram"><input className="field" value={form.instagram} onChange={(e) => up({ instagram: e.target.value })} placeholder="@usuario" /></Field>
          <Field label="Ordem de exibição"><input type="number" min={0} className="field" value={form.sort_order} onChange={(e) => up({ sort_order: Number(e.target.value) })} /></Field>
          <div className="flex items-end pb-3"><Toggle checked={form.is_available} onChange={(v) => up({ is_available: v })} label={form.is_available ? "Disponível" : "Indisponível"} /></div>
        </div>

        <section>
          <h3 className="font-display text-lg">Serviços realizados e preços</h3>
          <p className="mb-3 text-xs text-ash">Deixe preço/duração vazios para usar o padrão do serviço.</p>
          {services.length === 0 ? (
            <p className="text-sm text-ash">Cadastre serviços primeiro em “Serviços e preços”.</p>
          ) : (
            <div className="space-y-2">
              {services.map((s) => {
                const row = form.services[s.id] ?? { on: false, price: "", duration: "" };
                const setRow = (patch: Partial<SvcRow>) => up({ services: { ...form.services, [s.id]: { ...row, ...patch } } });
                return (
                  <div key={s.id} className={`grid items-center gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_120px_110px] ${row.on ? "border-white/10" : "border-white/[0.05] opacity-70"}`}>
                    <label className="flex items-center gap-3 text-sm">
                      <input type="checkbox" checked={row.on} onChange={(e) => setRow({ on: e.target.checked })} className="h-4 w-4 accent-[#c9a45c]" />
                      <span>{s.name} <span className="text-xs text-ash">({formatPrice(s.price)} · {s.duration_minutes} min)</span></span>
                    </label>
                    {row.on && (
                      <>
                        <input className="field !py-2" inputMode="decimal" placeholder="Preço (R$)" value={row.price} onChange={(e) => setRow({ price: e.target.value })} aria-label={`Preço de ${s.name}`} />
                        <input className="field !py-2" type="number" min={5} max={480} placeholder="Min." value={row.duration} onChange={(e) => setRow({ duration: e.target.value })} aria-label={`Duração de ${s.name}`} />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h3 className="font-display text-lg">Dias e horários de atendimento</h3>
          <p className="mb-3 text-xs text-ash">Os horários livres são o cruzamento desta agenda com o funcionamento da barbearia. Folgas pontuais: use “Horários e bloqueios”.</p>
          <ScheduleEditor rows={form.schedule} onChange={(schedule) => up({ schedule })} />
        </section>

        <div className="sticky bottom-0 -mx-6 border-t border-white/[0.07] bg-coal px-6 py-4">
          <Button type="submit" disabled={busy} className="w-full sm:w-auto">{busy ? "Salvando…" : "Salvar profissional"}</Button>
        </div>
      </form>
    </Modal>
  );
}
