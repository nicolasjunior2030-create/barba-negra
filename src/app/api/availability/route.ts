import { ApiError, handler, ok, parse, rateLimit, unwrap } from "@/lib/api";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { availabilityQuerySchema } from "@/lib/validation";

/**
 * GET /api/availability
 *  ?professional_id&service_id&date=AAAA-MM-DD       → horários livres do dia
 *  ?professional_id&service_id&from=…&to=…           → dias com horários livres
 */
export const GET = handler(async (req: Request) => {
  await rateLimit("availability", 120, 60_000);
  const q = parse(availabilityQuerySchema, Object.fromEntries(new URL(req.url).searchParams));
  const supabase = createSupabasePublicClient();
  if (q.date) {
    const slots = unwrap(
      await supabase.rpc("get_available_slots", {
        p_professional_id: q.professional_id,
        p_service_id: q.service_id,
        p_date: q.date,
      }),
    );
    return ok({ date: q.date, slots });
  }
  if (q.from && q.to) {
    if (q.to < q.from) throw new ApiError(422, "INVALID_RANGE", "Período inválido.");
    const days = unwrap(
      await supabase.rpc("get_available_dates", {
        p_professional_id: q.professional_id,
        p_service_id: q.service_id,
        p_from: q.from,
        p_to: q.to,
      }),
    );
    return ok({ from: q.from, to: q.to, days });
  }
  throw new ApiError(422, "VALIDATION_ERROR", "Informe date ou from/to.");
});
