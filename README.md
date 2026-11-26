# BUG LIVES Status Center + Analytics

Repositório independente do site principal. Cloudflare Pages: framework None, build command vazio, output directory /.

## Cloudflare Pages secrets
- SUPABASE_URL: URL do projeto.
- SUPABASE_SERVICE_ROLE_KEY: chave secreta service_role; nunca exponha no navegador.
- METRICS_INGEST_TOKEN: token aleatório longo, igual ao configurado no bot.
- STATUS_WEBSITE_URL: https://buglive.pages.dev

## Supabase
Execute supabase/schema.sql no SQL Editor. Mantenha RLS habilitado e não crie políticas públicas. As Functions acessam via service_role no servidor.

## Bot
O código está em bot/. Configure bot/.env a partir de bot/.env.example. Ative Server Members Intent. Use Node 20+, npm install, npm start. Para Discloud, envie o conteúdo da pasta bot como raiz do aplicativo. Defina METRICS_API_URL para a URL pública deste Status terminada em /api/metrics.

## APIs
GET /api/status verifica site, widget Discord, Supabase e heartbeat recente. GET /api/metrics fornece dados agregados. POST /api/metrics recebe eventos e snapshots com Bearer token. O Gateway só fica verde com heartbeat recente.

O histórico começa após o bot ser instalado. O banco não armazena IDs, nomes ou mensagens dos membros.
