import { ApiError, assertSameOrigin, handler, ok, parseJson, rateLimit, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { appointmentCreateSchema } from "@/lib/validation";

/** POST /api/appointments — cria agendamento (público). */
export const POST = handler(async (req: Request) => {
  await assertSameOrigin(req);
  await rateLimit("appointments:create", 8, 10 * 60_000);
  const input = await parseJson(req, appointmentCreateSchema);
  const supabase = await createSupabaseServerClient();
  const data = unwrap(
    await supabase.rpc("create_appointment", {
      p_service_id: input.service_id,
      p_professional_id: input.professional_id,
      p_starts_at: input.starts_at,
      p_client_name: input.name,
      p_client_whatsapp: input.whatsapp,
      p_notes: input.notes,
    }),
  );
  return ok(data, 201);
});

/**
 * GET /api/appointments — lista agendamentos (admin).
 *  ?from=ISO&to=ISO&status=confirmed&professional_id=…&client_id=…&limit=200
 */
export const GET = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const p = new URL(req.url).searchParams;
  let q = supabase
    .from("appointments")
    .select("*, professionals(id, name), services(id, name), clients(id, name, whatsapp)")
    .order("starts_at", { ascending: p.get("order") !== "desc" })
    .limit(Math.min(Number(p.get("limit")) || 200, 1000));
  const from = p.get("from");
  const to = p.get("to");
  if (from) q = q.gte("starts_at", from);
  if (to) q = q.lt("starts_at", to);
  const status = p.get("status");
  if (status) {
    const list = status.split(",");
    if (list.some((s) => !["confirmed", "completed", "cancelled", "no_show"].includes(s)))
      throw new ApiError(422, "VALIDATION_ERROR", "Status inválido.");
    q = q.in("status", list);
  }
  for (const k of ["professional_id", "client_id", "service_id"]) {
    const v = p.get(k);
    if (v) q = q.eq(k, v);
  }
  return ok(unwrap(await q));
});
