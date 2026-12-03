# Qualidade e testes

O RNF-19 define a estratégia de testes do Planici: **TDD nos fluxos críticos**, cobertura mínima de **75% no
backend** e **25% no frontend**, e ao menos um teste end-to-end do fluxo principal do MVP. O RNF-20 pede CI com gate
de testes e análise estática no SonarCloud
([RFC §2.4](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#24-requisitos-não-funcionais-rnf)).

## TDD a partir dos critérios de aceite

Cada spec termina com critérios de aceite numerados (`AC-XXXX-NN`) em Given/When/Then. No fluxo de implementação
([Como contribuir](Como-Contribuir#fluxo-de-specs)):

1. os testes de cada critério aprovado são escritos **antes** do código de produção e falham;
2. o código é escrito até eles passarem;
3. a revisão final confere critério por critério se há um teste que o prova.

O ID do critério vai no nome do teste, o que liga requisito → spec → critério → teste:

```ts
it('AC-0001-27 migrates after the typed name, trimmed (R9), and raises the revision by 1', async () => { ... });
```

Só os testes e2e da API citam critérios de aceite mais de 500 vezes.

## Tipos de teste

| Tipo | Ferramentas | Onde | Quantidade (3/dez/2026) | O que cobre |
| --- | --- | --- | --- | --- |
| Unitário — API | Vitest, SWC | `apps/api/src/**/*.spec.ts`, ao lado do código | 36 arquivos | Handlers de casos de uso com portas falsas, regras de domínio (políticas de campos, diferença entre versões de modelo), cifragem, tokens, cursor de paginação |
| End-to-end — API | Vitest, Supertest, Testcontainers (PostgreSQL real) | `apps/api/test/e2e/*.e2e-spec.ts` | 25 arquivos | Rotas HTTP completas com guards, validação, repositórios e banco: autenticação, organizações, formulários, cadastros, clientes, serviços, documentos legais, IP do cliente e **isolamento entre organizações** |
| Web | Vitest, jsdom, Testing Library | `apps/web/tests/*.test.ts(x)` | 43 arquivos | Componentes e fluxos de tela (cadastro, aceite dos termos, cabeçalho, formulários), rotas BFF, middleware de idioma e sessão, páginas legais |

Os testes de componentes consultam a interface por papel e nome acessível (`getByRole`, `getByLabelText`), o que
também verifica parte da acessibilidade (ver [Conformidade](Conformidade#acessibilidade-wcag-21-aa)).

> **TODO (dono):** o RNF-19 pede ao menos um teste E2E **no navegador** do fluxo principal (conta → tenant → serviço
> → cliente → agenda → agendamento → pagamento → visão financeira). Não há teste de navegador no repositório (os e2e
> atuais são da API) e parte do fluxo ainda não existe. Planejar a ferramenta (ex.: Playwright) e o teste.

Para testar o sistema à mão pela interface, siga o [Roteiro de teste](Roteiro-de-Teste).

## Metas e valores de cobertura

| Escopo | Meta | Valor na `main` (SonarCloud, 3/dez/2026) |
| --- | --- | --- |
| Backend (`apps/api`) | ≥ 75% (RNF-19) | **93,9%** |
| Frontend (`apps/web`) | ≥ 25% (RNF-19) | **68,7%** |
| Projeto inteiro | — | 75,1% |
| Código novo (quality gate) | ≥ 80% | 79,0% — gate reprovado |

A cobertura do backend soma os testes unitários e os e2e da API (os e2e cobrem controllers, repositórios e
adaptadores). A cobertura da web inclui `packages/schemas`, exercitado pelos testes da web. Ficam fora da cobertura:
arquivos `*.module.ts`, `apps/api/src/main.ts` e as declarações de tabela do Drizzle (`sonar-project.properties`).

> **TODO (dono):** os limites de 75% e 25% não são verificados pelo Vitest (não há `thresholds` em
> `apps/api/vitest.config.ts` nem em `apps/web/vitest.config.mts`) e o job do Sonar não bloqueia o deploy. Decidir se
> a meta vira um gate automático.

### Onde ver a cobertura

- **SonarCloud:** [painel do projeto](https://sonarcloud.io/project/overview?id=angeluciel_planici), aba *Coverage*
  (por pasta e arquivo); análises de PR aparecem no próprio pull request.
- **CI:** o job *Unit Tests* publica a cobertura da API como artefato `api-coverage-<sha>` (guardado por 7 dias).
- **Localmente:**

```bash
pnpm --filter api test:cov                 # relatório em apps/api/coverage/index.html
pnpm --filter api test:e2e --coverage      # relatório em apps/api/coverage-e2e/ (precisa do Docker)
pnpm --filter web test:cov                 # relatório em apps/web/coverage/index.html
```

## Análise estática

| Ferramenta | Escopo | Quando |
| --- | --- | --- |
| TypeScript (`tsc --noEmit`) | Todo o monorepo | `pnpm typecheck`, CI |
| Biome | Web e pacotes (lint e formatação, regras recomendadas de React, Next e acessibilidade) | `pre-commit`, `pnpm lint`, CI |
| oxlint + Prettier | API | `pnpm lint`, CI |
| SonarCloud | Bugs, vulnerabilidades, code smells, duplicação, security hotspots e cobertura | PRs e push na `main` |

Situação no SonarCloud em 3/dez/2026: 0 bugs, 0 vulnerabilidades, 74 code smells, 1,0% de linhas duplicadas.
Detalhes do pipeline e do quality gate em [Deploy e operação](Deploy-e-Operacao#análise-estática-sonarcloud).

## Revisão

Toda implementação guiada por spec termina com uma revisão independente do diff contra os critérios de aceite e as
regras do projeto (contratos só em `packages/schemas`, autorização e isolamento no servidor, sem segredos ou dados
reais). A tarefa só é concluída sem itens bloqueantes e com as verificações verdes; sugestões não bloqueantes viram
itens de acompanhamento.
