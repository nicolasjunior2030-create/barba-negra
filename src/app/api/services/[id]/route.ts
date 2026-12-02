import { ApiError, handler, ok, parseJson, requireAdmin, unwrap, unwrapMaybe, uuidParam } from "@/lib/api";
import { serviceSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/services/:id (admin) */
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, serviceSchema.partial());
  const data = unwrapMaybe(await supabase.from("services").update(input).eq("id", id).select().maybeSingle());
  if (!data) throw new ApiError(404, "NOT_FOUND", "Serviço não encontrado.");
  return ok(data);
});

/** DELETE /api/services/:id (admin). Se houver agendamentos, retorna 409 — desative em vez de excluir. */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const del = unwrap(await supabase.from("services").delete().eq("id", id).select("id"));
  if (!del.length) throw new ApiError(404, "NOT_FOUND", "Serviço não encontrado.");
  return ok({ deleted: true });
});
