# Como contribuir

Contribuições são bem-vindas: correções, testes, documentação e funcionalidades. Esta página resume o
[`CONTRIBUTING.md`](https://github.com/angeluciel/planici/blob/main/CONTRIBUTING.md) e acrescenta o fluxo de specs.

## Antes de começar

- Leia a [Home](Home), os [Requisitos](Requisitos) e a [Arquitetura](Arquitetura) para entender escopo e estrutura.
- Para mudanças grandes ou que alterem o comportamento do produto, abra uma
  [issue](https://github.com/angeluciel/planici/issues) antes, para alinhar a solução.
- Para relatar um problema, descreva os passos para reproduzir e o resultado esperado. **Não inclua dados reais de
  clientes, credenciais ou tokens.**
- Documentação de produto (RFC, specs, wiki) é escrita em português; código, mensagens de commit e nomes técnicos,
  em inglês.

## Preparando o ambiente

Pré-requisitos: Node.js `26.5.0`, pnpm `12.3.4` (definidos em `.nvmrc`, `mise.toml` e `package.json`) e Docker.

```bash
git clone https://github.com/angeluciel/planici.git
cd planici
mise install        # opcional: instala as versões certas de Node e pnpm
pnpm install        # também instala os hooks do Husky
```

Variáveis locais (só na primeira vez):

- **API:** copie `apps/api/.env.example` para `apps/api/.env` e aponte para o banco do Docker:
  `DATABASE_URL=postgresql://planici:planici@127.0.0.1:5433/planici_dev`.
- **Web:** crie `apps/web/.env.local` com as variáveis listadas no `.env.example` da raiz. O `API_URL` precisa usar a
  mesma porta do `PORT` da API (por exemplo `PORT=5000` na API e `API_URL=http://localhost:5000` na web); com portas
  diferentes, as rotas `/api/*` da web respondem 502.

Arquivos `.env` nunca vão para o repositório.

Com o Docker rodando:

```bash
pnpm dev
```

Esse comando sobe o PostgreSQL do `compose.dev.yaml` (porta 5433), aplica as migrações, builda os pacotes
compartilhados (`schemas`, `utils`, `i18n`, `emails`) e inicia a API (`nest start --watch`) e a web (`next dev`). O
banco de desenvolvimento roda em memória: parar o contêiner apaga os dados.

| Comando | O que faz |
| --- | --- |
| `pnpm db:up` | Sobe só o PostgreSQL e espera ficar saudável |
| `pnpm db:migrate` | Aplica as migrações no PostgreSQL do Docker (sempre `127.0.0.1:5433`) |
| `pnpm db:down` | Para o PostgreSQL e **apaga os dados** |
| `pnpm dev:api`, `pnpm dev:web` | Inicia só uma aplicação (não sobe o banco) |
| `pnpm dev:email` | Pré-visualização dos e-mails na porta 3001 |
| `pnpm --filter @planici/schemas build` | Rebuilda os contratos depois de alterá-los (não há modo watch) |

Documentação da API (Swagger) em `http://localhost:<PORT>/docs`.

## Estrutura do repositório

```text
apps/
  api/          NestJS: src/modules/<módulo>/{commands,queries,domain,ports,infrastructure}
                testes unitários *.spec.ts ao lado do código; e2e em test/e2e/*.e2e-spec.ts
                migrações em drizzle/
  web/          Next.js: src/app/[lang]/... (páginas), src/app/api/... (BFF)
                testes em tests/*.test.ts(x)
packages/
  schemas/      contratos Zod compartilhados (única fonte dos formatos da API)
  i18n/         mensagens pt-BR e en-US
  transactional/ e-mails (React Email)
  utils/        utilitários
  biome-config/ configuração do Biome
docs/
  RFC.md, RFC-segmented/   requisitos e arquitetura do produto
  specs/                   especificações (SPEC-XXXX)
  architecture/            convenções técnicas (api-convention.md)
  schema.dbml              modelo de dados de referência
  wiki/                    fonte desta wiki
```

## Verificações

Na raiz:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Por pacote:

```bash
pnpm --filter api test               # unitários da API (Vitest)
pnpm --filter api test:cov           # unitários com cobertura
pnpm --filter api test:e2e           # e2e da API (Testcontainers; precisa do Docker)
pnpm --filter web test               # testes da web (Vitest + Testing Library)
pnpm --filter web test:cov           # testes da web com cobertura
pnpm --filter web lint:fix           # corrige lint e formatação da web
```

Lint e formatação: Biome na raiz, na web e nos pacotes; oxlint + Prettier na API. Os hooks locais rodam o Biome nos
arquivos preparados (`pre-commit`) e `pnpm test` (`pre-push`). A CI repete tudo em cada pull request (ver
[Deploy e operação](Deploy-e-Operacao#integração-contínua-ci)).

## Fluxo de specs

Mudanças que **não alteram comportamento** (refatoração, ferramentas, correção de digitação) vão direto para um pull
request, explicando por que o comportamento não muda.

Mudanças que **criam ou alteram comportamento observável** seguem o fluxo de specs
([ADR-009](Decisoes-Tecnicas#adr-009-desenvolvimento-guiado-por-specs-e-tdd)):

```mermaid
flowchart LR
    a[Rascunho da spec<br/>status: Draft] --> b[Revisão] --> c[Dono aprova<br/>status: Approved]
    c --> d[Plano de implementação<br/>plan_status: Draft] --> e[Dono aprova o plano<br/>plan_status: Approved]
    e --> f[Testes dos critérios<br/>escritos antes do código] --> g[Implementação] --> h[Revisão final]
    h --> i[status: Implemented]
```

1. Crie `docs/specs/SPEC-XXXX-<nome>.md` a partir do
   [`SPEC-TEMPLATE.md`](https://github.com/angeluciel/planici/blob/main/docs/specs/SPEC-TEMPLATE.md), com o próximo
   número livre. Preencha propósito, escopo, regras (cada uma citando o RFC ou marcada como suposição), comportamento,
   permissões e isolamento por organização, erros, impacto no contrato, estados de tela, perguntas em aberto e
   critérios de aceite.
2. Critérios de aceite são Given/When/Then com IDs permanentes (`AC-XXXX-NN`) e cobrem validação, permissão,
   isolamento entre organizações, conflitos e estados de tela, não só o caminho feliz.
3. O dono revisa e aprova a spec. Só critérios aprovados viram testes.
4. O plano de implementação (seção 11 da spec) lista passos e o escopo de arquivos; o dono também o aprova.
5. Os testes de cada critério são escritos antes do código e levam o ID no nome
   (`it('AC-0004-12 ...')`).
6. Ao terminar, a spec passa a `Implemented`. Se a implementação mostrar que a spec está errada, a spec é corrigida
   (nova versão no changelog), não contornada.

Se um ticket, spec, RFC, design ou o código discordarem, aponte o conflito na issue ou no PR em vez de escolher um
lado em silêncio.

O repositório traz comandos do Claude Code que automatizam esse fluxo (`/spec-new`, `/spec-review`, `/plan`,
`/implement`, `/review`, `/done`, em `.claude/`); usá-los é opcional.

## Regras que não mudam

- Formatos de requisição e resposta existem **somente** em `packages/schemas`; API e web importam de lá.
- Autorização e isolamento por organização são garantidos no servidor. Esconder algo na interface não é autorização.
  Toda tabela ou consulta de dados de uma organização carrega `tenant_id`, e há teste provando que uma organização
  não lê nem altera dados de outra.
- Nunca edite à mão `apps/api/drizzle/meta/**` nem `pnpm-lock.yaml`; use os geradores (`drizzle-kit generate`,
  `pnpm install`/`pnpm add`).
- Nunca faça commit de segredos ou de dados pessoais reais em fixtures, exemplos ou logs.
- Toda chave de erro ou texto novo precisa de tradução em `packages/i18n/messages/pt-BR.json` e `en-US.json`.

## Branches

| Branch | Papel |
| --- | --- |
| `main` | Apenas releases; protegida, avança só por PR. Tags `vX.Y.Z` daqui disparam o deploy. |
| `dev` | Integração; todo trabalho chega aqui primeiro. |
| `feat/*` (ou `features/*`) | Nova funcionalidade |
| `fix/*` | Correção de bug |
| `hotfix/*` | Correção urgente em produção, a partir da `main` |
| `refactor/*` | Refatoração sem mudança de comportamento |
| `chore/*` | Manutenção, docs, CI ou dependências |

Nomeie a branch pelo trabalho e cite a spec se houver (`feat/forms-spec-001`, `fix/typo-api-dockerfile`). Não use o
nome de pessoas ou ferramentas (`claude/*`, `usuario/*`).

## Commits

O histórico segue o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em inglês, com o ID da
spec no fim quando a mudança vem de uma spec:

```text
feat(web): show the localized not-found screen for unknown addresses [SPEC-0015]
docs(specs): approve terms and privacy implementation plan [SPEC-0013]
build(web): add MDX and heading slug dependencies [SPEC-0013]
```

Tipos usados no histórico: `feat`, `fix`, `refactor`, `test`, `docs`, `ci`, `build`. Escopos comuns: `api`, `web`,
`specs`, `schemas`. Cada commit deve ser atômico (uma mudança coerente). Mensagens não levam atribuição a ferramentas
de IA: o hook `commit-msg` rejeita `Co-authored-by`.

> **TODO (dono):** o `CONTRIBUTING.md` diz que "não há formato de commit obrigatório", mas o histórico e as regras do
> projeto usam Conventional Commits com `[SPEC-XXXX]`. Alinhar o `CONTRIBUTING.md` com esta página.

## Pull requests

1. Faça um fork (se não tiver permissão de criar branches) e crie sua branch a partir da `dev`.
2. Rode as verificações da seção anterior.
3. Abra o PR para a **`dev`** em `angeluciel/planici`, preenchendo o
   [modelo de PR](https://github.com/angeluciel/planici/blob/main/.github/PULL_REQUEST_TEMPLATE.md): resumo, issue
   relacionada, tipo de alteração, como validar, evidências (capturas de tela quando mexer na interface).
4. Mantenha o PR focado em uma mudança revisável de forma independente. Atualize testes e documentação junto.
5. Aguarde a revisão e a CI verde antes do merge.

## Contribuindo com esta wiki

O texto desta wiki fica versionado no repositório, em
[`docs/wiki/`](https://github.com/angeluciel/planici/tree/main/docs/wiki), um arquivo por página. Para propor uma
mudança na wiki, edite o arquivo correspondente e abra um pull request como qualquer outra contribuição; depois do
merge, o conteúdo é copiado para a wiki do GitHub.
