# Deploy e operação

Como o Planici é construído, testado, publicado e acompanhado. Fontes:
[`.github/workflows/ci.yaml`](https://github.com/angeluciel/planici/blob/main/.github/workflows/ci.yaml),
[`.github/workflows/cd.yaml`](https://github.com/angeluciel/planici/blob/main/.github/workflows/cd.yaml),
[`CONTRIBUTING.md`](https://github.com/angeluciel/planici/blob/main/CONTRIBUTING.md) e os Dockerfiles de
`apps/api` e `apps/web`.

## Ambientes

| Ambiente | Onde | Banco | Como sobe |
| --- | --- | --- | --- |
| Desenvolvimento | Máquina do desenvolvedor | PostgreSQL 18 no Docker (`compose.dev.yaml`, porta 5433, em memória) | `pnpm dev` (ver [Como contribuir](Como-Contribuir)) |
| CI | GitHub Actions | PostgreSQL efêmero via Testcontainers nos testes e2e | A cada pull request para `dev` ou `main` e a cada push na `main` |
| Produção | AWS ECS, região `us-east-2` | PostgreSQL gerenciado | Tag de release `vX.Y.Z` na `main` |

Não há ambiente de homologação (staging): o que é validado na CI vai direto para produção quando o dono cria a tag.

> **TODO (dono):** confirmar o provedor do PostgreSQL de produção (o RFC §5.5 cita Neon) e o endereço público.

## Topologia de produção

```mermaid
flowchart LR
    user([Navegador]) -->|HTTPS| cf[Cloudflare<br/>DNS e proxy]
    cf --> alb[Application Load Balancer<br/>us-east-2]
    subgraph ecs["ECS · serviço planici-service · tarefa planici-task"]
        web["web<br/>Next.js standalone · :3000"]
        api["api<br/>NestJS · :5000"]
        web -->|HTTP local| api
    end
    alb --> web
    api --> db[(PostgreSQL)]
    api --> ses[AWS SES]
    api --> obs[NestJS Observe]
    ecr[(Amazon ECR<br/>planici-api · planici-web)] -.->|imagens| ecs
    gha[GitHub Actions] -.->|OIDC, push de imagens,<br/>nova task definition| ecr
```

- **Uma tarefa, dois contêineres.** A imagem da web (`apps/web/Dockerfile`) roda o servidor *standalone* do Next.js
  na porta 3000; a da API (`apps/api/Dockerfile`) roda `node dist/main.js` na porta 5000. Só a web recebe tráfego
  do load balancer; a API é chamada pelo BFF.
- **IP do visitante.** Como a requisição passa por Cloudflare e pelo load balancer, a web descobre o IP real: se a
  conexão vem do ponto de entrada (`ENTRY_PROXY_RANGES`), lê o último `X-Forwarded-For`; se esse endereço é da
  Cloudflare (faixas publicadas, em `cloudflare-ranges.ts`), usa o `CF-Connecting-IP`. Depois repassa o IP à API, que
  só aceita esse dado de `TRUSTED_CALLERS` (SPEC-0009).
- **Saúde.** `GET /api/health` na API e `GET /api/health` na web.

## Integração contínua (CI)

Workflow `CI` (`.github/workflows/ci.yaml`). Dispara em pull requests para `main` e `dev`, em push na `main` e quando
chamado pelo CD.

```mermaid
flowchart LR
    pr([PR / push main / chamada do CD]) --> q[Lint e Typecheck]
    pr --> t[Testes unitários<br/>+ cobertura da API]
    pr --> e[E2E da API<br/>Testcontainers]
    q --> b[Build]
    t --> b
    e --> b
    q --> s[Análise SonarCloud<br/>só PR e push na main]
    t --> s
```

| Job | O que faz |
| --- | --- |
| Lint & Typecheck | `pnpm ci`, `pnpm lint` (Biome na web e pacotes, oxlint na API), `pnpm typecheck` |
| Unit Tests | `pnpm test` (Vitest em todo o monorepo) e `pnpm --filter api test:cov`; publica a cobertura da API como artefato |
| API E2E | Builda os pacotes dos quais a API depende e roda `pnpm --filter api test:e2e` contra PostgreSQL em contêiner |
| Build | `pnpm build` de tudo, depois que os três jobs acima passam |
| SonarQube Analysis | Gera cobertura unitária e e2e da API e a cobertura da web, confere os três relatórios LCOV e envia a análise ao SonarCloud |

Localmente, o hook `pre-commit` roda o Biome nos arquivos preparados e o `pre-push` roda `pnpm test`.

## Entrega contínua (CD)

Workflow `CD` (`.github/workflows/cd.yaml`). **Merge na `main` não faz deploy.** O deploy em produção começa quando
uma tag SemVer `vX.Y.Z` que aponta para um commit da `main` é enviada. A versão vale para o produto inteiro (web e API
saem juntas).

| Etapa | O que faz |
| --- | --- |
| Verify release tag | Confere o formato `vX.Y.Z` e que o commit da tag está na `main` |
| CI | Roda o workflow de CI de novo no commit da tag (pulado em redeploy manual de uma tag já publicada) |
| Build and deploy to ECS | Assume uma role da AWS via OIDC (sem chave estática), faz login no ECR, gera e envia as imagens `planici-api` e `planici-web` com a tag da versão (reaproveita se já existirem; as tags no ECR são imutáveis), renderiza a nova task definition com as duas imagens, atualiza o serviço e espera ele estabilizar |
| Publish GitHub release | Cria a release no GitHub com notas geradas automaticamente |

O job de deploy roda no *environment* `production` do GitHub, e só um deploy roda por vez
(`concurrency: deploy-production`).

### Publicar uma versão

```bash
git switch main
git pull --ff-only
git tag -a v1.1.0 -m "v1.1.0"
git push origin v1.1.0
```

Antes da 1.0, o minor sobe para funcionalidades e o patch para correções. Hotfix: branch `hotfix/*` a partir da `main`,
PR para a `main`, tag do patch e depois trazer a correção para a `dev`.

### Rollback

Rode o workflow **CD** manualmente a partir da `main` (*Actions → CD → Run workflow*) informando uma tag anterior. As
imagens dessa versão já estão no ECR e não são geradas de novo; o ECS troca a tarefa e espera estabilizar.

O rollback troca apenas o código. **Migrações de banco não são revertidas**: antes de voltar para uma versão
anterior a uma migração, confira se o esquema novo continua compatível com o código antigo.

### Migrações de banco

As migrações são arquivos SQL gerados pelo `drizzle-kit` em `apps/api/drizzle/` e aplicadas com
`drizzle-kit migrate`. Em desenvolvimento, `pnpm dev` (ou `pnpm db:migrate`) as aplica no PostgreSQL do Docker.

> **TODO (dono):** o workflow de CD não aplica migrações. Documentar como elas chegam ao banco de produção (o RFC
> §5.5 prevê aplicação automática no pipeline, bloqueando o deploy se falhar).

## Configuração

A API valida as variáveis de ambiente na inicialização
([`apps/api/src/config/env.schema.ts`](https://github.com/angeluciel/planici/blob/main/apps/api/src/config/env.schema.ts))
e não sobe se faltar alguma obrigatória. Os modelos estão em `.env.example` (raiz) e `apps/api/.env.example`.
Nenhum valor real fica no repositório.

| Grupo | Variáveis (API) |
| --- | --- |
| Servidor | `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `WEB_APP_URL`, `TRUSTED_CALLERS` |
| Banco | `DATABASE_URL`, `DATABASE_POOL_MAX`, `DATABASE_SSL` |
| Sessão | `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`, `JWT_EMAIL_VERIFICATION_TTL`, `BCRYPT_COST` |
| Cadastro e login | `EMAIL_CODE_TTL_MINUTES`, `EMAIL_CODE_MAX_ATTEMPTS`, `EMAIL_CODE_RESEND_SECONDS`, `PASSWORD_RESET_TTL_MINUTES`, `LOGIN_MAX_FAILURES`, `LOGIN_LOCKOUT_MINUTES`, `GOOGLE_CLIENT_ID` |
| Dados | `FIELD_VALUES_KEY` (chave AES-256-GCM dos campos personalizados) |
| E-mail | `MAIL_DRIVER` (`ses` só em produção, `console` fora dela), `SES_FROM_EMAIL`, `AWS_REGION` |
| Observabilidade | `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` |

Na web: `API_URL` (mesma porta do `PORT` da API), `WEB_APP_URL`, `JWT_SECRET`, `ENTRY_PROXY_RANGES` e
`NEXT_PUBLIC_GOOGLE_CLIENT_ID` (embutida no build pelo CD a partir das variáveis do repositório). As credenciais da AWS
vêm da role da tarefa ECS, não de variáveis.

## Monitoramento e observabilidade

| O quê | Como |
| --- | --- |
| Erros, traces, logs e métricas da API | [NestJS Observe](https://observe.nestjs.com), via `ObserveModule` (desligado em testes) |
| Correlação | Toda resposta da API leva o header `x-trace-id` (reaproveitado se a requisição já trouxer um) |
| Logs sem dados pessoais | Erros do banco são convertidos antes de registrar; o pool e o Drizzle não são instrumentados |
| Saúde do deploy | O CD espera o serviço ECS estabilizar; endpoints `/api/health` na web e na API |
| Disponibilidade da tarefa | O ECS substitui tarefas que param |

> **TODO (dono):** o RNF-21 pede alerta em até 5 minutos após uma falha, com monitor de uptime. Não há monitor de
> uptime nem regra de alerta documentados, e a web não tem rastreamento de erros. Documentar (ou configurar) o
> monitor, o canal de alerta e quem responde.

> **TODO (dono):** documentar backup e restauração do banco de produção (RNF-05, RNF-06: frequência, retenção e
> como restaurar).

## Análise estática (SonarCloud)

- **Projeto:** [`angeluciel_planici`](https://sonarcloud.io/project/overview?id=angeluciel_planici), organização
  `angeluciel` (`sonar-project.properties`).
- **O que entra:** código de `apps/` e `packages/`; testes, migrações geradas, `node_modules`, builds e relatórios
  ficam fora. Arquivos de módulo do Nest, o bootstrap e as declarações de tabela ficam fora da cobertura.
- **Cobertura:** três relatórios LCOV são mesclados — testes unitários da API (`apps/api/coverage`), testes e2e da API
  (`apps/api/coverage-e2e`, que cobrem controllers, repositórios e adaptadores) e testes da web (`apps/web/coverage`).
- **Quando roda:** em pull requests e em push na `main`. Não roda nas tags de release.
- **Quality gate (new code):** cobertura ≥ 80%, duplicação ≤ 3%, notas A de confiabilidade, segurança e
  manutenibilidade, 100% dos security hotspots revisados.

Situação da `main` em 3 de dezembro de 2026: cobertura total 75,1% (API 93,9%, web 68,7%), 0 bugs, 0
vulnerabilidades, 74 code smells, 1,0% de duplicação, cerca de 29,7 mil linhas. O quality gate está **reprovado** por
cobertura de código novo de 79,0% (mínimo 80%). Valores atualizados no painel do SonarCloud.

Para analisar localmente há um SonarQube Community em `compose.sonar.yml` (porta 9000).

> **TODO (dono):** o RNF-20 pede quality gate bloqueante antes do deploy. Hoje o job do Sonar só reporta e não roda
> no CD. Confirmar se o quality gate e os jobs da CI são *required checks* na proteção das branches `main` e `dev`, e
> documentar aqui.
