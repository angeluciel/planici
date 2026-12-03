# Requisitos

Esta página resume os requisitos do Planici e liga cada um à sua origem. As fontes canônicas são:

- [RFC §2 — Engenharia de Requisitos](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md)
  (personas, casos de uso, RF, RNF, regras de negócio, tabela MVP × Pós-MVP, matriz de rastreabilidade);
- [RFC §3 — Fluxos e Comportamento](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/03-fluxos-e-comportamento.md)
  (fluxos principal e alternativos, critérios de aceite em Gherkin);
- as specs em [`docs/specs/`](https://github.com/angeluciel/planici/tree/main/docs/specs), que detalham cada
  capacidade com critérios de aceite numerados (`AC-XXXX-NN`) cobertos por testes.

Quando esta página e o RFC divergirem, vale o RFC; quando o RFC e uma spec aprovada divergirem, a divergência é
registrada na própria spec. A fase de cada área (MVP ou Pós-MVP) segue a
[Tabela MVP × Pós-MVP (RFC §2.7)](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#27-tabela-mvp--pós-mvp).

**Legenda de situação:** ✅ implementado · 🟡 parcial · 📝 em especificação (spec em rascunho) · ⏳ pendente (sem
spec) · 🔜 Pós-MVP.

## Atores

| Ator | Descrição | Fonte |
| --- | --- | --- |
| Profissional (Owner) | Autônomo que usa o sistema para gerir seu negócio. No MVP, cada organização (tenant) tem um único usuário, com papel Owner. | RFC §2.1, §6.1 |
| Cliente final | Pessoa atendida pelo profissional. No MVP, só interage pelo link público de agendamento, sem conta. | RFC §2.2.5 (UC-28) |
| Sistema | Envio de e-mails transacionais (verificação de conta, recuperação de senha). | RFC §2.2, §5.3.2 |
| Administrador do tenant / colaborador | Pós-MVP (multiusuário e RBAC). | RFC §2.2.1 (UC-05, UC-06) |

Persona primária: **Mariana**, terapeuta autônoma (RFC §2.1). Persona secundária: **Carlos**
([PDF](https://github.com/angeluciel/planici/blob/main/docs/img/persona-carlos.pdf)).

## Fluxos de negócio completos

Os quatro fluxos abaixo estão implementados de ponta a ponta (tela → BFF → API → banco) e cobertos por testes de
unidade, de componentes e end-to-end da API.

```mermaid
flowchart LR
    subgraph F1["F1 · Onboarding"]
        A1[Informar e-mail] --> A2[Confirmar código<br/>enviado por e-mail] --> A3[Definir senha] --> A4[Aceitar Termos<br/>e Privacidade] --> A5[Nome, sobrenome<br/>e apelido] --> A6[Criar organização]
    end
    subgraph F2["F2 · Modelos de formulário"]
        B1[Criar modelo<br/>cliente ou serviço] --> B2[Adicionar, ordenar<br/>e proteger campos] --> B3[Salvar: nova versão] --> B4[Arquivar ou excluir]
    end
    subgraph F3["F3 · Clientes"]
        C1[Escolher modelo<br/>de cliente] --> C2[Preencher e atestar<br/>consentimento] --> C3[Listar, buscar<br/>e filtrar] --> C4[Editar, inativar,<br/>reativar ou excluir]
    end
    subgraph F4["F4 · Serviços"]
        D1[Escolher modelo<br/>de serviço] --> D2[Nome, duração<br/>e preço] --> D3[Listar e buscar] --> D4[Editar, inativar,<br/>reativar ou excluir]
    end
    F1 --> F2 --> F3
    F2 --> F4
```

| Fluxo | Casos de uso | Requisitos | Specs | Testes de referência |
| --- | --- | --- | --- | --- |
| **F1 — Onboarding:** criar conta com e-mail e senha (ou Google), verificar o e-mail, aceitar os documentos legais, criar a primeira organização e trocar entre organizações | UC-01, UC-02, UC-04a | RF-01, RF-02, RF-04a, RN-01, RN-02, RN-26, RNF-08, RNF-12 | SPEC-0008, SPEC-0013 | `apps/api/test/e2e/auth.e2e-spec.ts`, `tenants.e2e-spec.ts`, `legal.e2e-spec.ts` |
| **F2 — Modelos de formulário:** criar um modelo de cliente ou de serviço, adicionar e ordenar campos, marcar obrigatórios e protegidos, publicar novas versões, arquivar e excluir | UC-42 a UC-45 | RF-37, RF-38, RF-39, RN-20, RN-21 | SPEC-0001, SPEC-0002 | `forms*.e2e-spec.ts`, `form-fields.e2e-spec.ts` |
| **F3 — Gestão de clientes:** cadastrar um cliente a partir de um modelo, buscar, filtrar por modelo e status, ordenar, editar, inativar, reativar e excluir quando não há histórico | UC-07 a UC-10, UC-46 a UC-48 | RF-07, RF-08, RF-09, RF-40 a RF-42, RN-04, RN-05, RN-24, RN-25 | SPEC-0003, SPEC-0004, SPEC-0006, SPEC-0007 | `clients*.e2e-spec.ts`, `form-records*.e2e-spec.ts` |
| **F4 — Catálogo de serviços:** cadastrar um serviço a partir de um modelo, com duração e preço, listar, editar, inativar, reativar e excluir | UC-12 a UC-15, UC-46 a UC-48 | RF-11, RF-12, RF-13, RF-40 a RF-42, RN-06, RN-24, RN-25 | SPEC-0003, SPEC-0005 | `services*.e2e-spec.ts` |

Todos os fluxos aplicam o isolamento por organização: `apps/api/test/e2e/tenant-isolation.e2e-spec.ts` verifica que
uma organização não lê nem altera dados de outra.

> **TODO (dono):** o fluxo central do MVP descrito no RFC §1.6 e §3.1 (conta → tenant → serviço → cliente →
> **agenda → agendamento → link público → pagamento → visão financeira**) ainda não está completo. A agenda está em
> especificação (SPEC-0014, rascunho); link público, pagamentos e visão financeira não têm spec. Atualizar esta
> seção quando cada um for entregue.

## Histórias de usuário

Histórias escritas a partir dos casos de uso (RFC §2.2) e das necessidades da matriz de rastreabilidade (RFC §2.8).
Os critérios de aceite completos estão nas specs indicadas.

| # | História | Casos de uso | Spec | Situação |
| --- | --- | --- | --- | --- |
| US-01 | Como profissional, quero criar minha conta com e-mail e senha ou com minha conta Google, para ter um espaço próprio e seguro. | UC-01, UC-02 | SPEC-0013 (etapa de aceite) | ✅ |
| US-02 | Como profissional, quero criar uma organização para o meu negócio e trocar entre organizações, para separar os dados de cada negócio. | UC-04a | SPEC-0008 | ✅ |
| US-03 | Como profissional, quero definir quais informações registro sobre clientes e serviços, para que o cadastro reflita o meu atendimento. | UC-42 a UC-45 | SPEC-0001, SPEC-0002 | ✅ |
| US-04 | Como profissional, quero cadastrar um cliente em menos de 2 minutos, para parar de usar planilhas. | UC-07, UC-46 | SPEC-0003, SPEC-0004 | ✅ |
| US-05 | Como profissional, quero buscar e filtrar meus clientes por nome, contato, modelo e status, para encontrá-los rapidamente. | UC-10 | SPEC-0004, SPEC-0006 | ✅ |
| US-06 | Como profissional, quero inativar um cliente ou serviço com histórico em vez de apagá-lo, para não perder o histórico. | UC-09, UC-14 | SPEC-0004, SPEC-0005 | ✅ |
| US-07 | Como profissional, quero manter um catálogo de serviços com duração e preço, para usá-los nos agendamentos. | UC-12 a UC-15 | SPEC-0005 | ✅ |
| US-08 | Como profissional, quero ler os Termos e a Política de Privacidade antes de aceitar, e ter meu aceite registrado com a versão aceita. | UC-01 | SPEC-0013 | ✅ (textos pendentes) |
| US-09 | Como profissional, quero redefinir minha senha por um link enviado por e-mail, para recuperar o acesso. | UC-03 | SPEC-0012 | 🟡 API pronta, telas em especificação |
| US-10 | Como profissional, quero editar meu nome, foto e contato, independentemente da organização. | UC-04 | SPEC-0011 | 📝 |
| US-11 | Como profissional, quero ver minha agenda do dia e da semana e criar um agendamento escolhendo cliente, serviço, data e horário, sem conflito de horário. | UC-23, UC-26 | SPEC-0014 | 📝 |
| US-12 | Como cliente final, quero solicitar um horário pelo link público sem criar conta. | UC-27 a UC-29 | — | ⏳ |
| US-13 | Como profissional, quero registrar o pagamento de um atendimento e ver o total recebido no período. | UC-31 a UC-34 | — | ⏳ |

## Requisitos funcionais

### MVP

| ID | Requisito | Situação | Specs |
| --- | --- | --- | --- |
| RF-01 | Cadastro por e-mail e senha | ✅ | SPEC-0013 (aceite) |
| RF-02 | Login via Google OAuth | ✅ | — |
| RF-03 | Recuperação de senha | 🟡 API e e-mail prontos; telas em especificação | SPEC-0012 |
| RF-04 | Gerenciamento de perfil | 📝 | SPEC-0011 |
| RF-04a | Criar e selecionar tenant (espaço de trabalho) | ✅ | SPEC-0008 |
| RF-07 | Criar cliente | ✅ | SPEC-0003, SPEC-0004 |
| RF-08 | Editar, inativar e excluir cliente | ✅ | SPEC-0004 |
| RF-09 | Busca e filtro de clientes | ✅ | SPEC-0004, SPEC-0006 |
| RF-10 | Histórico de atendimentos do cliente | ⏳ depende da agenda e dos pagamentos | — |
| RF-11 | Criar procedimento (serviço) | ✅ | SPEC-0005 |
| RF-12 | Editar, inativar e excluir procedimento | ✅ | SPEC-0005 |
| RF-13 | Listagem de procedimentos | ✅ | SPEC-0005 |
| RF-18 | Definir disponibilidade fixa | ⏳ | — |
| RF-19 | Definir disponibilidade livre | ⏳ | — |
| RF-20 | Criar agendamento pelo profissional | 📝 | SPEC-0014 |
| RF-21 | Editar e cancelar agendamento | ⏳ | — |
| RF-22 | Visualização de agenda (dia/semana) | 📝 | SPEC-0014 |
| RF-23 | Link público de agendamento | ⏳ | — |
| RF-24 | Confirmação de agendamento pelo profissional | ⏳ | — |
| RF-25 | Bloqueio de horário | ⏳ | — |
| RF-26 | Registrar pagamento no agendamento | ⏳ | — |
| RF-27 | Editar registro de pagamento | ⏳ | — |
| RF-28 | Status de pagamento por atendimento | ⏳ | — |
| RF-29 | Resumo de receitas por período | ⏳ | — |
| RF-37 | Criar modelo de formulário | ✅ | SPEC-0001 |
| RF-38 | Adicionar e ordenar campos | ✅ | SPEC-0002 |
| RF-39 | Editar e excluir modelo de formulário | ✅ | SPEC-0001, SPEC-0002 |
| RF-40 | Cadastrar a partir de um modelo | ✅ | SPEC-0001, SPEC-0003, SPEC-0007 |
| RF-41 | Editar cadastro feito a partir de modelo | ✅ | SPEC-0003, SPEC-0007 |
| RF-42 | Visualizar cadastro e versão do modelo | ✅ | SPEC-0003 |

### Pós-MVP

RF-05 (multiusuário por tenant), RF-06 (controle de permissões), RF-14 a RF-17 (planos e pacotes), RF-30 a RF-32
(comparativo, ranking e exportação de relatórios), RF-33 a RF-36 (notificações por e-mail e WhatsApp) e RF-43
(ocupação profissional e labels). Descrições completas no
[RFC §2.3](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#23-requisitos-funcionais-rf).

## Requisitos não funcionais

Metas do [RFC §2.4](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#24-requisitos-não-funcionais-rnf).
A coluna "Situação" diz o que o código e a infraestrutura fazem hoje.

| ID | Atributo | Meta (RFC) | Situação |
| --- | --- | --- | --- |
| RNF-01 | Carregamento de página | P95 < 2s em 4G | Não medido |
| RNF-02 | Tempo de resposta da API | Leitura < 500ms, escrita < 1s | Não medido |
| RNF-03 | Desempenho do link público | < 3s no primeiro acesso | Link público não implementado |
| RNF-04 | Disponibilidade | SLA ≥ 98,9% | Não medido |
| RNF-05 | Recuperação (RTO) | ≤ 2h, reinício automatizado | O ECS substitui tarefas que param; ver [Deploy e operação](Deploy-e-Operacao) |
| RNF-06 | Recuperação (RPO) | Backup diário | Política de backup não documentada no repositório |
| RNF-07 | Isolamento multi-tenant | RLS em todas as tabelas com `tenant_id` | 🟡 Isolamento garantido pela API e testado; RLS em especificação (SPEC-0010) |
| RNF-08 | Segurança de autenticação | bcrypt ≥ 12, JWT ≤ 24h, refresh rotativo | ✅ bcrypt custo 12, access token de 15 min, refresh tokens rotativos com detecção de reuso |
| RNF-09 | Segurança de transporte | TLS ≥ 1.2 | TLS na borda (Cloudflare) |
| RNF-10 | Proteção da API | Rate limit por IP, ORM parametrizado, CORS, CSP | ✅ Rate limit por IP (60/min global, limites menores em rotas de autenticação), Drizzle parametrizado, Helmet, CORS restrito, validação Zod |
| RNF-11 | Auditoria | Login, alterações e exclusões com timestamp, usuário e IP | 🟡 Tentativas de login, sessões e aceites guardam IP e horário; não há trilha de auditoria geral |
| RNF-12 | Consentimento e base legal | Aceite com timestamp e versão | ✅ SPEC-0013; textos dos documentos pendentes |
| RNF-13 | Acesso e portabilidade | Pós-MVP (manual via DPO no MVP) | 🔜 |
| RNF-14 | Direito à exclusão | Pós-MVP (manual via DPO no MVP) | 🔜 |
| RNF-15 | Minimização de dados | Só o mínimo obrigatório | ✅ Campos fixos mínimos; o resto vem de modelos definidos pelo profissional |
| RNF-16 | Design responsivo | Breakpoints sm/md/lg | ✅ Mobile-first, menu em folha no celular (SPEC-0008) |
| RNF-17 | Compatibilidade de navegadores | 2 últimas versões de Chrome, Firefox, Safari e Edge | Não verificado |
| RNF-18 | Acessibilidade | WCAG 2.1 AA nos fluxos principais | 🟡 ver [Conformidade](Conformidade#acessibilidade-wcag-21-aa) |
| RNF-19 | Cobertura e TDD | Backend ≥ 75%, frontend ≥ 25%, ≥ 1 E2E do fluxo principal | 🟡 ver [Qualidade e testes](Qualidade-e-Testes) |
| RNF-20 | CI/CD e análise estática | Gate de testes e quality gate SonarCloud bloqueante | 🟡 ver [Deploy e operação](Deploy-e-Operacao) |
| RNF-21 | Observabilidade e alertas | Alerta em ≤ 5 min | 🟡 API instrumentada com NestJS Observe; sem monitor de uptime |
| RNF-22 | Escalabilidade horizontal | API stateless | ✅ Sessão por JWT, sem estado em memória |
| RNF-23 | Paginação | Máximo 50 registros por página | 🟡 Paginação por cursor com padrão de 50 e máximo de 100 por página (`docs/architecture/api-convention.md`) |

> **TODO (dono):** resolver as divergências entre RFC e implementação apontadas acima: RNF-06 (o critério diz
> "RPO = 7 dias", a descrição e o §1.6 dizem backup diário / RPO ≤ 24h), RNF-10 (100 req/min no RFC, 60 req/min no
> código), RNF-23 (máximo 50 no RFC, 100 na convenção da API) e medir RNF-01 a RNF-04 e RNF-17.

## Regras de negócio

As regras RN-01 a RN-26 estão no
[RFC §2.5](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#25-regras-de-negócio).
As mais visíveis no que já está implementado:

| Regra | Resumo | Onde é aplicada |
| --- | --- | --- |
| RN-01 | Só usuários autenticados acessam dados operacionais | `JwtAccessGuard` em todas as rotas protegidas |
| RN-02 | Isolamento por tenant | `ActiveTenantGuard` + `tenant_id` em toda consulta; ver [Modelo de dados](Modelo-de-Dados#isolamento-por-tenant) |
| RN-04, RN-05 | Cadastro de clientes; exclusão só sem histórico, senão inativação | SPEC-0004 |
| RN-06 | Cadastro de procedimentos | SPEC-0005 |
| RN-20, RN-21 | Formulários personalizados e versões de modelo | SPEC-0001 a SPEC-0003 |
| RN-24 | Integridade do histórico | Inativação em vez de exclusão quando há vínculo |
| RN-25 | Validação de operações críticas | Exclusão confirmada digitando o nome (`POST /<recurso>/:id/delete`) |
| RN-26 | Política de senha | Mínimo de 8 caracteres, ao menos 1 número e 1 símbolo |

## Fora de escopo

Interação entre tenants, aplicativo mobile nativo, pagamento online, emissão de notas fiscais, estoque e venda de
produtos, múltiplas filiais, integração com prontuários eletrônicos e marketing
([RFC §2.6](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#26-fora-de-escopo)).

## Rastreabilidade

A [matriz de rastreabilidade do RFC (§2.8)](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/02-engenharia-de-requisitos.md#28-matriz-de-rastreabilidade)
liga problema → requisito → fluxo → tela → regra → KPI → teste. Cada spec declara no campo `satisfies` os requisitos
que atende, e cada critério de aceite (`AC-XXXX-NN`) aparece no nome do teste que o cobre, por exemplo:

```ts
it('AC-0001-27 migrates after the typed name, trimmed (R9), and raises the revision by 1', ...)
```

| Spec | Título | Status | Requisitos (`satisfies`) |
| --- | --- | --- | --- |
| SPEC-0001 | Modelos de formulário | Implemented | RF-37, RF-39, RF-40, RN-01, RN-02, RN-20, RN-21, RN-24, RN-25 |
| SPEC-0002 | Campos do modelo de formulário | Implemented | RF-38, RF-39, RN-20, RN-21 |
| SPEC-0003 | Preenchimento de cadastro a partir de modelo | Implemented | RF-40, RF-41, RF-42, RN-01, RN-02, RN-20, RN-21, RNF-07 |
| SPEC-0004 | Cadastro de clientes | Implemented | RF-07, RF-08, RF-09, RN-02, RN-04, RN-05, RN-24, RN-25 |
| SPEC-0005 | Cadastro de serviços | Implemented | RF-11, RF-12, RF-13, RN-02, RN-06, RN-24, RN-25 |
| SPEC-0006 | Lista de clientes: filtro por modelo, total e ordenação | Implemented | RF-09, RN-02 |
| SPEC-0007 | Nome do cadastro como título da página | Implemented | RF-40, RF-41, RN-04, RN-06, RNF-18 |
| SPEC-0008 | Cabeçalho, troca de organização e menu móvel | Implemented | RF-04a, RN-01, RN-02, RNF-08, RNF-16, RNF-18 |
| SPEC-0009 | Endereço IP do cliente nas requisições à API | Approved (implementada) | RNF-10, RNF-11, RNF-12 |
| SPEC-0010 | Isolamento de tenants garantido pelo banco | Draft | RNF-07, RN-02 |
| SPEC-0011 | Perfil do profissional | Draft | RF-04, RN-01, RNF-15, RNF-16 |
| SPEC-0012 | Recuperação de senha | Draft | RF-03, RN-26, RNF-08, RNF-10 |
| SPEC-0013 | Termos de Serviço e Política de Privacidade | Approved (implementada) | RNF-12 |
| SPEC-0014 | Agenda e novo agendamento | Draft | RF-20, RF-22, RN-02, RN-10 |
| SPEC-0015 | Página não encontrada | Approved (implementada) | — (decisão do dono) |

> **TODO (dono):** marcar SPEC-0009, SPEC-0013 e SPEC-0015 como `Implemented` ao fechar cada tarefa, e atualizar
> esta tabela.

## Validação com usuários

O plano do RFC §2.9 prevê testes com 3 a 5 profissionais autônomos executando o fluxo central, medindo taxa de
sucesso (meta ≥ 80% por tarefa) e tempo por tarefa.

> **TODO (dono):** a tabela de resultados do RFC §2.9 ainda está "A preencher". Registrar aqui os participantes,
> as taxas de sucesso e os ajustes gerados.
