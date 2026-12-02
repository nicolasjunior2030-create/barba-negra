import { ApiError, handler, ok, requireAdmin, unwrap } from "@/lib/api";
import { addDaysISO, localDateISO } from "@/lib/format";

/** GET /api/stats?from=AAAA-MM-DD&to=AAAA-MM-DD — estatísticas e faturamento registrado (admin). */
export const GET = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const p = new URL(req.url).searchParams;
  const today = localDateISO(new Date());
  const from = p.get("from") ?? addDaysISO(today, -29);
  const to = p.get("to") ?? today;
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(from) || !re.test(to) || to < from || addDaysISO(from, 366) < to)
    throw new ApiError(422, "INVALID_RANGE", "Período inválido (máximo 1 ano).");
  return ok(unwrap(await supabase.rpc("admin_stats", { p_from: from, p_to: to })));
});
