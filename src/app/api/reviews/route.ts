import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reviewSchema } from "@/lib/validation";

/** GET /api/reviews — avaliações publicadas. */
export const GET = handler(async () => {
  const supabase = await createSupabaseServerClient();
  return ok(unwrap(await supabase.from("reviews").select("*").order("review_date", { ascending: false, nullsFirst: false })));
});

/** POST /api/reviews — registra avaliação real de cliente (admin). */
export const POST = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, reviewSchema);
  return ok(unwrap(await supabase.from("reviews").insert(input).select().single()), 201);
});
