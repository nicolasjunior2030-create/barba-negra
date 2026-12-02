import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, assertSupabaseEnv } from "@/lib/env";

/**
 * Cliente com a sessão do usuário (cookies) — usado no painel e nas rotas da API.
 * Também aceita "Authorization: Bearer <access_token>" para integrações externas.
 * As políticas RLS do banco são aplicadas em todas as consultas.
 */
export async function createSupabaseServerClient() {
  assertSupabaseEnv();
  const h = await headers();
  const bearer = h.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (bearer) {
    return createPlainClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${bearer}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // chamado em Server Component: o middleware cuida da renovação da sessão
        }
      },
    },
  });
}

/** Cliente anônimo, sem cookies — leitura pública do site. */
export function createSupabasePublicClient() {
  assertSupabaseEnv();
  return createPlainClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
