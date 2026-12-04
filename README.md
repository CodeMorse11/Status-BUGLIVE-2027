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


## BUG STATUS — abertura direta e presença do BUG LIVE

- A página abre diretamente no painel; não existe mais tela bloqueando o acesso para “Testar conexão”.
- Os serviços aparecem como `PENDING` dentro do próprio painel até a API confirmar cada estado.
- O painel atualiza automaticamente a cada 30 segundos.
- A quantidade de pessoas online é lida do nome da call dinâmica configurada no bot, no formato `📊 • usuários ativos 12`.
- O Status Center tenta descobrir o canal selecionado no bot pela rota interna `/internal/discord/guild-settings/:guildId`; se essa consulta não estiver disponível, usa `DISCORD_USERS_VOICE_CHANNEL_ID` (padrão: `1575257700131020904`).
- Configure nos secrets do Cloudflare Pages: `DISCORD_BOT_TOKEN`, `BUGLIVE_API_URL`, `BOT_INTERNAL_SECRET`, `DISCORD_GUILD_ID` e, se necessário, `DISCORD_USERS_VOICE_CHANNEL_ID`.
- O token do bot e o segredo interno ficam somente no backend. Se a call não puder ser consultada, o painel mostra `—`, nunca inventa zero.
- Link CodeNuxus: https://discord.gg/codenexus
