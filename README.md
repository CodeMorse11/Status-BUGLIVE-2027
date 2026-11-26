# BUG LIVES — Status Center

Projeto independente da central de status do BUG LIVES, preparado para deploy no **Cloudflare Pages**. Este repositório contém somente o Status Center; o site principal permanece em `CodeMorse11/BUGLIVE-2027`.

## Deploy no Cloudflare Pages

1. No Cloudflare, acesse **Workers & Pages → Create → Pages → Connect to Git**.
2. Selecione `CodeMorse11/Status-BUGLIVE-2027`.
3. Configure o projeto:
   - **Production branch:** `main`
   - **Build command:** deixar vazio
   - **Build output directory:** `/`
4. Faça o deploy. A API será publicada em `/api/status` pelas Pages Functions.

## Variáveis opcionais

Em **Settings → Variables and Secrets**, configure:

| Variável | Padrão / finalidade |
|---|---|
| `STATUS_WEBSITE_URL` | `https://buglive.pages.dev` |
| `STATUS_API_URL` | `https://buglive.pages.dev/api/health` |
| `STATUS_BUGFLIX_URL` | URL do endpoint de saúde do BUGFLIX |
| `STATUS_ROOMS_URL` | URL do endpoint de saúde do BUG ROOMS |
| `STATUS_SUPABASE_HEALTH_URL` | Endpoint público de health check do backend |

As três últimas variáveis ficam opcionais. Informe somente endpoints públicos de verificação, nunca chaves privadas, tokens ou URLs com credenciais. Sem endpoint configurado, o componente aparece como **Não verificado**.

## Funcionamento

- A página consulta `GET /api/status` ao abrir e a cada 60 segundos.
- A Function consulta os endpoints configurados com timeout de 8 segundos.
- Respostas HTTP 2xx são consideradas operacionais; erros 4xx indicam instabilidade; erros 5xx ou falha de conexão indicam indisponibilidade.
- A API não retorna URLs de destino nem segredos.
- A central não depende de framework ou etapa de build.

## Endereços

- Site principal: https://buglive.pages.dev
- Central de status: https://status.buglive.pages.dev
- Suporte: https://discord.gg/e8QW7wDeN

## Estrutura

```
.
├── assets/
│   ├── app.js
│   └── style.css
├── functions/
│   └── api/
│       └── status.js
├── favicon.svg
├── index.html
├── _headers
├── _redirects
└── README.md
```
