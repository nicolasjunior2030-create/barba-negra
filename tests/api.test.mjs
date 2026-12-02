/**
 * Testes de integração da API (servidor Next + Supabase reais).
 *   1. npx supabase start   2. psql "$DB_URL" -f supabase/demo.sql
 *   3. node --env-file=.env.local scripts/create-admin.mjs admin@teste.local SenhaTeste123
 *   4. npm run build && npm start   5. node --env-file=.env.local tests/api.test.mjs
 */
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const EMAIL = process.env.TEST_ADMIN_EMAIL ?? "admin@teste.local";
const PASS = process.env.TEST_ADMIN_PASSWORD ?? "SenhaTeste123";
const results = [];
let ipSeq = 1;

async function call(method, path, { body, token, headers = {}, form } = {}) {
  const h = { "x-forwarded-for": `10.0.0.${ipSeq++ % 250}`, ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined) h["Content-Type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers: h, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, data: json?.data, error: json?.error };
}
function check(name, cond, info = "") {
  results.push({ name, ok: !!cond, info });
}

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const { data: login, error: loginErr } = await sb.auth.signInWithPassword({ email: EMAIL, password: PASS });
if (loginErr) throw loginErr;
const T = login.session.access_token;

// ---------- leitura pública
for (const p of ["/api/services", "/api/professionals", "/api/settings", "/api/gallery", "/api/business-hours", "/api/reviews"]) {
  const r = await call("GET", p);
  check(`GET ${p}`, r.status === 200, r.status);
}

// ---------- proteção
check("POST /api/services sem login → 401", (await call("POST", "/api/services", { body: { name: "X", duration_minutes: 30 } })).status === 401);
check("GET /api/appointments sem login → 401", (await call("GET", "/api/appointments")).status === 401);
check("GET /api/clients sem login → 401", (await call("GET", "/api/clients")).status === 401);
check("PUT /api/settings sem login → 401", (await call("PUT", "/api/settings", { body: { business_name: "Hack" } })).status === 401);
const evil = await call("POST", "/api/appointments", { body: {}, headers: { Origin: "https://site-malicioso.com" } });
check("POST com Origin externo → 403", evil.status === 403, evil.status);

// ---------- validação
const bad = await call("POST", "/api/services", { token: T, body: { name: "X", duration_minutes: 2 } });
check("Serviço inválido → 422", bad.status === 422, bad.error?.message);
check("JSON inválido → 400", (await fetch(BASE + "/api/services", { method: "POST", headers: { Authorization: `Bearer ${T}`, "Content-Type": "application/json" }, body: "{" })).status === 400);
check("UUID inválido → 400", (await call("PATCH", "/api/services/abc", { token: T, body: { name: "Y" } })).status === 400);

// ---------- serviços
const svc = await call("POST", "/api/services", { token: T, body: { name: "Teste API Serviço", duration_minutes: 30, price: 50, is_featured: false } });
check("Criar serviço", svc.status === 201, svc.error?.message);
const svcUp = await call("PATCH", `/api/services/${svc.data.id}`, { token: T, body: { price: 55.5 } });
check("Atualizar serviço", svcUp.status === 200 && Number(svcUp.data.price) === 55.5);

// ---------- profissionais
const schedule = [0, 1, 2, 3, 4, 5, 6].map((w) => ({ weekday: w, is_working: w >= 1 && w <= 5, start_time: w >= 1 && w <= 5 ? "10:00" : null, end_time: w >= 1 && w <= 5 ? "16:00" : null, break_start: null, break_end: null }));
const pro = await call("POST", "/api/professionals", {
  token: T,
  body: { name: "Teste Api Profissional", specialties: ["Teste"], services: [{ service_id: svc.data.id, price: 70 }], schedule, instagram: "@teste.api" },
});
check("Criar profissional", pro.status === 201 && pro.data.slug === "teste-api-profissional" && pro.data.instagram === "teste.api", pro.error?.message ?? pro.data?.slug);
check("Profissional com serviços", pro.data?.professional_services?.length === 1);
const pro2 = await call("POST", "/api/professionals", { token: T, body: { name: "Teste Api Profissional" } });
check("Slug único automático", pro2.data?.slug === "teste-api-profissional-2", pro2.data?.slug);
const proUp = await call("PATCH", `/api/professionals/${pro.data.id}`, { token: T, body: { bio: "Bio atualizada", is_available: true } });
check("Atualizar profissional", proUp.status === 200 && proUp.data.bio === "Bio atualizada");
check("Buscar por slug", (await call("GET", "/api/professionals/teste-api-profissional")).data?.id === pro.data.id);
check("Filtrar por serviço", (await call("GET", `/api/professionals?service_id=${svc.data.id}`)).data?.length === 1);

// ---------- disponibilidade
const tz = "America/Sao_Paulo";
const local = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);
const today = local(new Date());
const plus = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const days = await call("GET", `/api/availability?professional_id=${pro.data.id}&service_id=${svc.data.id}&from=${today}&to=${plus(today, 14)}`);
check("Dias disponíveis", days.status === 200 && days.data.days.length >= 8, days.data?.days?.length);
const day = days.data.days.find((d) => d.available_date > plus(today, 1)).available_date;
const slots = await call("GET", `/api/availability?professional_id=${pro.data.id}&service_id=${svc.data.id}&date=${day}`);
check("Horários do dia (10h–16h ∩ almoço 12–13h → 10)", slots.data.slots.length === 10, slots.data.slots.length);
check("Disponibilidade sem parâmetros → 422", (await call("GET", "/api/availability?professional_id=x")).status === 422);

