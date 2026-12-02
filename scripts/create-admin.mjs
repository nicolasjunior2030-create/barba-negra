#!/usr/bin/env node
/**
 * Cria (ou promove) um usuário administrador do painel.
 *
 *   node --env-file=.env.local scripts/create-admin.mjs email@dominio.com "SenhaForte123" "Nome"
 *
 * Requer SUPABASE_SERVICE_ROLE_KEY (somente no seu computador/servidor — nunca no navegador).
 * Se o usuário já existir, apenas o adiciona à tabela admin_users.
 */
import { createClient } from "@supabase/supabase-js";

const [email, password, name] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

if (!email) {
  console.error('Uso: node --env-file=.env.local scripts/create-admin.mjs <email> [senha] [nome]');
  process.exit(1);
}
if (!url || !key) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u || data.users.length < 200) return u;
  }
}

let user = await findUser(email);
if (!user) {
  if (!password || password.length < 8) {
    console.error("Usuário não existe: informe uma senha com pelo menos 8 caracteres.");
    process.exit(1);
  }
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    console.error("Erro ao criar usuário:", error.message);
    process.exit(1);
  }
  user = data.user;
  console.log("✔ Usuário criado:", email);
} else {
  console.log("• Usuário já existe:", email);
}

const { error } = await supabase.from("admin_users").upsert({ user_id: user.id, name: name ?? null });
if (error) {
  console.error("Erro ao registrar administrador:", error.message);
  process.exit(1);
}
console.log("✔ Acesso de administrador liberado. Entre em /admin/login");
