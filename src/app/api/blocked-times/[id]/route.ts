import { ApiError, handler, ok, requireAdmin, unwrap, uuidParam } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const del = unwrap(await supabase.from("blocked_times").delete().eq("id", id).select("id"));
  if (!del.length) throw new ApiError(404, "NOT_FOUND", "Bloqueio não encontrado.");
  return ok({ deleted: true });
});
