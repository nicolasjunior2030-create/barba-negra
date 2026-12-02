import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { professionalSchema, slugify } from "@/lib/validation";
import { unwrap } from "@/lib/api";

export const PROFESSIONAL_SELECT =
  "*, professional_services(service_id, price, duration_minutes, services(*)), professional_schedules(weekday, is_working, start_time, end_time, break_start, break_end)";

type Input = z.output<typeof professionalSchema>;

/** Salva serviços e agenda do profissional (substitui os existentes). */
export async function saveRelations(supabase: SupabaseClient, id: string, input: Partial<Input>) {
  if (input.services) {
    unwrap(await supabase.from("professional_services").delete().eq("professional_id", id));
    if (input.services.length) {
      unwrap(
        await supabase
          .from("professional_services")
          .insert(input.services.map((s) => ({ ...s, professional_id: id }))),
      );
    }
  }
  if (input.schedule?.length) {
    unwrap(
      await supabase
        .from("professional_schedules")
        .upsert(input.schedule.map((d) => ({ ...d, professional_id: id })), { onConflict: "professional_id,weekday" }),
    );
  }
}

export async function uniqueSlug(supabase: SupabaseClient, base: string, ignoreId?: string) {
  const root = slugify(base) || "profissional";
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    let q = supabase.from("professionals").select("id").eq("slug", slug);
    if (ignoreId) q = q.neq("id", ignoreId);
    const { data } = await q.maybeSingle();
    if (!data) return slug;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export function columns(input: Partial<Input>) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { services, schedule, ...cols } = input;
  return cols;
}
