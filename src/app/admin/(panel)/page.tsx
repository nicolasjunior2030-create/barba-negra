import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Dashboard } from "@/components/admin/Dashboard";

export const metadata = { title: "Visão geral" };

/** Checklist do que ainda falta o proprietário confirmar. */
export default async function AdminHome() {
  const supabase = await createSupabaseServerClient();
  const [{ data: s }, { count: services }, { count: pros }, { data: hours }, { count: demo }] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("services").select("id", { count: "exact", head: true }),
    supabase.from("professionals").select("id", { count: "exact", head: true }),
    supabase.from("business_hours").select("is_open"),
    supabase.from("gallery_photos").select("id", { count: "exact", head: true }).eq("is_demo", true),
  ]);
  const pending = [
    !s?.address && { label: "Endereço da barbearia", href: "/admin/configuracoes" },
    !s?.whatsapp && { label: "WhatsApp (ativa o botão flutuante)", href: "/admin/configuracoes" },
    !(hours ?? []).some((h: { is_open: boolean }) => h.is_open) && { label: "Horários de funcionamento", href: "/admin/horarios" },
    !services && { label: "Serviços e preços", href: "/admin/servicos" },
    !pros && { label: "Profissionais", href: "/admin/profissionais" },
    !!demo && { label: `Substituir ${demo} foto(s) de demonstração da galeria`, href: "/admin/galeria" },
    !s?.about && { label: "Texto de apresentação da barbearia", href: "/admin/configuracoes" },
  ].filter(Boolean) as { label: string; href: string }[];
  return <Dashboard pending={pending} timezone={s?.timezone ?? "America/Sao_Paulo"} />;
}