// ---------- agendamento público
const slot = slots.data.slots[2];
const booking = { service_id: svc.data.id, professional_id: pro.data.id, starts_at: slot.slot_start, name: "Cliente API", whatsapp: "(11) 97777-6666", notes: "teste" };
const appt = await call("POST", "/api/appointments", { body: booking });
check("Criar agendamento", appt.status === 201 && appt.data.status === "confirmed" && Number(appt.data.price) === 70, appt.error?.message);
const dup = await call("POST", "/api/appointments", { body: { ...booking, whatsapp: "11966665555", name: "Outro Cliente" } });
check("Horário duplicado → 409", dup.status === 409 && dup.error.code === "SLOT_UNAVAILABLE", dup.status);
const slots2 = await call("GET", `/api/availability?professional_id=${pro.data.id}&service_id=${svc.data.id}&date=${day}`);
check("Horário ocupado some da lista", !slots2.data.slots.some((s) => s.slot_start === slot.slot_start) && slots2.data.slots.length === slots.data.slots.length - 1);
check("WhatsApp inválido → 422", (await call("POST", "/api/appointments", { body: { ...booking, starts_at: slots.data.slots[5].slot_start, whatsapp: "123" } })).status === 422);
check("Honeypot preenchido → 422", (await call("POST", "/api/appointments", { body: { ...booking, starts_at: slots.data.slots[5].slot_start, website: "spam" } })).status === 422);

// corrida: 5 requisições simultâneas para o mesmo horário → só 1 vence
const race = await Promise.all([0, 1, 2, 3, 4].map((i) => call("POST", "/api/appointments", { body: { ...booking, starts_at: slots.data.slots[8].slot_start, whatsapp: `1198888000${i}`, name: `Corrida ${i}` } })));
check("Concorrência: apenas 1 de 5 confirma", race.filter((r) => r.status === 201).length === 1 && race.filter((r) => r.status === 409).length === 4, race.map((r) => r.status).join(","));

// ---------- gerenciar pelo token
const tk = appt.data.token;
const g = await call("GET", `/api/appointments/manage/${tk}`);
check("Consultar por token", g.status === 200 && g.data.client.whatsapp_masked.endsWith("6666") && !JSON.stringify(g.data).includes("977776666"));
const newSlot = slots2.data.slots.find((s) => s.slot_start !== slot.slot_start && s.slot_label > "13:00");
const res = await call("PATCH", `/api/appointments/manage/${tk}`, { body: { starts_at: newSlot.slot_start } });
check("Remarcar", res.status === 200 && res.data.starts_at && new Date(res.data.starts_at).getTime() === new Date(newSlot.slot_start).getTime(), res.error?.message);
const can = await call("DELETE", `/api/appointments/manage/${tk}`);
check("Cancelar", can.status === 200 && can.data.status === "cancelled");
check("Cancelar de novo → 409", (await call("DELETE", `/api/appointments/manage/${tk}`)).status === 409);
check("Token inexistente → 404", (await call("GET", `/api/appointments/manage/00000000-0000-4000-8000-00000000dead`)).status === 404);

// ---------- painel: agendamentos, faturamento
const list = await call("GET", `/api/appointments?professional_id=${pro.data.id}`, { token: T });
check("Admin lista agendamentos", list.status === 200 && list.data.length >= 2, list.data?.length);
const winner = race.find((r) => r.status === 201).data;
const done = await call("PATCH", `/api/appointments/${winner.id}`, { token: T, body: { status: "completed" } });
check("Marcar como realizado (preço preservado)", done.status === 200 && done.data.status === "completed" && Number(done.data.price) === 70, done.data?.price);
const stats = await call("GET", `/api/stats?from=${today}&to=${plus(today, 20)}`, { token: T });
check("Estatísticas: faturamento registrado", stats.status === 200 && Number(stats.data.totals.revenue) >= 70, stats.data?.totals?.revenue);
check("Período inválido nas estatísticas → 422", (await call("GET", `/api/stats?from=2026-01-10&to=2026-01-01`, { token: T })).status === 422);

