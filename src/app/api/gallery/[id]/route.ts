import { ApiError, handler, ok, parseJson, requireAdmin, unwrap, unwrapMaybe, uuidParam } from "@/lib/api";
import { galleryPhotoSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const input = await parseJson(req, galleryPhotoSchema.partial());
  const data = unwrapMaybe(await supabase.from("gallery_photos").update(input).eq("id", id).select().maybeSingle());
  if (!data) throw new ApiError(404, "NOT_FOUND", "Foto não encontrada.");
  return ok(data);
});

/** DELETE /api/gallery/:id — remove a foto e os arquivos do Storage (admin). */
export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  const id = uuidParam((await params).id);
  const { supabase } = await requireAdmin(req);
  const photo = unwrapMaybe(
    await supabase.from("gallery_photos").select("image_path, before_image_path").eq("id", id).maybeSingle(),
  ) as { image_path: string | null; before_image_path: string | null } | null;
  if (!photo) throw new ApiError(404, "NOT_FOUND", "Foto não encontrada.");
  unwrap(await supabase.from("gallery_photos").delete().eq("id", id));
  const paths = [photo.image_path, photo.before_image_path].filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from("media").remove(paths);
  return ok({ deleted: true });
});
