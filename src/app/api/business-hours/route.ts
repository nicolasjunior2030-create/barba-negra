import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { businessHoursSchema } from "@/lib/validation";

/** GET /api/business-hours — horários de funcionamento (0 = domingo). */
export const GET = handler(async () => {
  const supabase = await createSupabaseServerClient();
  return ok(unwrap(await supabase.from("business_hours").select("*").order("weekday")));
});

/** PUT /api/business-hours — salva um ou mais dias (admin). */
export const PUT = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, businessHoursSchema);
  return ok(unwrap(await supabase.from("business_hours").upsert(input, { onConflict: "weekday" }).select().order("weekday")));
});