// ---------- bloqueios
const blk = await call("POST", "/api/blocked-times", { token: T, body: { professional_id: pro.data.id, start_date: day, end_date: day } });
check("Criar folga (dia inteiro)", blk.status === 201, blk.error?.message);
const slots3 = await call("GET", `/api/availability?professional_id=${pro.data.id}&service_id=${svc.data.id}&date=${day}`);
check("Folga bloqueia o dia", slots3.data.slots.length === 0, slots3.data.slots.length);
check("Listar bloqueios", (await call("GET", "/api/blocked-times", { token: T })).data.length >= 1);
check("Remover bloqueio", (await call("DELETE", `/api/blocked-times/${blk.data[0].id}`, { token: T })).status === 200);
const blk2 = await call("POST", "/api/blocked-times", { token: T, body: { professional_id: null, start_date: day, end_date: day, start_time: "10:00", end_time: "12:00", reason: "teste" } });
const slots4 = await call("GET", `/api/availability?professional_id=${pro.data.id}&service_id=${svc.data.id}&date=${day}`);
check("Bloqueio parcial da barbearia", blk2.status === 201 && !slots4.data.slots.some((s) => s.slot_label < "12:00"), slots4.data.slots.map((s) => s.slot_label).join(" "));
await call("DELETE", `/api/blocked-times/${blk2.data[0].id}`, { token: T });

// ---------- clientes
const cl = await call("GET", "/api/clients?q=Cliente API", { token: T });
check("Buscar clientes", cl.status === 200 && cl.data.length === 1, cl.data?.length);
const clUp = await call("PATCH", `/api/clients/${cl.data[0].id}`, { token: T, body: { notes: "Prefere degradê" } });
check("Editar cliente", clUp.status === 200 && clUp.data.notes === "Prefere degradê");
check("Excluir cliente com histórico → 409", (await call("DELETE", `/api/clients/${cl.data[0].id}`, { token: T })).status === 409);

// ---------- avaliações e galeria
const rv = await call("POST", "/api/reviews", { token: T, body: { author_name: "Cliente Real", rating: 5, comment: "Teste de avaliação" } });
check("Criar avaliação", rv.status === 201);
check("Excluir avaliação", (await call("DELETE", `/api/reviews/${rv.data.id}`, { token: T })).status === 200);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const fd = new FormData();
fd.append("file", new Blob([png], { type: "image/png" }), "x.png");
fd.append("folder", "gallery");
const up = await call("POST", "/api/upload", { token: T, form: fd });
check("Upload de imagem para o Storage", up.status === 201 && up.data.url.includes("/storage/v1/object/public/media/gallery/"), up.error?.message);
const pub = await fetch(up.data.url);
check("Imagem pública acessível", pub.status === 200 && pub.headers.get("content-type") === "image/png", pub.status);
const fd2 = new FormData();
fd2.append("file", new Blob([Buffer.from("<script>alert(1)</script>")], { type: "image/png" }), "x.png");
check("Upload de arquivo falso → 415", (await call("POST", "/api/upload", { token: T, form: fd2 })).status === 415);
const gp = await call("POST", "/api/gallery", { token: T, body: { title: "Teste", category: "Cortes", image_url: up.data.url, image_path: up.data.path } });
check("Adicionar foto à galeria", gp.status === 201);
check("Excluir foto (e arquivo)", (await call("DELETE", `/api/gallery/${gp.data.id}`, { token: T })).status === 200 && (await fetch(up.data.url)).status !== 200);

// ---------- configurações
const st = await call("PUT", "/api/settings", { token: T, body: { whatsapp: "(11) 90000-0000", instagram: "@barba.teste" } });
check("Atualizar configurações", st.status === 200 && st.data.whatsapp === "5511900000000" && st.data.instagram === "barba.teste", st.error?.message);
check("Configuração inválida → 422", (await call("PUT", "/api/settings", { token: T, body: { maps_url: "javascript:alert(1)" } })).status === 422);
await call("PUT", "/api/settings", { token: T, body: { whatsapp: null, instagram: null } });

// ---------- exclusões
check("Excluir profissional com agendamentos → 409", (await call("DELETE", `/api/professionals/${pro.data.id}`, { token: T })).status === 409);
check("Excluir profissional sem agendamentos", (await call("DELETE", `/api/professionals/${pro2.data.id}`, { token: T })).status === 200);
check("Excluir serviço em uso → 409", (await call("DELETE", `/api/services/${svc.data.id}`, { token: T })).status === 409);

// ---------- páginas
for (const p of ["/", "/profissionais", "/profissionais/teste-api-profissional", "/galeria", "/agendar", `/agendamento/${tk}`, "/admin/login", "/sitemap.xml", "/robots.txt"]) {
  const r = await fetch(BASE + p);
  check(`Página ${p}`, r.status === 200, r.status);
}
const adminRedirect = await fetch(BASE + "/admin", { redirect: "manual" });
check("Painel sem login redireciona", adminRedirect.status === 307 && adminRedirect.headers.get("location")?.includes("/admin/login"));
check("Página inexistente → 404", (await fetch(BASE + "/nao-existe")).status === 404);

// ---------- resultado
const fails = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : `  (${r.info})`}`);
console.log(`\n${results.length - fails.length}/${results.length} testes passaram`);
process.exit(fails.length ? 1 : 0);
