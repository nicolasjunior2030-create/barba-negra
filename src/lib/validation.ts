import { z } from "zod";

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Horário inválido (use HH:MM)")
  .transform((t) => t.slice(0, 5));
const nullableTime = time.nullable().optional().transform((v) => v ?? null);
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));
const price = z.coerce.number().min(0).max(100000).multipleOf(0.01).nullable().optional().transform((v) => v ?? null);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use AAAA-MM-DD)");
const httpsUrl = z.string().trim().url().startsWith("https://", "A URL deve começar com https://");
const imageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v.startsWith("https://") || v.startsWith("http://") || v.startsWith("/"), "URL de imagem inválida");
const instagram = z
  .string()
  .trim()
  .transform((v) => v.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, ""))
  .pipe(z.string().regex(/^[A-Za-z0-9._]{1,30}$/, "Usuário do Instagram inválido"))
  .nullable()
  .optional()
  .or(z.literal("").transform(() => null));

export const digitsOnly = (v: string) => v.replace(/\D/g, "");

/** Converte telefone brasileiro em 55 + DDD + número; null se inválido. */
export function normalizeWhatsapp(raw: string): string | null {
  let d = digitsOnly(raw);
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return /^55[1-9]\d\d{8,9}$/.test(d) ? d : null;
}

const whatsapp = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeWhatsapp(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "WhatsApp inválido. Informe DDD + número." });
      return z.NEVER;
    }
    return n;
  });

const optionalWhatsapp = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = normalizeWhatsapp(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Número inválido. Informe DDD + número." });
      return z.NEVER;
    }
    return n;
  });

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// ---------------------------------------------------------------- agendamento
export const appointmentCreateSchema = z.object({
  service_id: z.uuid("Serviço inválido"),
  professional_id: z.uuid("Profissional inválido"),
  starts_at: z.iso.datetime({ offset: true, message: "Horário inválido" }),
  name: z.string().trim().min(2, "Informe seu nome").max(80),
  whatsapp,
  notes: optText(500),
  // campo invisível anti-robô: deve chegar vazio
  website: z.string().max(0, "Requisição inválida").optional(),
});

export const rescheduleSchema = z.object({
  starts_at: z.iso.datetime({ offset: true, message: "Horário inválido" }),
  professional_id: z.uuid().optional(),
});

export const availabilityQuerySchema = z.object({
  professional_id: z.uuid("Profissional inválido"),
  service_id: z.uuid("Serviço inválido"),
  date: isoDate.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
});

export const appointmentAdminUpdateSchema = z
  .object({
    status: z.enum(["confirmed", "completed", "cancelled", "no_show"]).optional(),
    // .optional() externo: campo ausente continua ausente (não vira null)
    price: price.optional(),
    notes: optText(500).optional(),
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), "Nada para atualizar");

// ---------------------------------------------------------------- serviços
export const serviceSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto").max(80),
  description: optText(500),
  category: optText(40),
  duration_minutes: z.coerce.number().int().min(5, "Mínimo 5 minutos").max(480),
  price,
  is_featured: z.boolean().default(false),
  active: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

// ---------------------------------------------------------------- profissionais
const scheduleDay = z
  .object({
    weekday: z.number().int().min(0).max(6),
    is_working: z.boolean(),
    start_time: nullableTime,
    end_time: nullableTime,
    break_start: nullableTime,
    break_end: nullableTime,
  })
  .superRefine((d, ctx) => {
    if (d.is_working && (!d.start_time || !d.end_time || d.start_time >= d.end_time))
      ctx.addIssue({ code: "custom", message: "Horário de atendimento inválido", path: ["start_time"] });
    if (!!d.break_start !== !!d.break_end || (d.break_start && d.break_end && d.break_start >= d.break_end))
      ctx.addIssue({ code: "custom", message: "Intervalo inválido", path: ["break_start"] });
  });

export const professionalSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto").max(80),
  slug: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  photo_url: imageUrl.nullable().optional().or(z.literal("").transform(() => null)),
  photo_path: z.string().max(300).nullable().optional(),
  role_title: optText(60),
  bio: optText(1500),
  specialties: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  instagram,
  is_available: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  services: z
    .array(
      z.object({
        service_id: z.uuid(),
        price,
        duration_minutes: z.coerce.number().int().min(5).max(480).nullable().optional().transform((v) => v ?? null),
      }),
    )
    .max(100)
    .optional(),
  schedule: z.array(scheduleDay).max(7).optional(),
});

