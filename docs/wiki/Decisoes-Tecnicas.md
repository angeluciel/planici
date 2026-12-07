# Decisões técnicas

Registro das principais decisões de arquitetura no formato ADR (*Architecture Decision Record*): contexto, decisão e
consequências. Cada decisão aponta para onde ela foi tomada ou detalhada: o
[RFC](https://github.com/angeluciel/planici/blob/main/docs/RFC.md), as
[specs](https://github.com/angeluciel/planici/tree/main/docs/specs), a
[visão geral de formulários](https://github.com/angeluciel/planici/blob/main/docs/specs/forms-overview.md) (decisões
`D-n` e conflitos `C-n`), a
[convenção da API](https://github.com/angeluciel/planici/blob/main/docs/architecture/api-convention.md) e o código.

Decisões de produto menores ficam na seção 9 ("Open questions") de cada spec, com a resposta do dono e a data.

## Índice

| ADR | Decisão | Status |
| --- | --- | --- |
| [ADR-001](#adr-001-monorepo-com-pnpm-e-turborepo) | Monorepo com pnpm e Turborepo | Aceita |
| [ADR-002](#adr-002-nestjs-com-cqrs-e-portas-e-adaptadores) | NestJS com CQRS e portas e adaptadores | Aceita (diverge do RFC §5.3.2) |
| [ADR-003](#adr-003-nextjs-com-bff-e-tokens-em-cookies-httponly) | Next.js com BFF e tokens em cookies httpOnly | Aceita |
| [ADR-004](#adr-004-contratos-zod-compartilhados-em-packagesschemas) | Contratos Zod compartilhados em `packages/schemas` | Aceita (diverge do RFC §5.4) |
| [ADR-005](#adr-005-multi-tenancy-por-tenant_id-com-rls-adiado) | Multi-tenancy por `tenant_id`, com RLS adiado | Aceita; RLS em especificação |
| [ADR-006](#adr-006-postgresql-com-drizzle-orm) | PostgreSQL com Drizzle ORM | Aceita |
| [ADR-007](#adr-007-hospedagem-em-aws-ecs-com-deploy-por-tag) | Hospedagem em AWS ECS com deploy por tag | Aceita (diverge do RFC §5.5) |
| [ADR-008](#adr-008-observabilidade-com-nestjs-observe) | Observabilidade com NestJS Observe | Aceita (diverge do RFC §5.3.3) |
| [ADR-009](#adr-009-desenvolvimento-guiado-por-specs-e-tdd) | Desenvolvimento guiado por specs e TDD | Aceita |
| [ADR-010](#adr-010-formulários-personalizados-versionados-no-mvp) | Formulários personalizados versionados no MVP | Aceita |
| [ADR-011](#adr-011-valores-de-campos-cifrados-na-aplicação) | Valores de campos cifrados na aplicação | Aceita |
| [ADR-012](#adr-012-erros-como-chaves-de-tradução-e-paginação-por-cursor) | Erros como chaves de tradução e paginação por cursor | Aceita |
| [ADR-013](#adr-013-autenticação-própria-com-jwt-e-refresh-rotativo) | Autenticação própria com JWT e refresh rotativo | Aceita |
| [ADR-014](#adr-014-textos-legais-versionados-no-repositório) | Textos legais versionados no repositório | Aceita |
| [ADR-015](#adr-015-conflito-de-horário-garantido-pelo-banco) | Conflito de horário garantido pelo banco | Proposta (agenda em especificação) |

---

## ADR-001: Monorepo com pnpm e Turborepo

- **Contexto:** web e API são escritas em TypeScript e precisam dos mesmos contratos, mensagens de tradução e
  utilitários. O RFC §5.4 cita a consistência de tipos entre backend e frontend como motivo da escolha do Next.js.
- **Decisão:** um único repositório com pnpm workspaces (`apps/*`, `packages/*`) e Turborepo orquestrando `build`,
  `lint`, `typecheck` e `test` com cache e ordem de dependência (`turbo.json`).
- **Consequências:** uma mudança de contrato e seus dois consumidores entram no mesmo pull request; a CI valida tudo
  junto. Pacotes compartilhados precisam ser buildados antes do typecheck e dos testes das apps (`dependsOn: ["^build"]`).
- **Referências:** `pnpm-workspace.yaml`, `turbo.json`, [Como contribuir](Como-Contribuir).

## ADR-002: NestJS com CQRS e portas e adaptadores

- **Contexto:** o RFC §5.4 escolheu NestJS pela compatibilidade com DDD e arquitetura hexagonal, tendo como referência
  o [domain-driven-hexagon](https://github.com/Sairyss/domain-driven-hexagon). O RFC §5.3.2 deixava CQRS e hexagonal
  completos para o Pós-MVP, para reduzir risco de entrega.
- **Decisão:** cada módulo da API é organizado por caso de uso (`commands/<caso>/`, `queries/<caso>/`), com controller
  HTTP próprio que despacha para o `CommandBus` ou `QueryBus` do `@nestjs/cqrs`. O domínio não depende de framework;
  os handlers dependem de portas (interfaces com tokens de injeção) implementadas por adaptadores em
  `infrastructure/` (Drizzle, SES, Google). Efeitos colaterais, como o envio de e-mail, saem por eventos.
- **Consequências:** cada caso de uso é pequeno e testável com portas falsas (testes unitários) e com banco real
  (testes e2e). Há mais arquivos por funcionalidade. Não há barramento distribuído nem réplica de leitura: CQRS aqui
  é organização de código, não infraestrutura (RFC §5.4, "replicação física não equivale a CQRS").
- **Divergência:** o RFC §2.7 e §5.3.2 ainda listam CQRS como Pós-MVP.
- **Referências:** `apps/api/src/modules/*`, [Arquitetura](Arquitetura#c4-nível-3--componentes-da-api).

> **TODO (dono):** registrar aqui por que o CQRS foi adotado já no MVP e atualizar o RFC §2.7 e §5.3.2.

## ADR-003: Next.js com BFF e tokens em cookies httpOnly

- **Contexto:** o RFC §5.3.1 escolheu Next.js (SSR, roteamento por arquivos, ecossistema React). Tokens de sessão em
  `localStorage` ficariam expostos a scripts da página.
- **Decisão:** o navegador só fala com a web. Rotas BFF em `apps/web/src/app/api/**` guardam access e refresh token em
  cookies httpOnly e chamam a API com `Authorization: Bearer`. A API não lê cookies.
- **Consequências:** tokens fora do alcance de JavaScript da página; a API continua stateless (RNF-22). A web precisa
  informar à API o IP real do visitante, o que exigiu a lista de chamadores confiáveis (SPEC-0009). Cada endpoint da
  API tem uma rota correspondente no BFF.
- **Referências:** `docs/architecture/api-convention.md` (seção Auth), SPEC-0009.

## ADR-004: Contratos Zod compartilhados em `packages/schemas`

- **Contexto:** o RFC §5.4 previa `class-validator` nos DTOs da API e Zod só para dados fora dos DTOs. Com web e API
  no mesmo monorepo, duas definições de cada contrato tenderiam a divergir.
- **Decisão:** formatos de requisição, resposta e erro existem **somente** em `packages/schemas` (Zod 4). A API valida
  com `ZodBody` e gera o OpenAPI com `zod-openapi`; a web valida formulários e respostas com os mesmos schemas. A
  normalização (e-mail em minúsculas, slug, limites de tamanho) faz parte do contrato.
- **Consequências:** uma única fonte de verdade; mudar um endpoint começa pelo contrato. Depois de alterar
  `packages/schemas` é preciso rebuildar o pacote (`pnpm --filter @planici/schemas build`) antes do typecheck das apps.
- **Divergência:** o RFC §5.4 ainda descreve `class-validator` como ferramenta primária.
- **Referências:** `packages/schemas/src/`, [`CLAUDE.md`](https://github.com/angeluciel/planici/blob/main/CLAUDE.md)
  (Non-negotiables).

## ADR-005: Multi-tenancy por `tenant_id`, com RLS adiado

- **Contexto:** cada profissional só pode ver os próprios dados (RN-02). O RNF-07 e o RFC §5.3.2 pedem Row-Level
  Security no PostgreSQL, com `SET LOCAL app.current_tenant` por transação.
- **Decisão:** banco compartilhado com a coluna `tenant_id` em toda tabela operacional, inclusive tabelas de junção;
  a organização ativa é resolvida no servidor pelo `ActiveTenantGuard` a partir do vínculo do usuário, e todo
  repositório filtra por ela. Em 2026-11-09 o dono decidiu adiar o RLS para uma spec de plataforma cobrindo todas as
  tabelas, a ser feita antes do lançamento (forms-overview, C-8). Essa spec é a SPEC-0010 (rascunho).
- **Consequências:** isolamento coberto por testes e2e contra PostgreSQL real, mas dependente de a aplicação nunca
  esquecer o filtro. O RNF-07 só fica atendido com a SPEC-0010.
- **Referências:** [Modelo de dados](Modelo-de-Dados#isolamento-por-tenant), SPEC-0010, `tenant-isolation.e2e-spec.ts`.

## ADR-006: PostgreSQL com Drizzle ORM

- **Contexto:** o RFC §5.4 escolheu PostgreSQL por ACID, JSONB, RLS e `EXCLUDE USING gist` (conflito de horário). O
  RFC §5.5 prevê migrações geradas com `drizzle-kit generate`.
- **Decisão:** Drizzle ORM com `node-postgres`; esquema declarado em TypeScript (`apps/api/src/database/schema/`) e
  migrações SQL geradas em `apps/api/drizzle/`. Os arquivos de `apps/api/drizzle/meta/**` nunca são editados à mão.
- **Consequências:** consultas parametrizadas (proteção contra SQL injection, RNF-10) e tipos inferidos do esquema.
  Como as mensagens de erro do Drizzle incluem os parâmetros da consulta, os repositórios as convertem em erros
  próprios para não vazar dados pessoais em logs, e a instrumentação do Observe ignora o pool e o Drizzle.
- **Referências:** `apps/api/src/database/`, `apps/api/src/shared/` (`guardQuery`), `apps/api/src/app.module.ts`.

## ADR-007: Hospedagem em AWS ECS com deploy por tag

- **Contexto:** o RFC §5.5 planejava AWS Amplify (web), AWS Lambda (API) e Neon (PostgreSQL), com orçamento baixo
  (RNF-04).
- **Decisão:** web e API rodam como dois contêineres na mesma tarefa ECS (`planici-task`, serviço `planici-service`,
  cluster `planici-1`, região `us-east-2`), atrás de um Application Load Balancer, com Cloudflare na frente. As
  imagens ficam no Amazon ECR com tags imutáveis. O deploy acontece quando uma tag SemVer `vX.Y.Z` de um commit da
  `main` é enviada; merge na `main` não faz deploy. A autenticação do GitHub Actions na AWS usa OIDC, sem chave
  estática.
- **Consequências:** rollback é redeploy de uma tag anterior, reaproveitando as imagens já publicadas. Web e API
  escalam juntas. Ver [Deploy e operação](Deploy-e-Operacao).
- **Divergência:** o RFC §5.5 ainda descreve Amplify + Lambda.
- **Referências:** `.github/workflows/cd.yaml`, `CONTRIBUTING.md` (Releases e deploy).

> **TODO (dono):** registrar o motivo da troca de Amplify + Lambda por ECS, confirmar o provedor do PostgreSQL de
> produção e atualizar o RFC §5.3.3 e §5.5.

## ADR-008: Observabilidade com NestJS Observe

- **Contexto:** o RNF-21 pede alerta em até 5 minutos após uma falha; o RFC §5.3.3 previa Sentry e um monitor de
  uptime dedicado.
- **Decisão:** a API envia traces, erros, logs e métricas ao [NestJS Observe](https://observe.nestjs.com) pelo
  `ObserveModule` (desligado em testes). O pool do PostgreSQL e o Drizzle não são instrumentados, para não capturar
  parâmetros de consulta com dados pessoais.
- **Consequências:** erros da API ficam rastreáveis com o `x-trace-id` devolvido em cada resposta. A web não tem
  rastreamento de erros e não há monitor de uptime.
- **Divergência:** o RFC §5.3.3 e o RNF-21 citam Sentry.
- **Referências:** `apps/api/src/app.module.ts`, `apps/api/AGENTS.md`.

> **TODO (dono):** definir monitor de uptime e regra de alerta (RNF-21) e atualizar o RFC.

## ADR-009: Desenvolvimento guiado por specs e TDD

- **Contexto:** o RFC descreve requisitos em nível de produto; implementar direto a partir dele deixava regras,
  erros e estados de tela em aberto. O RNF-19 pede TDD nos fluxos críticos.
- **Decisão:** toda mudança de comportamento observável começa por uma spec em `docs/specs/` (modelo
  `SPEC-TEMPLATE.md`): regras citando o RFC, permissões e isolamento, erros, contrato, estados de tela e critérios de
  aceite Given/When/Then com IDs permanentes (`AC-XXXX-NN`). A spec passa por revisão e aprovação do dono, depois
  ganha um plano de implementação (também aprovado) com o escopo de arquivos. Os testes que provam cada critério são
  escritos antes do código e levam o ID no nome. Refatorações sem mudança de comportamento não precisam de spec.
- **Consequências:** rastreabilidade de requisito → critério → teste; divergências com o RFC ficam registradas na
  spec. O fluxo é mais lento para mudanças pequenas.
- **Referências:** [Como contribuir](Como-Contribuir#fluxo-de-specs), `docs/specs/SPEC-TEMPLATE.md`.

## ADR-010: Formulários personalizados versionados no MVP

- **Contexto:** o RFC original deixava formulários personalizados no Pós-MVP, com campos fixos para clientes. A
  usuária de origem precisa registrar dados específicos do seu atendimento (RFC §2.8).
- **Decisão:** em 2026-11-09 o dono decidiu que formulários são o foco principal do produto e entram no MVP (D-1,
  D-5). Clientes e serviços são criados a partir de exatamente um modelo e ficam ligados a ele (D-4); os campos fixos
  viram campos de sistema travados no modelo (D-2, D-14). Modelos são versionados: mudar a estrutura publica uma
  nova versão, e cada cadastro fica ligado à versão com que foi criado ou migrado (D-10, D-11).
- **Consequências:** clientes e serviços compartilham o mesmo mecanismo de preenchimento (`RecordService`,
  SPEC-0003). O modelo de dados ganhou tabelas de versão e de cadastro. Toda organização começa com um modelo
  "Cliente" e um "Serviço" padrão (D-6).
- **Referências:** `docs/specs/forms-overview.md`, SPEC-0001 a SPEC-0005, RFC §7 (marco M6b).

## ADR-011: Valores de campos cifrados na aplicação

- **Contexto:** campos personalizados podem conter dados pessoais e sensíveis (art. 11 da LGPD, RFC §6).
- **Decisão:** os valores de `form_record_values` são cifrados na API com AES-256-GCM antes de gravar, com
  `key_version` para rotação de chave. Tipos de dado pessoal (CPF, endereço, nome completo, e-mail, telefone) são
  sempre "Dado protegido" e aparecem mascarados até o profissional pedir para vê-los (D-3, D-7).
- **Consequências:** um vazamento do banco não expõe os valores sem a chave. Esses valores não podem ser buscados nem
  ordenados no banco; busca e ordenação usam só os campos de sistema.
- **Referências:** SPEC-0002, SPEC-0003 (R9, R11), `apps/api/src/shared/crypto/field-value.cipher.ts`.

## ADR-012: Erros como chaves de tradução e paginação por cursor

- **Contexto:** a interface existe em pt-BR e en-US, e listas como clientes e serviços crescem sem limite (RNF-23).
- **Decisão:** erros da API são `{ "error": "<chave>", "field": "<campo>" }`, sem texto traduzido; a web traduz a
  chave com next-intl. Listas usam paginação por cursor opaco (`limit`, `after`, `nextCursor`), com ordenação estável
  terminando em `id`, e o cursor fica preso aos filtros com que foi emitido. Dinheiro é inteiro em centavos com o
  código da moeda (D-9).
- **Consequências:** toda chave nova precisa de texto em `packages/i18n/messages/pt-BR.json` e `en-US.json`. Não há
  número de página nem total, salvo quando a spec pede.
- **Referências:** `docs/architecture/api-convention.md`.

## ADR-013: Autenticação própria com JWT e refresh rotativo

- **Contexto:** o RNF-08 pede bcrypt com custo ≥ 12, JWT com expiração ≤ 24h e refresh tokens rotativos invalidados no
  logout; o RF-02 pede login com Google.
- **Decisão:** autenticação implementada na própria API: senha com bcrypt (custo 12), access token JWT de 15 minutos,
  refresh token de 30 dias guardado como hash, rotacionado a cada uso e agrupado em famílias para revogação em caso
  de reuso. Login com Google valida o ID token no servidor. Cadastro com verificação do e-mail por código de 6
  dígitos (só o hash é guardado). Rate limit por IP e bloqueio por e-mail contra força bruta.
- **Consequências:** nenhum provedor de identidade pago; a segurança da sessão é responsabilidade do projeto e é
  coberta por testes unitários e e2e.
- **Referências:** `apps/api/src/modules/auth`, `apps/api/src/config/env.schema.ts`, RFC §6.1.

## ADR-014: Textos legais versionados no repositório

- **Contexto:** o RNF-12 exige registrar a versão dos Termos e da Política aceitos no cadastro.
- **Decisão:** os textos são arquivos MDX por documento, data de versão e idioma em `apps/web/src/content/legal/`,
  listados em `published.json` com hash. Um texto publicado na `main` não pode ser alterado nem removido (um teste
  compara com a `main`). A página pública mostra a versão vigente e seu identificador; o aceite registra documento,
  versão, data, IP e user agent. Agentes de IA nunca redigem esses textos: o dono os fornece.
- **Consequências:** a versão aceita é sempre recuperável pelo histórico do Git. Mudar um texto exige nova versão.
  Não há arquivo público de versões anteriores (fora do escopo da SPEC-0013).
- **Referências:** SPEC-0013, [Conformidade](Conformidade).

## ADR-015: Conflito de horário garantido pelo banco

- **Contexto:** duas requisições simultâneas (profissional e link público) poderiam passar pela checagem de conflito
  antes de gravar (RN-10, RFC §3.2 Fluxo 1).
- **Decisão proposta:** constraint `EXCLUDE USING gist` sobre o intervalo de tempo do agendamento (extensão
  `btree_gist`), com `SELECT ... FOR UPDATE` como alternativa; a violação vira erro de conflito de horário.
- **Consequências:** proteção contra overbooking mesmo sob concorrência; exige testes de concorrência (RNF-19).
- **Referências:** RFC §5.3.2 (Scheduling module), SPEC-0014 (rascunho).
