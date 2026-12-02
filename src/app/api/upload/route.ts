import { ApiError, handler, ok, requireAdmin } from "@/lib/api";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MAX = 5 * 1024 * 1024;

/** Confere a assinatura binária do arquivo (não confia só no content-type). */
function sniff(buf: Uint8Array): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  const ascii = (a: number, b: number) => String.fromCharCode(...buf.slice(a, b));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, 12))) return "image/avif";
  return null;
}

/**
 * POST /api/upload — envia imagem ao Supabase Storage (admin).
 * multipart/form-data: file (até 5 MB; JPG, PNG, WEBP, AVIF), folder ("professionals" | "gallery" | "site").
 * Resposta: { url, path }
 */
export const POST = handler(async (req: Request) => {
  const { supabase } = await requireAdmin(req);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(422, "VALIDATION_ERROR", "Selecione uma imagem.");
  if (file.size > MAX) throw new ApiError(413, "FILE_TOO_LARGE", "A imagem deve ter no máximo 5 MB.");
  const folder = String(form?.get("folder") ?? "gallery");
  if (!["professionals", "gallery", "site"].includes(folder))
    throw new ApiError(422, "VALIDATION_ERROR", "Pasta inválida.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) throw new ApiError(415, "UNSUPPORTED_TYPE", "Formato não suportado. Use JPG, PNG, WEBP ou AVIF.");
  const path = `${folder}/${new Date().getFullYear()}/${crypto.randomUUID()}.${TYPES[type]}`;
  const { error } = await supabase.storage.from("media").upload(path, bytes, {
    contentType: type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    console.error("[upload]", error);
    throw new ApiError(500, "UPLOAD_FAILED", "Falha ao enviar a imagem.");
  }
  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return ok({ url: data.publicUrl, path }, 201);
});
