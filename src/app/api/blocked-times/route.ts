import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { blockedTimeSchema } from "@/lib/validation";

/** GET /api/blocked-times — bloqueios futuros (admin). ?all=true inclui passados. */
export const GET = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  let q = supabase.from("blocked_times").select("*, professionals(name)").order("starts_at");
  if (new URL(req.url).searchParams.get("all") !== "true") q = q.gte("ends_at", new Date().toISOString());
  return ok(unwrap(await q));
});

/**
 * POST /api/blocked-times — cria bloqueio/folga (admin).
 * Sem start_time/end_time = dia(s) inteiro(s). professional_id nulo = barbearia inteira.
 */
export const POST = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const b = await parseJson(req, blockedTimeSchema);
  const data = unwrap(
    await supabase.rpc("admin_add_block", {
      p_professional_id: b.professional_id,
      p_start_date: b.start_date,
      p_end_date: b.end_date,
      p_start_time: b.start_time,
      p_end_time: b.end_time,
      p_reason: b.reason,
    }),
  );
  return ok(data, 201);
});
