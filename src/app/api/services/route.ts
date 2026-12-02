import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serviceSchema } from "@/lib/validation";

/** GET /api/services — serviços ativos (admin vê também inativos). ?featured=true */
export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const supabase = await createSupabaseServerClient();
  let q = supabase.from("services").select("*").order("sort_order").order("name");
  if (url.searchParams.get("featured") === "true") q = q.eq("is_featured", true);
  return ok(unwrap(await q));
});

/** POST /api/services — cadastra serviço (admin). */
export const POST = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, serviceSchema);
  return ok(unwrap(await supabase.from("services").insert(input).select().single()), 201);
});
