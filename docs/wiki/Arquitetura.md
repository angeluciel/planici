# Arquitetura

O Planici é um monorepo (pnpm workspaces + Turborepo) com duas aplicações e pacotes compartilhados:

| Pasta | O que é | Tecnologias |
| --- | --- | --- |
| `apps/web` | Interface web e BFF (backend for frontend) | Next.js 16 (App Router), React 19, next-intl, TanStack Query, React Hook Form, Tailwind CSS 4 |
| `apps/api` | API REST | NestJS 12, `@nestjs/cqrs`, Drizzle ORM, PostgreSQL, Zod |
| `packages/schemas` | Contratos de requisição, resposta e erro, compartilhados por web e API | Zod 4 |
| `packages/i18n` | Mensagens pt-BR e en-US | JSON |
| `packages/transactional` | Modelos de e-mail (`@planici/emails`) | React Email |
| `packages/utils` | Utilitários compartilhados | TypeScript |
| `packages/biome-config` | Configuração de lint/format do Biome | Biome |

Os diagramas abaixo seguem o [modelo C4](https://c4model.com) e mostram o sistema **como está implementado**.
Componentes planejados no RFC que ainda não existem (link público, agenda, pagamentos, AWS S3 para fotos) aparecem
apenas no texto.

## C4 nível 1 — Contexto

```mermaid
C4Context
    title Planici — diagrama de contexto

    Person(pro, "Profissional", "Autônomo que gerencia clientes, serviços e, em breve, agenda e finanças")
    Person_Ext(cliente, "Cliente final", "Solicitará horários pelo link público (planejado)")

    System(planici, "Planici", "Gestão de agenda e negócios para profissionais independentes")

    System_Ext(google, "Google Identity", "Login com conta Google")
    System_Ext(ses, "AWS SES", "E-mail transacional: código de verificação e redefinição de senha")
    System_Ext(observe, "NestJS Observe", "Traces, erros, logs e métricas da API")

    Rel(pro, planici, "Usa", "HTTPS")
    Rel(cliente, planici, "Solicita horário", "HTTPS, planejado")
    Rel(planici, google, "Valida o ID token do Google")
    Rel(planici, ses, "Envia e-mails")
    Rel(ses, pro, "Entrega e-mails")
    Rel(planici, observe, "Envia telemetria")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## C4 nível 2 — Containers

```mermaid
C4Container
    title Planici — diagrama de containers

    Person(pro, "Profissional", "Navegador no celular ou no computador")

    System_Boundary(planici, "Planici") {
        Container(web, "Aplicação web", "Next.js 16, React 19", "Páginas em pt-BR e en-US e rotas BFF /api/*. Guarda os tokens em cookies httpOnly e repassa o access token à API")
        Container(api, "API", "NestJS 12, Node.js 26", "REST em /api/v1. Casos de uso em CQRS, contratos Zod, Swagger em /docs")
        ContainerDb(db, "Banco de dados", "PostgreSQL", "Usuários, organizações, modelos de formulário, clientes, serviços, aceites")
    }

    System_Ext(google, "Google Identity", "OAuth / ID token")
    System_Ext(ses, "AWS SES", "E-mail transacional")
    System_Ext(observe, "NestJS Observe", "Observabilidade")

    Rel(pro, web, "Usa", "HTTPS")
    Rel(pro, google, "Entra com a conta Google", "Google Identity Services")
    Rel(web, api, "Chama", "HTTP/JSON, Bearer token")
    Rel(api, db, "Lê e grava", "SQL via Drizzle e node-postgres")
    Rel(api, google, "Valida ID token", "google-auth-library")
    Rel(api, ses, "Envia e-mails", "AWS SDK SESv2")
    Rel(api, observe, "Envia telemetria", "@nestjs/observe")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

### Por que um BFF

O navegador nunca fala diretamente com a API. As rotas em `apps/web/src/app/api/**/route.ts`:

- guardam o access token e o refresh token em cookies httpOnly, renovam a sessão e repassam o token à API como
  `Authorization: Bearer` (a API não lê cookies — `docs/architecture/api-convention.md`, seção Auth);
- guardam a organização ativa em um cookie e a enviam no header `X-Tenant-Id`; a API só a aceita se o usuário tiver
  vínculo ativo com ela;
- informam à API o endereço IP real do visitante, que a API só aceita de chamadores confiáveis (`TRUSTED_CALLERS`,
  SPEC-0009), para rate limit, tentativas de login e registro de aceite;
- validam as respostas com os mesmos schemas Zod de `@planici/schemas` e devolvem os erros no formato
  `{ "error": "<chave>", "field": "<campo>" }`, que a interface traduz com next-intl.

O `apps/web/src/proxy.ts` (middleware do Next.js) resolve o idioma do endereço (`/pt-BR`, `/en-US`) e redireciona
quem não tem sessão para `/login` nas áreas privadas (`/@me`, `/orgs`, `/create-tenant`). Isso é conveniência de
navegação: **a autorização é sempre feita na API**.

## C4 nível 3 — Componentes da API

Cada módulo de domínio da API segue o mesmo recorte vertical, inspirado no
[domain-driven-hexagon](https://github.com/Sairyss/domain-driven-hexagon): uma pasta por caso de uso com o
controller HTTP, o comando ou consulta e o handler; o domínio sem dependência de framework; portas (interfaces) e
adaptadores (Drizzle, SES, Google, JWT).

```mermaid
C4Component
    title API — diagrama de componentes

    Container(web, "Aplicação web (BFF)", "Next.js", "Chama a API com Bearer token")
    ContainerDb(db, "PostgreSQL", "Drizzle ORM")
    System_Ext(ses, "AWS SES", "E-mail")
    System_Ext(google, "Google Identity", "ID token")

    Container_Boundary(api, "API NestJS") {
        Component(guards, "Guards", "ThrottlerGuard, JwtAccessGuard, ActiveTenantGuard", "Rate limit por IP, sessão válida e organização ativa do usuário")
        Component(controllers, "Controllers HTTP", "Um por caso de uso", "Validam o corpo com ZodBody e os schemas de @planici/schemas")
        Component(bus, "Barramentos CQRS", "CommandBus, QueryBus, EventBus", "Despacham comandos, consultas e eventos")
        Component(handlers, "Handlers de caso de uso", "CommandHandler, QueryHandler", "create-client, list-services, update-form, login...")
        Component(domain, "Domínio", "Entidades, value objects, erros, eventos", "Regras de negócio, sem framework")
        Component(ports, "Portas", "Interfaces e tokens de injeção", "Repositórios, mailer, verificador de token")
        Component(repos, "Repositórios Drizzle", "Adaptadores de persistência", "Sempre filtram por tenant_id")
        Component(mailer, "SesMailer", "Adaptador de e-mail", "ConsoleMailer em desenvolvimento")
        Component(gverifier, "GoogleTokenVerifier", "Adaptador de autenticação", "Valida o ID token do Google")
        Component(evhandlers, "Event handlers", "EventsHandler", "Enviam o código de verificação e o link de redefinição")
        Component(crosscut, "Transversais", "DomainExceptionFilter, TraceInterceptor, FieldValueCipher", "Erros padronizados, x-trace-id, AES-256-GCM")
    }

    Rel(web, guards, "HTTP /api/v1")
    Rel(guards, controllers, "Requisição autorizada")
    Rel(controllers, bus, "execute(comando ou consulta)")
    Rel(bus, handlers, "Despacha")
    Rel(handlers, domain, "Aplica regras")
    Rel(handlers, ports, "Depende de")
    Rel(repos, ports, "Implementa")
    Rel(mailer, ports, "Implementa")
    Rel(gverifier, ports, "Implementa")
    Rel(handlers, bus, "Publica eventos")
    Rel(bus, evhandlers, "Entrega eventos")
    Rel(evhandlers, mailer, "Envia e-mail")
    Rel(repos, db, "SQL")
    Rel(mailer, ses, "SESv2")
    Rel(gverifier, google, "Certificados do Google")

    UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

### Módulos

| Módulo | Pasta | Responsabilidade | Specs |
| --- | --- | --- | --- |
| Auth | `apps/api/src/modules/auth` | Cadastro, código de verificação por e-mail, login (e-mail/senha e Google), refresh e logout, redefinição de senha, aceite dos documentos legais | SPEC-0009, SPEC-0013 |
| Tenants | `apps/api/src/modules/tenants` | Organizações e vínculos; `ActiveTenantGuard` resolve a organização ativa a partir do vínculo do usuário | SPEC-0008 |
| Forms | `apps/api/src/modules/forms` | Modelos de formulário, campos, versões e prévia do impacto de uma alteração | SPEC-0001, SPEC-0002 |
| Records | `apps/api/src/modules/records` | `RecordService`: preenchimento e validação de cadastros, valores cifrados, migração de versão | SPEC-0003 |
| Clients | `apps/api/src/modules/clients` | Clientes, atestado de consentimento, lista com cursor, filtros e total | SPEC-0004, SPEC-0006, SPEC-0007 |
| Services | `apps/api/src/modules/services` | Serviços (duração e preço em centavos), lista com cursor | SPEC-0005 |
| Legal | `apps/api/src/modules/legal` | Versões vigentes dos Termos e da Política de Privacidade | SPEC-0013 |
| Mail | `apps/api/src/modules/mail` | Porta `Mailer` com adaptadores SES e console, modelos de e-mail | — |
| Health | `apps/api/src/health` | `GET /api/health` | — |

Rotas, convenções de status, erros, paginação e rate limit:
[`docs/architecture/api-convention.md`](https://github.com/angeluciel/planici/blob/main/docs/architecture/api-convention.md).

## Fluxo de uma requisição

Exemplo: criar um cliente (SPEC-0004).

```mermaid
sequenceDiagram
    autonumber
    actor P as Profissional
    participant W as Web (página + BFF)
    participant A as API
    participant D as PostgreSQL

    P->>W: Envia o formulário "Novo cliente"
    W->>W: Lê o access token do cookie httpOnly
    W->>A: POST /api/v1/clients (Bearer, X-Tenant-Id, IP do visitante)
    A->>A: ThrottlerGuard, JwtAccessGuard, ActiveTenantGuard
    A->>A: ZodBody valida o envelope com @planici/schemas
    A->>A: CommandBus → CreateClientHandler (regras de domínio)
    A->>D: INSERT em form_records, form_record_values (cifrados) e clients, com tenant_id
    D-->>A: OK
    A-->>W: 201 + ClientResponse
    W-->>P: Mostra o cliente criado
```

Falhas esperadas viram subclasses de `DomainError` e saem pelo `DomainExceptionFilter` como
`{ "error": "<chave>", "field": "<campo>" }`; falhas inesperadas viram `500 { "error": "unexpected" }`. O
`TraceInterceptor` devolve um `x-trace-id` em toda resposta.

## Contratos compartilhados

Formatos de requisição e resposta existem **apenas** em `packages/schemas`. A API valida com eles (`ZodBody`) e gera o
OpenAPI a partir deles (`zod-openapi`); a web valida as respostas e os formulários com os mesmos schemas. Mudar um
endpoint começa mudando o contrato (ver [Decisões técnicas, ADR-004](Decisoes-Tecnicas#adr-004-contratos-zod-compartilhados-em-packagesschemas)).

Documentação OpenAPI: Swagger UI em `/docs` e JSON em `/docs/openapi.json` na API (em desenvolvimento,
`http://localhost:<PORT>/docs`). Em produção a API só é acessível pela web.

## Infraestrutura

A topologia de produção, o pipeline e a operação estão em [Deploy e operação](Deploy-e-Operacao).

## Diferenças em relação ao RFC

O RFC §5 descreve a arquitetura planejada em julho de 2026. A implementação mudou em três pontos, registrados em
[Decisões técnicas](Decisoes-Tecnicas):

| Tema | RFC §5 | Implementado |
| --- | --- | --- |
| Estilo da API | NestJS modular; CQRS e hexagonal completos como Pós-MVP | CQRS (`@nestjs/cqrs`) com portas e adaptadores desde o início (ADR-002) |
| Validação | `class-validator` nos DTOs | Schemas Zod compartilhados (ADR-004) |
| Hospedagem | Amplify (web) + Lambda (API) + Neon | Web e API na mesma tarefa ECS atrás de um ALB, com Cloudflare na frente (ADR-007) |
| Isolamento | RLS no PostgreSQL com `SET LOCAL app.current_tenant` | Isolamento na API; RLS em especificação (SPEC-0010, ADR-005) |
| Observabilidade | Sentry + monitor de uptime | NestJS Observe na API (ADR-008) |

> **TODO (dono):** as imagens C4 do RFC (`docs/img/diagrams/C4/*.png`) ainda mostram RabbitMQ, filas e o módulo de
> notificações como MVP (aviso no RFC §5.1). Substituí-las por estes diagramas ou atualizar o RFC §5.
