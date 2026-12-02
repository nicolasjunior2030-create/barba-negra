import { handler, ok, requireAdmin, unwrap } from "@/lib/api";

/** GET /api/clients — clientes (admin). ?q=busca por nome ou número */
export const GET = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const term = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  let q = supabase.from("clients").select("*, appointments(count)").order("name").limit(500);
  if (term) {
    const digits = term.replace(/\D/g, "");
    const safe = term.replace(/[%,()*]/g, " ");
    q = digits.length >= 3 ? q.or(`name.ilike.%${safe}%,whatsapp.ilike.%${digits}%`) : q.ilike("name", `%${safe}%`);
  }
  return ok(unwrap(await q));
});
