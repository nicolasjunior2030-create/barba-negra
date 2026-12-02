import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { professionalSchema } from "@/lib/validation";
import { PROFESSIONAL_SELECT, columns, saveRelations, uniqueSlug } from "./shared";

/** GET /api/professionals — lista pública. ?available=true filtra disponíveis; ?service_id= filtra por serviço. */
export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const supabase = await createSupabaseServerClient();
  let q = supabase.from("professionals").select(PROFESSIONAL_SELECT).order("sort_order").order("name");
  if (url.searchParams.get("available") === "true") q = q.eq("is_available", true);
  let data = unwrap(await q);
  const serviceId = url.searchParams.get("service_id");
  if (serviceId)
    data = data.filter((p: { professional_services: { service_id: string }[] }) =>
      p.professional_services.some((s) => s.service_id === serviceId),
    );
  return ok(data);
});

/** POST /api/professionals — cadastra profissional (admin). */
export const POST = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, professionalSchema);
  const slug = await uniqueSlug(supabase, input.slug ?? input.name);
  const created = unwrap(await supabase.from("professionals").insert({ ...columns(input), slug }).select("id").single()) as { id: string };
  try {
    await saveRelations(supabase, created.id, input);
  } catch (e) {
    await supabase.from("professionals").delete().eq("id", created.id);
    throw e;
  }
  const full = unwrap(await supabase.from("professionals").select(PROFESSIONAL_SELECT).eq("id", created.id).single());
  return ok(full, 201);
});
