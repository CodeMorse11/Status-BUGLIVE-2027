# BUG LIVES — Status Center

Projeto de central de status do BUG LIVES, com painel web e integração com bot Discord.

## Estrutura esperada

- `apps/web`: aplicação web Next.js e API de status.
- `bot`: bot Discord que publica/atualiza o painel de status.
- `database`: esquema e migrações SQL do Supabase.
- `assets/brand`: imagens e identidade visual.
- `docs`: instruções e notas de implementação.

## Implantação

Este projeto contém Next.js/TypeScript e **não pode ser publicado pelo upload de arquivos estáticos do Cloudflare Pages**. Faça o deploy pelo fluxo de integração com Git ou pelo Wrangler, usando a configuração Cloudflare/OpenNext compatível com a versão do Next.js presente em `apps/web/package.json`.

## Variáveis

Consulte os arquivos `.env.example` e `apps/web/.env.example`. Nunca envie tokens, senhas, chaves privadas ou arquivos `.env` para o Git.

## Banco de dados

Execute primeiro `database/schema.sql` e depois as migrações em `database/migrations/`, respeitando a ordem documentada em `docs/STATUS-CENTER.md`.

## Estado

O repositório foi preparado com instruções de implantação. **O código-fonte completo ainda precisa ser enviado para a raiz deste repositório** antes do deploy.
