# BUGLIVE Status Bot

Bot de status para o servidor BUG LIVES. Requer Node.js 20+ e discord.js v14.

## O que faz
- Publica um painel no canal configurado em `STATUS_CHANNEL_ID` (padrão `1575255661259005972`) e atualiza a mesma mensagem.
- Exibe saúde do site principal, Discord, bot/gateway e Supabase; membros, eventos agregados, chamadas, pico e horário da última verificação.
- Botões **Atualizar**, **Site Status** e **Site principal**.
- Menu com visão geral, conexões/APIs e métricas.
- Comandos Slash: `/status`, `/metricas`, `/chamadas`, `/sincronizar` (administradores).
- Opcionalmente renomeia um canal de voz para `📊 • usuários ativos {count}`, substituindo `{count}` pelo número atual (exemplo: `📊 • usuários ativos 8`).

## Configuração
1. Copie `.env.example` para `.env` e configure as variáveis no host.
2. Defina `DISCORD_TOKEN` e `METRICS_INGEST_TOKEN`. O token de ingestão precisa ser o mesmo secret `METRICS_INGEST_TOKEN` configurado no Cloudflare Pages.
3. Confirme que as tabelas do Supabase foram criadas pelo arquivo `supabase/schema.sql` na raiz do repositório.
4. No Discord Developer Portal, habilite **Server Members Intent**.
5. Convide o bot com permissões para ver canais, enviar mensagens, incorporar links, ler histórico, usar comandos de aplicação. Para renomear o canal de voz, conceda também **Manage Channels**.
6. Configure `DYNAMIC_VOICE_CHANNEL_ID` com o ID do canal de voz que será renomeado. Sem esse valor, a função de nome dinâmico permanece desativada.
7. Execute `npm install` e `npm start`. Na Discloud, envie o conteúdo desta pasta como raiz do app Node.js.

## Endpoints
- `https://status-buglive-2027.pages.dev/api/status`
- `https://status-buglive-2027.pages.dev/api/metrics`

## Emojis personalizados
Preencha os IDs numéricos das variáveis `EMOJI_*_ID` para fixar emojis específicos. Se ficarem vazios, o bot tenta localizar emojis do servidor por nome (ex.: online, warning, offline, members, voice, chart, refresh, link); caso não encontre, usa emojis Unicode.

## Segurança
Nunca publique `.env`, `DISCORD_TOKEN`, `METRICS_INGEST_TOKEN` nem a chave service-role do Supabase. A chave service-role fica somente nos secrets do Cloudflare. O painel expõe apenas contagens agregadas e não exibe tokens, IDs ou nomes dos membros.


> **Importante — canal dinâmico:** se o bot principal do BUG LIVE já atualiza a call com a presença do site, deixe `DYNAMIC_VOICE_CHANNEL_ID` vazio neste bot de monitoramento. Assim, ele não sobrescreve o contador publicado pelo bot principal. O Status Center apenas lê o nome da call configurada.
