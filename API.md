# API — Barbearia Barba Negra

Base: `https://SEU-DOMINIO/api`. Todas as respostas são JSON.

```jsonc
// sucesso
{ "data": ... }
// erro
{ "error": { "code": "SLOT_UNAVAILABLE", "message": "Mensagem amigável", "details": [ { "path": "campo", "message": "..." } ] } }
```

## Autenticação

| Tipo | Como |
|---|---|
| **Pública** | Sem credenciais. |
| **Admin** | Sessão do painel (cookies do Supabase Auth) **ou** cabeçalho `Authorization: Bearer <access_token>` de um usuário cadastrado em `admin_users`. |

Além da checagem na API, **todas as tabelas têm RLS**: mesmo com a chave pública, ninguém
lê clientes/agendamentos nem altera dados sem ser administrador.

Proteções: validação com Zod, bloqueio de origem externa em requisições de escrita via
cookie (CSRF), limite de requisições por IP nas rotas públicas, campo anti-robô (`website`)
no agendamento, verificação de assinatura binária nos uploads e limite de agendamentos
ativos por cliente.

## Códigos de status

| Status | Quando |
|---|---|
| 200 / 201 | OK / criado |
| 400 | JSON ou identificador inválido |
| 401 | Login necessário |
| 403 | Sem permissão ou origem não permitida |
| 404 | Não encontrado |
| 409 | Conflito: horário ocupado (`SLOT_UNAVAILABLE`), registro em uso (`IN_USE`), prazo expirado (`TOO_LATE`) |
| 413 / 415 | Arquivo grande / formato não suportado |
| 422 | Dados inválidos (`VALIDATION_ERROR`) |
| 429 | Muitas requisições (`RATE_LIMITED`) ou limite de agendamentos (`TOO_MANY_APPOINTMENTS`) |

---

## Profissionais

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/professionals` | Pública | Lista com serviços (`professional_services`) e agenda (`professional_schedules`). Filtros: `?available=true`, `?service_id=<uuid>` |
| GET | `/professionals/:id` | Pública | Por `id` **ou** `slug` |
| POST | `/professionals` | Admin | Cadastra |
| PATCH | `/professionals/:id` | Admin | Atualiza (parcial). `services` e `schedule`, quando enviados, substituem os atuais |
| DELETE | `/professionals/:id` | Admin | Exclui (409 se houver agendamentos — prefira `is_available: false`) |

```json
{
  "name": "Nome do Profissional",
  "slug": "opcional-gerado-do-nome",
  "photo_url": "https://.../media/professionals/2026/x.webp",
  "photo_path": "professionals/2026/x.webp",
  "role_title": "Barbeiro",
  "bio": "Descrição",
  "specialties": ["Degradê", "Barba"],
  "instagram": "@usuario",
  "is_available": true,
  "sort_order": 0,
  "services": [{ "service_id": "<uuid>", "price": 45.0, "duration_minutes": null }],
  "schedule": [
    { "weekday": 1, "is_working": true, "start_time": "09:00", "end_time": "18:00", "break_start": "12:00", "break_end": "13:00" }
  ]
}
```
`price`/`duration_minutes` nulos usam o padrão do serviço. `weekday`: 0 = domingo … 6 = sábado.

## Serviços

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/services` | Pública | Ativos (admin vê inativos também). `?featured=true` |
| POST | `/services` | Admin | `{ name, description?, category?, duration_minutes, price?, is_featured?, active?, sort_order? }` — `price: null` = "a confirmar" |
| PATCH | `/services/:id` | Admin | Parcial |
| DELETE | `/services/:id` | Admin | 409 se houver agendamentos (desative com `active: false`) |

## Disponibilidade

`GET /availability` — Pública.

| Parâmetros | Resposta |
|---|---|
| `professional_id`, `service_id`, `date=AAAA-MM-DD` | `{ date, slots: [{ slot_start, slot_end, slot_label: "09:30" }] }` |
| `professional_id`, `service_id`, `from`, `to` (máx. 62 dias) | `{ from, to, days: [{ available_date, slots_count }] }` |

Considera: funcionamento e intervalo da barbearia, agenda e intervalo do profissional,
duração do serviço (ou a do profissional), agendamentos existentes, bloqueios/folgas,
antecedência mínima, janela de dias e passo entre horários (configuráveis).

