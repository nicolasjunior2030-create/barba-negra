import { ApiError, handler, ok, parseJson, requireAdmin, unwrap, unwrapMaybe, uuidParam } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, reviewSchema.partial());
  const data = unwrapMaybe(await supabase.from("reviews").update(input).eq("id", id).select().maybeSingle());
  if (!data) throw new ApiError(404, "NOT_FOUND", "Avaliação não encontrada.");
  return ok(data);
});

export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const del = unwrap(await supabase.from("reviews").delete().eq("id", id).select("id"));
  if (!del.length) throw new ApiError(404, "NOT_FOUND", "Avaliação não encontrada.");
  return ok({ deleted: true });
});