// ---------------------------------------------------------------- horários
export const businessHoursSchema = z.array(
  z
    .object({
      weekday: z.number().int().min(0).max(6),
      is_open: z.boolean(),
      open_time: nullableTime,
      close_time: nullableTime,
      break_start: nullableTime,
      break_end: nullableTime,
    })
    .superRefine((d, ctx) => {
      if (d.is_open && (!d.open_time || !d.close_time || d.open_time >= d.close_time))
        ctx.addIssue({ code: "custom", message: "Horário de funcionamento inválido", path: ["open_time"] });
      if (!!d.break_start !== !!d.break_end || (d.break_start && d.break_end && d.break_start >= d.break_end))
        ctx.addIssue({ code: "custom", message: "Intervalo inválido", path: ["break_start"] });
    }),
).max(7);

export const blockedTimeSchema = z
  .object({
    professional_id: z.uuid().nullable().optional().transform((v) => v ?? null),
    start_date: isoDate,
    end_date: isoDate,
    start_time: nullableTime,
    end_time: nullableTime,
    reason: optText(120),
  })
  .refine((b) => b.end_date >= b.start_date, { message: "A data final deve ser depois da inicial", path: ["end_date"] })
  .refine((b) => !!b.start_time === !!b.end_time, { message: "Informe início e fim, ou deixe ambos vazios", path: ["start_time"] });

// ---------------------------------------------------------------- galeria / avaliações / clientes
export const galleryPhotoSchema = z.object({
  title: optText(100),
  category: z.string().trim().min(1).max(40).default("Cortes"),
  image_url: imageUrl,
  image_path: z.string().max(300).nullable().optional(),
  before_image_url: imageUrl.nullable().optional().or(z.literal("").transform(() => null)),
  before_image_path: z.string().max(300).nullable().optional(),
  professional_id: z.uuid().nullable().optional().or(z.literal("").transform(() => null)),
  is_demo: z.boolean().default(false),
  published: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const reviewSchema = z.object({
  author_name: z.string().trim().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(800),
  source: optText(40),
  review_date: isoDate.nullable().optional().or(z.literal("").transform(() => null)),
  published: z.boolean().default(true),
});

export const clientUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  whatsapp: whatsapp.optional(),
  notes: optText(1000),
});

// ---------------------------------------------------------------- configurações
export const settingsSchema = z.object({
  business_name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(120),
  about: optText(3000),
  address: optText(200),
  neighborhood: optText(100),
  city: optText(100),
  state: optText(50),
  postal_code: optText(20),
  maps_url: httpsUrl.nullable().optional().or(z.literal("").transform(() => null)),
  maps_embed_url: httpsUrl
    .refine((v) => /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(v), "Use o link de incorporação do Google Maps (…/maps/embed?…)")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  phone: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const d = digitsOnly(v);
      if (d.length < 10 || d.length > 13) {
        ctx.addIssue({ code: "custom", message: "Telefone inválido" });
        return z.NEVER;
      }
      return d;
    }),
  whatsapp: optionalWhatsapp,
  whatsapp_message: z.string().trim().min(2).max(300),
  email: z.email("E-mail inválido").nullable().optional().or(z.literal("").transform(() => null)),
  instagram,
  timezone: z.string().trim().min(3).max(60),
  slot_interval_minutes: z.coerce.number().int().min(5).max(120),
  min_notice_minutes: z.coerce.number().int().min(0).max(10080),
  booking_window_days: z.coerce.number().int().min(1).max(365),
  cancel_notice_minutes: z.coerce.number().int().min(0).max(10080),
  max_active_per_client: z.coerce.number().int().min(1).max(20),
  booking_enabled: z.boolean(),
  hero_image_url: imageUrl.nullable().optional().or(z.literal("").transform(() => null)),
  logo_url: imageUrl.nullable().optional().or(z.literal("").transform(() => null)),
  seo_description: optText(300),
});
