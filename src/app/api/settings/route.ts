import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { settingsSchema } from "@/lib/validation";

/** GET /api/settings — configurações públicas da barbearia. */
export const GET = handler(async () => {
  const supabase = await createSupabaseServerClient();
  return ok(unwrap(await supabase.from("settings").select("*").eq("id", 1).single()));
});

/** PUT /api/settings — atualiza configurações (admin). Aceita campos parciais. */
export const PUT = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, settingsSchema.partial());
  return ok(unwrap(await supabase.from("settings").update(input).eq("id", 1).select().single()));
});
export const PATCH = PUT;
