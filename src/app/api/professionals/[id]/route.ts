import { ApiError, handler, ok, parseJson, requireAdmin, unwrap, unwrapMaybe, uuidParam } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { professionalSchema } from "@/lib/validation";
import { PROFESSIONAL_SELECT, columns, saveRelations, uniqueSlug } from "../shared";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/professionals/:id — aceita id ou slug. */
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const col = /^[0-9a-f-]{36}$/i.test(id) ? "id" : "slug";
  const data = unwrapMaybe(await supabase.from("professionals").select(PROFESSIONAL_SELECT).eq(col, id).maybeSingle());
  if (!data) throw new ApiError(404, "NOT_FOUND", "Profissional não encontrado.");
  return ok(data);
});

/** PATCH /api/professionals/:id — atualiza (admin). Campos parciais. */
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, professionalSchema.partial());
  const cols = columns(input);
  if (input.slug !== undefined || (input.name && !input.slug)) {
    if (input.slug) cols.slug = await uniqueSlug(supabase, input.slug, id);
    else delete cols.slug;
  }
  if (Object.keys(cols).length) {
    const upd = unwrap(await supabase.from("professionals").update(cols).eq("id", id).select("id"));
    if (!upd.length) throw new ApiError(404, "NOT_FOUND", "Profissional não encontrado.");
  }
  await saveRelations(supabase, id, input);
  return ok(unwrap(await supabase.from("professionals").select(PROFESSIONAL_SELECT).eq("id", id).single()));
});

/** DELETE /api/professionals/:id — exclui (admin). Com histórico de agendamentos, retorna 409. */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const prof = unwrapMaybe(await supabase.from("professionals").select("photo_path").eq("id", id).maybeSingle()) as { photo_path: string | null } | null;
  if (!prof) throw new ApiError(404, "NOT_FOUND", "Profissional não encontrado.");
  unwrap(await supabase.from("professionals").delete().eq("id", id));
  if (prof.photo_path) await supabase.storage.from("media").remove([prof.photo_path]);
  return ok({ deleted: true });
});
