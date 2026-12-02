import { ApiError, handler, ok, parseJson, requireAdmin, unwrap, unwrapMaybe, uuidParam } from "@/lib/api";
import { appointmentAdminUpdateSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/appointments/:id — altera status (realizado, cancelado, falta), preço ou observação (admin). */
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, appointmentAdminUpdateSchema);
  const patch: Record<string, unknown> = { ...input };
  if (input.status === "cancelled") patch.cancelled_at = new Date().toISOString();
  const data = unwrapMaybe(
    await supabase
      .from("appointments")
      .update(patch)
      .eq("id", id)
      .select("*, professionals(id, name), services(id, name), clients(id, name, whatsapp)")
      .maybeSingle(),
  );
  if (!data) throw new ApiError(404, "NOT_FOUND", "Agendamento não encontrado.");
  return ok(data);
});

/** DELETE /api/appointments/:id — remove definitivamente (admin). Prefira cancelar. */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const del = unwrap(await supabase.from("appointments").delete().eq("id", id).select("id"));
  if (!del.length) throw new ApiError(404, "NOT_FOUND", "Agendamento não encontrado.");
  return ok({ deleted: true });
});
