import "server-only";
import { cache } from "react";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type { BusinessHour, GalleryPhoto, Professional, Review, Service, Settings } from "@/lib/types";

const PRO_SELECT =
  "*, professional_services(service_id, price, duration_minutes, services(*)), professional_schedules(weekday, is_working, start_time, end_time, break_start, break_end)";

function must<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Falha ao carregar ${what}: ${res.error.message}`);
  return res.data as T;
}

export const getSettings = cache(async (): Promise<Settings> => {
  const res = await createSupabasePublicClient().from("settings").select("*").eq("id", 1).single();
  return must(res, "configurações");
});

export const getServices = cache(async (): Promise<Service[]> => {
  const res = await createSupabasePublicClient().from("services").select("*").eq("active", true).order("sort_order").order("name");
  return must(res, "serviços");
});

export const getProfessionals = cache(async (): Promise<Professional[]> => {
  const res = await createSupabasePublicClient().from("professionals").select(PRO_SELECT).order("sort_order").order("name");
  const list = must(res, "profissionais") as Professional[];
  // apenas serviços ativos
  return list.map((p) => ({
    ...p,
    professional_services: (p.professional_services ?? []).filter((s) => s.services?.active),
  }));
});

export const getProfessionalBySlug = cache(async (slug: string) => {
  const list = await getProfessionals();
  return list.find((p) => p.slug === slug) ?? null;
});

export const getGallery = cache(async (): Promise<GalleryPhoto[]> => {
  const res = await createSupabasePublicClient()
    .from("gallery_photos")
    .select("*")
    .eq("published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  return must(res, "galeria");
});

export const getReviews = cache(async (): Promise<Review[]> => {
  const res = await createSupabasePublicClient()
    .from("reviews")
    .select("*")
    .eq("published", true)
    .order("review_date", { ascending: false, nullsFirst: false })
    .limit(12);
  return must(res, "avaliações");
});

export const getBusinessHours = cache(async (): Promise<BusinessHour[]> => {
  const res = await createSupabasePublicClient().from("business_hours").select("*").order("weekday");
  return must(res, "horários");
});