## Agendamentos

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/appointments` | Pública | Cria agendamento |
| GET | `/appointments` | Admin | Filtros: `from`, `to` (ISO), `status=confirmed,completed`, `professional_id`, `client_id`, `service_id`, `limit`, `order=desc` |
| PATCH | `/appointments/:id` | Admin | `{ status?: "confirmed"\|"completed"\|"cancelled"\|"no_show", price?, notes? }` |
| DELETE | `/appointments/:id` | Admin | Remove definitivamente (prefira cancelar) |
| GET | `/appointments/manage/:token` | Pública (token) | Consulta pelo link privado do cliente |
| PATCH | `/appointments/manage/:token` | Pública (token) | Remarca: `{ starts_at, professional_id? }` |
| DELETE | `/appointments/manage/:token` | Pública (token) | Cancela |

Criar:
```json
{
  "service_id": "<uuid>",
  "professional_id": "<uuid>",
  "starts_at": "2026-12-10T13:00:00.000Z",
  "name": "Nome do Cliente",
  "whatsapp": "(11) 98765-4321",
  "notes": "opcional"
}
```
`starts_at` precisa ser exatamente um `slot_start` de `/availability`. Dois agendamentos
sobrepostos para o mesmo profissional são impossíveis: além da checagem, o banco tem uma
restrição de exclusão (`EXCLUDE USING gist`) que barra até requisições simultâneas.

Resposta (201) — também usada pelas rotas `manage`:
```json
{
  "id": "…", "token": "…", "status": "confirmed",
  "starts_at": "…", "ends_at": "…", "price": 45.0,
  "service": { "id": "…", "name": "…" },
  "professional": { "id": "…", "name": "…", "photo_url": null },
  "client": { "name": "…", "whatsapp_masked": "(11) *****-4321" },
  "can_change": true, "timezone": "America/Sao_Paulo"
}
```
O link de gerenciamento do cliente é `/agendamento/<token>`.

## Horários e bloqueios

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/business-hours` | Pública | 7 dias |
| PUT | `/business-hours` | Admin | `[{ weekday, is_open, open_time, close_time, break_start?, break_end? }]` |
| GET | `/blocked-times` | Admin | Futuros (`?all=true` inclui passados) |
| POST | `/blocked-times` | Admin | `{ professional_id?: uuid\|null, start_date, end_date, start_time?, end_time?, reason? }` — sem horas = dia inteiro; `professional_id` nulo = barbearia inteira; com horas = mesmo intervalo em cada dia do período |
| DELETE | `/blocked-times/:id` | Admin | Remove |

## Clientes (admin)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/clients?q=` | Busca por nome ou número (inclui contagem de agendamentos) |
| PATCH | `/clients/:id` | `{ name?, whatsapp?, notes? }` |
| DELETE | `/clients/:id` | Somente sem histórico (409 caso contrário) |

## Galeria

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/gallery` | Pública | Publicadas. `?category=Barba` |
| POST | `/gallery` | Admin | `{ image_url, image_path?, before_image_url?, before_image_path?, title?, category, professional_id?, is_demo?, published?, sort_order? }` |
| PATCH | `/gallery/:id` | Admin | Parcial |
| DELETE | `/gallery/:id` | Admin | Remove o registro e os arquivos do Storage |
| POST | `/upload` | Admin | `multipart/form-data`: `file` (JPG/PNG/WEBP/AVIF, até 5 MB), `folder` (`gallery`\|`professionals`\|`site`) → `{ url, path }` |

## Avaliações

| Método | Rota | Acesso |
|---|---|---|
| GET | `/reviews` | Pública |
| POST | `/reviews` | Admin — `{ author_name, rating (1–5), comment, source?, review_date?, published? }` |
| PATCH / DELETE | `/reviews/:id` | Admin |

## Configurações

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/settings` | Pública | Dados da barbearia |
| PUT / PATCH | `/settings` | Admin | Parcial: `business_name`, `tagline`, `about`, `address`, `neighborhood`, `city`, `state`, `postal_code`, `maps_url`, `maps_embed_url`, `phone`, `whatsapp`, `whatsapp_message`, `email`, `instagram`, `timezone`, `slot_interval_minutes`, `min_notice_minutes`, `booking_window_days`, `cancel_notice_minutes`, `max_active_per_client`, `booking_enabled`, `hero_image_url`, `logo_url`, `seo_description` |

## Estatísticas (admin)

`GET /stats?from=AAAA-MM-DD&to=AAAA-MM-DD` (padrão: últimos 30 dias, máx. 1 ano)

```json
{
  "totals": { "appointments": 0, "confirmed": 0, "completed": 0, "cancelled": 0, "no_show": 0,
              "revenue": 0, "expected": 0, "avg_ticket": 0, "new_clients": 0 },
  "by_professional": [{ "id": "…", "name": "…", "appointments": 0, "completed": 0, "revenue": 0 }],
  "by_service": [{ "id": "…", "name": "…", "appointments": 0, "revenue": 0 }],
  "by_day": [{ "date": "2026-12-01", "appointments": 0, "revenue": 0 }]
}
```
`revenue` = soma dos valores dos atendimentos marcados como **realizados**.
`expected` = valores dos agendamentos ainda confirmados.

## Exemplo com curl

```bash
# horários livres
curl "https://SEU-DOMINIO/api/availability?professional_id=UUID&service_id=UUID&date=2026-12-10"

# token de admin (Supabase Auth) e listagem de agendamentos
TOKEN=$(curl -s "$SUPABASE_URL/auth/v1/token?grant_type=password" \
  -H "apikey: $ANON_KEY" -H "Content-Type: application/json" \
  -d '{"email":"admin@exemplo.com","password":"..."}' | jq -r .access_token)
curl -H "Authorization: Bearer $TOKEN" "https://SEU-DOMINIO/api/appointments?status=confirmed"
```
