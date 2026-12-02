import { handler, ok, parseJson, requireAdmin, unwrap } from "@/lib/api";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { galleryPhotoSchema } from "@/lib/validation";

/** GET /api/gallery — fotos publicadas. ?category=Barba */
export const GET = handler(async (req: Request) => {
  const category = new URL(req.url).searchParams.get("category");
  const supabase = await createSupabaseServerClient();
  let q = supabase.from("gallery_photos").select("*").order("sort_order").order("created_at", { ascending: false });
  if (category) q = q.eq("category", category);
  return ok(unwrap(await q));
});

/** POST /api/gallery — adiciona foto (admin). Envie a imagem antes por /api/upload. */
export const POST = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, galleryPhotoSchema);
  return ok(unwrap(await supabase.from("gallery_photos").insert(input).select().single()), 201);
});
