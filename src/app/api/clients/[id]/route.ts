import { ApiError, handler, ok, parseJson, requireAdmin, unwrap, unwrapMaybe, uuidParam } from "@/lib/api";
import { clientUpdateSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, clientUpdateSchema);
  const data = unwrapMaybe(await supabase.from("clients").update(input).eq("id", id).select().maybeSingle());
  if (!data) throw new ApiError(404, "NOT_FOUND", "Cliente não encontrado.");
  return ok(data);
});

/** DELETE /api/clients/:id — só é possível sem agendamentos vinculados (409 caso contrário). */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const del = unwrap(await supabase.from("clients").delete().eq("id", id).select("id"));
  if (!del.length) throw new ApiError(404, "NOT_FOUND", "Cliente não encontrado.");
  return ok({ deleted: true });
});
