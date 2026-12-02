import { assertSameOrigin, handler, ok, parseJson, rateLimit, unwrap, uuidParam } from "@/lib/api";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { rescheduleSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ token: string }> };

/** GET /api/appointments/manage/:token — consulta o agendamento pelo link privado do cliente. */
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  await rateLimit("manage:get", 60, 60_000);
  const token = uuidParam((await params).token);
  return ok(unwrap(await createSupabasePublicClient().rpc("get_appointment_by_token", { p_token: token })));
});

/** DELETE /api/appointments/manage/:token — cancela. */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  await assertSameOrigin(req);
  await rateLimit("manage:write", 10, 10 * 60_000);
  const token = uuidParam((await params).token);
  return ok(unwrap(await createSupabasePublicClient().rpc("cancel_appointment_by_token", { p_token: token })));
});

/** PATCH /api/appointments/manage/:token — remarca. Body: { starts_at, professional_id? } */
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  await assertSameOrigin(req);
  await rateLimit("manage:write", 10, 10 * 60_000);
  const token = uuidParam((await params).token);
  const input = await parseJson(req, rescheduleSchema);
  return ok(
    unwrap(
      await createSupabasePublicClient().rpc("reschedule_appointment_by_token", {
        p_token: token,
        p_starts_at: input.starts_at,
        p_professional_id: input.professional_id ?? null,
      }),
    ),
  );
});
