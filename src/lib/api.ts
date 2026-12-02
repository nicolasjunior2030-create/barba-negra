import "server-only";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

/** Mensagens amigáveis para os códigos de erro lançados pelas funções do banco. */
const DB_ERRORS: Record<string, [number, string]> = {
  SLOT_UNAVAILABLE: [409, "Este horário acabou de ser reservado ou não está mais disponível. Escolha outro horário."],
  INVALID_NAME: [422, "Informe um nome válido."],
  INVALID_WHATSAPP: [422, "WhatsApp inválido. Informe DDD + número."],
  INVALID_NOTES: [422, "Observação muito longa."],
  TOO_MANY_APPOINTMENTS: [429, "Você já possui o número máximo de agendamentos ativos. Cancele ou aguarde um atendimento."],
  NOT_FOUND: [404, "Agendamento não encontrado."],
  NOT_CANCELLABLE: [409, "Este agendamento não pode mais ser alterado."],
  TOO_LATE: [409, "O prazo para cancelar ou remarcar online já passou. Fale com a barbearia pelo WhatsApp."],
  FORBIDDEN: [403, "Acesso negado."],
  INVALID_RANGE: [422, "Período inválido."],
};

type PgError = { code?: string; message?: string; details?: string; hint?: string };

export function fromDbError(e: PgError): ApiError {
  const known = e.message && DB_ERRORS[e.message];
  if (known) return new ApiError(known[0], e.message!, known[1]);
  switch (e.code) {
    case "23505":
      return new ApiError(409, "DUPLICATE", "Já existe um registro com esses dados (verifique nome/slug/WhatsApp).");
    case "23503":
      return new ApiError(409, "IN_USE", "Este registro está vinculado a outros dados (ex.: agendamentos) e não pode ser excluído. Desative-o em vez de excluir.");
    case "23514":
    case "22P02":
    case "22007":
    case "22008":
      return new ApiError(422, "INVALID_DATA", "Dados inválidos.");
    case "23P01":
      return new ApiError(409, "SLOT_UNAVAILABLE", DB_ERRORS.SLOT_UNAVAILABLE[1]);
    case "42501":
      return new ApiError(403, "FORBIDDEN", "Acesso negado.");
    case "PGRST116":
      return new ApiError(404, "NOT_FOUND", "Registro não encontrado.");
  }
  console.error("[db]", e);
  return new ApiError(500, "DB_ERROR", "Erro ao acessar o banco de dados.");
}

/** Lança ApiError se a resposta do Supabase tiver erro; devolve os dados. */
export function unwrap<T>(res: { data: T | null; error: PgError | null }): NonNullable<T> {
  if (res.error) throw fromDbError(res.error);
  return res.data as NonNullable<T>;
}

/** Igual a unwrap, mas para consultas que podem não encontrar o registro (maybeSingle). */
export function unwrapMaybe<T>(res: { data: T | null; error: PgError | null }): T | null {
  if (res.error) throw fromDbError(res.error);
  return res.data;
}

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Envolve um handler com tratamento padronizado de erros. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json(
          { error: { code: err.code, message: err.message, details: err.details } },
          { status: err.status, headers: { "Cache-Control": "no-store" } },
        );
      }
      console.error("[api]", err);
      return NextResponse.json({ error: { code: "INTERNAL", message: "Erro interno." } }, { status: 500 });
    }
  };
}

export async function parseJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 100_000) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Requisição muito grande.");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Corpo da requisição inválido (JSON esperado).");
  }
  return parse(schema, body);
}

export function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const r = schema.safeParse(value);
  if (!r.success) {
    const first = r.error.issues[0];
    throw new ApiError(422, "VALIDATION_ERROR", first?.message ?? "Dados inválidos.", r.error.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message,
    })));
  }
  return r.data;
}

export function uuidParam(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
    throw new ApiError(400, "INVALID_ID", "Identificador inválido.");
  return id;
}

// ------------------------------------------------------------------ segurança

/**
 * Bloqueia requisições de escrita vindas de outros sites (CSRF) quando a
 * autenticação é por cookie. Integrações com Bearer token não usam cookies.
 */
export async function assertSameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  if (req.headers.get("authorization")) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // clientes não-navegador
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  try {
    if (new URL(origin).host !== host) throw new Error();
  } catch {
    throw new ApiError(403, "FORBIDDEN_ORIGIN", "Origem não permitida.");
  }
}

/** Exige usuário autenticado e cadastrado em admin_users. */
export async function requireAdmin(req: Request) {
  await assertSameOrigin(req);
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new ApiError(401, "UNAUTHENTICATED", "Faça login para continuar.");
  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error) throw fromDbError(error);
  if (!isAdmin) throw new ApiError(403, "FORBIDDEN", "Seu usuário não tem permissão de administrador.");
  return { supabase, user: auth.user };
}

// Limitador simples em memória (por instância). Para várias instâncias,
// combine com o firewall/rate limit da hospedagem (ver README).
const buckets = new Map<string, { count: number; reset: number }>();

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const b = buckets.get(id);
  if (!b || b.reset < now) {
    buckets.set(id, { count: 1, reset: now + windowMs });
  } else if (++b.count > limit) {
    throw new ApiError(429, "RATE_LIMITED", "Muitas tentativas. Aguarde alguns minutos e tente novamente.");
  }
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
}
