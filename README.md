# Barbearia Barba Negra — site, agendamento online e painel

Site institucional premium com agendamento online, painel administrativo e API, conectado
a um banco **Supabase (PostgreSQL)** real.

> **Regra do projeto:** nenhuma informação da barbearia foi inventada. Endereço, telefone,
> WhatsApp, horários, serviços, preços, profissionais, avaliações e fotos são cadastrados
> pelo administrador no painel. Enquanto não forem preenchidos, o site mostra mensagens
> neutras ("em breve", "preço a confirmar") e o painel lista o que falta em
> **Visão geral → Informações a confirmar antes de publicar**.

## Sumário

1. [Tecnologias](#tecnologias)
2. [O que está incluído](#o-que-está-incluído)
3. [Estrutura](#estrutura)
4. [Configurar o Supabase](#1-configurar-o-supabase)
5. [Variáveis de ambiente](#2-variáveis-de-ambiente)
6. [Rodar localmente](#3-rodar-localmente)
7. [Criar o administrador](#4-criar-o-administrador)
8. [Publicar (Vercel)](#5-publicar-vercel)
9. [Antes de divulgar o site](#6-antes-de-divulgar-o-site)
10. [Testes](#testes)
11. [Segurança](#segurança)
12. [Banco de dados](#banco-de-dados)

## Tecnologias

- **Next.js 15** (App Router, TypeScript) — frontend e API (Route Handlers)
- **Supabase** — PostgreSQL, Auth, Storage, Row Level Security
- **Tailwind CSS 4** — identidade visual própria (preto, grafite, branco e dourado)
- **Framer Motion** — animações (respeita "reduzir movimento" do sistema)
- **Zod** — validação de dados na API

## O que está incluído

**Site público**
- Página inicial: hero com "Seu estilo começa aqui.", botões *Agendar horário* e
  *Conheça nossos profissionais*, apresentação, serviços em destaque, equipe, prévia da
  galeria, avaliações, endereço/mapa/horários e rodapé.
- `/profissionais` e `/profissionais/[slug]`: perfil com foto, especialidades, descrição,
  serviços e preços, dias e horários de atendimento, status disponível/indisponível.
- `/galeria`: filtros por categoria, ampliação (teclado, setas e gesto de arrastar) e
  comparador **antes e depois**. Imagens provisórias aparecem com selo "Demonstração".
- `/agendar`: serviço → profissional → data → horários livres → nome e WhatsApp →
  confirmação. Tela de sucesso com link para gerenciar e "Adicionar à agenda".
- `/agendamento/[token]`: link privado do cliente para **cancelar ou remarcar**.
- Botão flutuante do WhatsApp com mensagem automática (aparece só depois que o número for
  cadastrado no painel).
- SEO: metadados, Open Graph, dados estruturados `BarberShop`, `sitemap.xml`, `robots.txt`.
- Acessibilidade: navegação por teclado, foco visível, `aria-*`, link "pular para o conteúdo",
  contraste alto, tabela alternativa no gráfico.

**Painel (`/admin`)** — protegido por login, pensado para uso no celular
- Visão geral: faturamento registrado, atendimentos realizados, ticket médio, previsto,
  cancelamentos/faltas, novos clientes, gráfico diário, ranking por profissional e serviço,
  agenda de hoje e checklist do que falta configurar.
- Agendamentos: por dia ou próximos, filtro por profissional, marcar realizado / falta /
  cancelado, ajustar valor cobrado, abrir WhatsApp do cliente, criar agendamento manual.
- Profissionais (sem limite de quantidade): foto, nome, cargo, especialidades, descrição,
  Instagram, serviços realizados com preço e duração próprios, dias/horários e intervalo,
  disponível/indisponível.
- Serviços e preços, Horários de funcionamento, Regras de agendamento (passo entre horários,
  antecedência mínima, janela de dias, prazo para cancelar, limite por cliente),
  Bloqueios/folgas/feriados, Clientes (busca, histórico, observações), Galeria (upload,
  antes e depois, publicar/ocultar), Avaliações e Configurações gerais.

**API** documentada em [`API.md`](./API.md).

## Estrutura

```
supabase/
  migrations/              # criação do banco (tabelas, funções, RLS, storage)
  seed.sql                 # dados mínimos (configuração vazia + fotos de demonstração)
  demo.sql                 # dados FICTÍCIOS para testes locais — não usar em produção
  config.jsonc             # configuração do Supabase CLI (desenvolvimento local)
src/
  app/(site)/              # páginas públicas
  app/admin/               # login e painel
  app/api/                 # API REST
  components/              # site, agendamento, painel, UI
  lib/                     # Supabase, validação, formatação, tipos
  middleware.ts            # sessão e proteção do /admin
scripts/create-admin.mjs   # cria/libera usuários administradores
tests/                     # testes do banco (SQL) e da API (integração)
public/demo/               # imagens provisórias de demonstração
```

## 1. Configurar o Supabase

1. Crie uma conta e um projeto em <https://supabase.com> (região sugerida: São Paulo,
   `sa-east-1`). Anote a senha do banco.
2. Aplique o banco de dados — escolha **uma** opção:

   **Opção A — Supabase CLI (recomendado)**
   ```bash
   npx supabase login
   npx supabase link --project-ref SEU_PROJECT_REF   # o "ref" aparece na URL do painel
   npx supabase db push                              # aplica supabase/migrations
   ```
   Depois rode o conteúdo de `supabase/seed.sql` uma vez em **SQL Editor** (cria a linha de
   configurações, os 7 dias de funcionamento e as fotos de demonstração).

   **Opção B — pelo navegador**: em **SQL Editor**, execute na ordem o conteúdo de
   `supabase/migrations/20261202000001_schema.sql`, `…0002_functions.sql`,
   `…0003_security.sql`, `…0004_extension_schema.sql` e, por fim, `supabase/seed.sql`.

   > Não execute `supabase/demo.sql` em produção — ele contém dados fictícios de teste.

3. **Authentication → URL Configuration**: em *Site URL* coloque o endereço do site
   (ex.: `https://www.seudominio.com.br`) e em *Redirect URLs* adicione
   `https://www.seudominio.com.br/admin/login` (usado na redefinição de senha).
4. **Authentication → Sign In / Providers**: recomenda-se **desativar "Allow new users to
   sign up"** — administradores são criados pelo script abaixo, não por cadastro público.
   (Mesmo que alguém crie conta, ela não terá acesso: só usuários em `admin_users` entram no painel.)
5. **Storage**: o bucket público `media` é criado pela migration (imagens até 5 MB, JPG/PNG/WEBP/AVIF).

## 2. Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha com os dados de
**Project Settings → API Keys / Data API** do Supabase:

| Variável | Onde encontrar | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://xxxx.supabase.co`) | Site e API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave **anon** (legada) ou **publishable** (`sb_publishable_…`) | Site e API — é pública por natureza; a segurança vem do RLS |
| `NEXT_PUBLIC_SITE_URL` | Seu domínio | SEO, sitemap |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave **service_role** (ou *secret* `sb_secret_…`) | **Apenas** no seu computador, para `scripts/create-admin.mjs` |

⚠️ A `service_role`/secret ignora todas as regras de segurança. **Nunca** a coloque em
variáveis `NEXT_PUBLIC_*`, no repositório ou na hospedagem — o site não precisa dela.

## 3. Rodar localmente

Requisitos: Node.js 20+.

```bash
npm install
cp .env.example .env.local   # e preencha
npm run dev                  # http://localhost:3000
```

**Banco 100% local (opcional, requer Docker):**
```bash
npx supabase start           # sobe Postgres, Auth e Storage locais e aplica migrations + seed
npx supabase status          # mostra URL e chaves locais para o .env.local
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/demo.sql   # dados fictícios
```

## 4. Criar o administrador

```bash
npm run create-admin -- admin@seudominio.com.br "UmaSenhaForte!2026" "Nome"
```
- Cria o usuário no Supabase Auth (já confirmado) e o registra em `admin_users`.
- Se o e-mail já existir, apenas libera o acesso.
- Para mais administradores, rode de novo com outro e-mail.

Alternativa sem script: crie o usuário em **Authentication → Users → Add user** e execute
no SQL Editor:
```sql
insert into public.admin_users (user_id, name)
select id, 'Nome' from auth.users where email = 'admin@seudominio.com.br';
```

Entre em `/admin/login`.

## 5. Publicar (Vercel)

1. Envie o projeto para um repositório no GitHub.
2. Em <https://vercel.com> → **Add New → Project** → importe o repositório (framework Next.js
   é detectado automaticamente).
3. Em **Environment Variables** cadastre `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `NEXT_PUBLIC_SITE_URL` (não cadastre a service role).
4. **Deploy**. Depois, em **Settings → Domains**, conecte o domínio da barbearia e atualize a
   *Site URL* do Supabase (passo 1.3).
5. Recomendado: em **Firewall** da Vercel, crie uma regra de *rate limit* para
   `/api/appointments` (o limitador embutido é por instância do servidor).

Funciona também em qualquer hospedagem Node.js (`npm run build && npm start`).

## 6. Antes de divulgar o site

Confirme com o proprietário e preencha no painel:

- [ ] **Configurações**: endereço, bairro, cidade, CEP, link e mapa do Google Maps, WhatsApp
      (ativa o botão flutuante), telefone, e-mail, Instagram, texto de apresentação, foto principal.
- [ ] **Horários e bloqueios**: dias e horários de funcionamento, intervalo de almoço, regras de agendamento.
- [ ] **Serviços e preços**: nomes, durações e valores reais (marque os destaques).
- [ ] **Profissionais**: fotos, nomes, especialidades, serviços, preços e dias de atendimento.
- [ ] **Galeria**: envie as fotos oficiais e clique em **Remover demonstrações**.
- [ ] **Avaliações**: cadastre apenas avaliações reais (ex.: do Google), com autorização.
- [ ] Faça um agendamento de teste pelo celular e cancele pelo link recebido.

## Testes

Executados contra Supabase local real (Postgres + Auth + Storage):

```bash
npx supabase start
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/demo.sql
npm run create-admin -- admin@teste.local SenhaTeste123
npm run test:db                     # 22 testes: horários, conflitos, folgas, remarcação, RLS…
npm run build && npm start &
npm run test:api                    # 71 testes de integração da API e das páginas
```

O que é coberto: cálculo de horários livres (funcionamento ∩ agenda do profissional, almoço,
duração, passo), bloqueio de horário duplicado, **5 requisições simultâneas para o mesmo
horário → só 1 confirma**, folgas da barbearia e do profissional, remarcação liberando o
horário antigo, cancelamento, limite por cliente, RLS (anônimo não lê clientes/agendamentos
nem altera dados), CRUD de todos os recursos, upload real ao Storage (e rejeição de arquivo
falso), faturamento registrado, CSRF, validações e todas as páginas.

## Segurança

- **RLS em todas as tabelas**: o público só lê o que aparece no site; clientes, agendamentos
  e bloqueios são visíveis apenas para administradores.
- Agendar, cancelar e remarcar passam por funções do banco (`security definer`) que validam
  tudo novamente — não dá para burlar pela chave pública.
- Restrição de exclusão no PostgreSQL impede horários sobrepostos mesmo em concorrência.
- Link do cliente usa token UUID aleatório; o número de WhatsApp é exibido mascarado.
- API: Zod, bloqueio de origem externa (CSRF), limite de requisições, campo anti-robô,
  verificação binária de imagens, limites de tamanho.
- Cabeçalhos HTTP de segurança (HSTS, X-Frame-Options, nosniff, Referrer-Policy).

## Banco de dados

| Tabela | Conteúdo |
|---|---|
| `settings` | Configurações da barbearia (linha única) |
| `admin_users` | Usuários administradores (→ `auth.users`) |
| `services` | Serviços, duração e preço |
| `professionals` | Profissionais |
| `professional_services` | Serviços de cada profissional, preço/duração próprios |
| `business_hours` | Funcionamento da barbearia por dia da semana |
| `professional_schedules` | Dias/horários de atendimento de cada profissional |
| `blocked_times` | Folgas, feriados e bloqueios (por profissional ou geral) |
| `clients` | Clientes (nome, WhatsApp único, observações) |
| `appointments` | Agendamentos (status, valor registrado, token do cliente) |
| `gallery_photos` | Galeria (antes/depois, categoria, demonstração) |
| `reviews` | Avaliações reais cadastradas pelo admin |

Funções principais: `get_available_slots`, `get_available_dates`, `create_appointment`,
`get_appointment_by_token`, `cancel_appointment_by_token`, `reschedule_appointment_by_token`,
`admin_add_block`, `admin_stats`, `is_admin`.
