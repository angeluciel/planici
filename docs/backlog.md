# Backlog de ideias

> **O acompanhamento é feito no Jira:** [space planici (TCC)](https://jpmizidoro.atlassian.net/browse/TCC) (precisa de
> login). As ideias B-01 a B-16 viraram cards em 2026-12-17, e o status e as decisões ficam lá. Este arquivo guarda o
> registro original. Das sugestões da Parte 2, só S-01 (TCC-81) e S-03 (TCC-153) estão no Jira.

Lista de ideias para o Planici, anotadas para não se perderem. Criada em 2026-12-17.

**Isto não é requisito nem compromisso.** Nada aqui está aprovado. Quando uma ideia for escolhida, ela vira spec
(`/spec-new`) e segue o fluxo normal. O escopo oficial continua no [RFC](./RFC.md) e nas [specs](./specs/).

- **Parte 1:** ideias do dono, com o que já existe hoje e o que falta decidir.
- **Parte 2:** sugestões do Claude, ainda não avaliadas pelo dono.

"Fase" é a fase no RFC. "Sem RF" quer dizer que nenhum requisito do RFC cobre a ideia hoje.

## Resumo

| # | Ideia | Fase no RFC | Situação |
|---|---|---|---|
| [B-01](#b-01-variantes-do-card-da-agenda) | Variantes do card da agenda | MVP (RF-22) | Parcial |
| [B-02](#b-02-dar-baixa-no-atendimento) | Dar baixa no atendimento | Pagamento: MVP (RF-26 a RF-28). Presença: sem RF | Não iniciado |
| [B-03](#b-03-cadastro-sem-modelo-obrigatório) | Cadastro sem modelo obrigatório | Contraria RF-40 e RN-21 | Spec em Draft, só para clientes |
| [B-04](#b-04-autorização) | Autorização | Pós-MVP (RF-05, RF-06), se for papéis | Só existe o papel dono |
| [B-05](#b-05-mensagens-de-confirmação-por-whatsapp) | Confirmação por WhatsApp | Pós-MVP (RF-33 a RF-36) | Não iniciado |
| [B-06](#b-06-filtros-avançados) | Filtros avançados | Pós-MVP ("segmentações") | Não iniciado |
| [B-07](#b-07-novos-tipos-de-campo) | Campos assinatura, imagens, documentos e localização | Imagem e arquivo: Pós-MVP. Outros: sem RF | Não iniciado |
| [B-08](#b-08-exportar-registros-em-pdf) | Exportar registros em PDF | Só o relatório financeiro (RF-32, Pós-MVP) | Não iniciado |
| [B-09](#b-09-cores-personalizadas) | Cores em clientes, serviços e formulários | Sem RF | Não iniciado |
| [B-10](#b-10-tema-customizado) | Tema customizado | Sem RF | Só claro e escuro |
| [B-11](#b-11-tela-de-sugestões) | Tela de sugestões | Sem RF | Não iniciado |
| [B-12](#b-12-tela-de-changelog) | Tela de changelog | Sem RF | Não iniciado |
| [B-13](#b-13-página-de-faq) | Página de FAQ | Sem RF | Não iniciado |
| [B-14](#b-14-chatbot) | Chatbot | Sem RF | Talvez, depois do FAQ |
| [B-15](#b-15-módulo-de-pagamentos) | Módulo de pagamentos | A definir | A detalhar |
| [B-16](#b-16-plano-de-assinatura-do-saas) | Plano de assinatura do SaaS | Sem RF | Depois das features principais |

---

## Parte 1: ideias do dono

### Agenda e atendimento

#### B-01: Variantes do card da agenda

Terminar as variantes que já estão no Figma. Hoje a pequena só mostra o nome do serviço.

- **Hoje:** o [card](../apps/web/src/app/%5Blang%5D/(private)/orgs/%5Btenant%5D/agenda/_components/appointment-block.tsx)
  tem dois formatos. A partir de 60 minutos mostra serviço, cliente e horário; abaixo disso, só o serviço.
- **A decidir:** quais variantes do Figma faltam (por duração, por status ou pelos dois). O card "pendente" depende do
  link público de agendamento (SPEC-0014 §2).

#### B-02: Dar baixa no atendimento

Registrar no agendamento se o cliente foi ou não, quanto pagou e a forma de pagamento.

- **Hoje:** o agendamento só tem os status `scheduled` e `confirmed`. A SPEC-0014 deixou "concluído" e "não compareceu"
  de fora porque nenhum requisito os cobre. A parte do pagamento já é MVP no RFC (RF-26 a RF-28, RN-13).
- **A decidir:**
  - Presença e pagamento são independentes? Um cliente pode faltar e pagar, ou ir e pagar depois.
  - Aceita pagamento parcial ou em duas formas? O [schema](./schema.dbml) planejado prevê um pagamento por agendamento.
  - Dá para desfazer a baixa?

### Cadastros e campos

#### B-03: Cadastro sem modelo obrigatório

Hoje é preciso criar um formulário (modelo) antes de cadastrar um cliente ou serviço. A ideia:

1. Criar o cliente ou serviço direto, adicionando e removendo campos na hora.
2. Ao salvar, o app pergunta se o usuário quer salvar como modelo. O modelo é guardado de qualquer jeito, mas só
   aparece e pode ser reutilizado se ele disser que sim.
3. Em um cadastro que já existe, mesmo com modelo, permitir adicionar e remover campos. O app cria um modelo novo só
   para ele e pergunta de novo se quer salvar esse padrão.

- **Hoje:** a [SPEC-0019](./specs/SPEC-0019-cliente-sem-modelo.md) (Draft) cobre os passos 1 e 2 para clientes. Ela
  exclui serviços e não cobre o passo 3 para clientes que já têm modelo.
- **A decidir:**
  - Ampliar a SPEC-0019 ou fazer serviços e o passo 3 em specs separadas.
  - Alterar RF-40 e RN-21, que exigem um modelo por cadastro (SPEC-0019 §9 Q1).
  - O que acontece com o valor preenchido quando o campo é removido. A SPEC-0019 propõe pedir confirmação.

#### B-07: Novos tipos de campo

Campos "assinatura", "imagens", "documentos" e "localização".

- **Hoje:** imagem e arquivo são Pós-MVP (RF-38). Já existe um campo de endereço.
- **A decidir:**
  - Assinatura: desenho na tela ou assinatura eletrônica com validade jurídica? São projetos de tamanhos bem diferentes.
  - Localização: o que ela tem além do campo de endereço (mapa, coordenadas, link)?
  - Arquivos: tamanho e tipos aceitos, acesso só por link temporário e exclusão junto com o cadastro (LGPD).

#### B-08: Exportar registros em PDF

- **Hoje:** o RFC prevê PDF ou Excel só para o relatório financeiro (RF-32) e exportação de todos os dados em JSON ou
  CSV (RNF-13). Ambos são Pós-MVP.
- **A decidir:** quais registros (ficha do cliente, serviço, histórico) e se campos protegidos entram no PDF.

#### B-09: Cores personalizadas

Escolher cores para clientes, serviços e formulários e, no futuro, para planos (pacotes de serviços, RF-14 a RF-17).

- **A decidir:**
  - Qual cor vale no card da agenda: a do cliente ou a do serviço?
  - Paleta fechada ou cor livre? A paleta fechada garante contraste nos temas claro e escuro.

### Comunicação e busca

#### B-05: Mensagens de confirmação por WhatsApp

Com a integração ativa, o usuário cadastra modelos de mensagem de confirmação e escolhe quantos dias antes da consulta
a mensagem é enviada.

- **Hoje:** RF-33 a RF-36 e RN-17 a RN-19 já descrevem notificações, e RF-36 cita a Evolution API.
- **Conflito com o RFC:** RN-18 só permite lembrete para agendamento **já confirmado**. Uma mensagem que pede a
  confirmação vai para agendamento ainda não confirmado, então a regra precisa mudar.
- **A decidir:**
  - Evolution API (não oficial, com risco de bloqueio do número) ou API oficial da Meta (paga, com aprovação dos
    modelos de mensagem).
  - A resposta do cliente muda o status do agendamento sozinha?
  - O que fazer com cliente sem telefone (o campo é opcional) e como ele deixa de receber mensagens.

#### B-06: Filtros avançados

Buscar clientes por dia da semana. Exemplo: "quais clientes eu tenho nas terças-feiras?". Pode ser uma tela nova, em vez
de colocar tudo em Clientes.

- **A decidir:**
  - "Cliente de terça" é quem já teve algum atendimento na terça, quem tem um próximo ou quem vem toda terça? O terceiro
    caso depende de agendamento recorrente, que não existe (ver [S-02](#parte-2-sugestões-do-claude)).
  - Quais outros filtros entram: período, serviço, status de pagamento, clientes sem retorno.

### Aparência

#### B-10: Tema customizado

Pelo menos um tema além do claro e do escuro.

- **Hoje:** as cores já são tokens separados por tema (`data-theme`), o que facilita adicionar outro.
- **A decidir:** um tema pronto do Planici ou cores escolhidas pelo usuário. O primeiro é bem menor.

### Suporte e relacionamento

#### B-11: Tela de sugestões

O usuário escreve e envia uma sugestão. Ela vai para o Jira, Trello ou Linear, para classificar a prioridade
internamente. Uma IA pode fazer essa triagem.

- **A decidir:**
  - Qual ferramenta. Salvar a sugestão primeiro no banco do Planici permite trocar de ferramenta depois e não perde
    nada se ela estiver fora do ar.
  - O que é enviado para fora. O texto pode conter dados de clientes do profissional.
  - Se o usuário acompanha o andamento da sugestão.

#### B-12: Tela de changelog

Mostra as adições e correções mais recentes. Atualizar o changelog seria obrigatório antes do deploy.

- **Hoje:** o deploy de produção é disparado por tag `vX.Y.Z`, e as páginas legais já são publicadas em MDX. Dá para
  reaproveitar o formato e fazer o [CD](../.github/workflows/cd.yaml) falhar se a versão da tag não tiver entrada.
- **A decidir:** o que fazer em versões sem mudança visível para o usuário e se o texto sai em português e inglês.

#### B-13: Página de FAQ

- **A decidir:** pública, dentro do app ou nas duas; quem escreve e mantém.

#### B-14: Chatbot

Possível. Responderia com base no FAQ e em alguns dados internos.

- **Depende de:** B-13.
- **A decidir:** quais dados internos. Com dados do negócio do usuário, as respostas precisam respeitar o isolamento
  entre organizações, e o envio a um provedor de IA precisa estar na política de privacidade.

### Plataforma e negócio

#### B-04: Autorização

- **Hoje:** existe um único papel, dono (`owner`). A API já confere esse papel e a organização ativa no servidor.
- **A decidir:** o que "autorização" significa aqui.
  - Convidar colaboradores com papéis e permissões: é RF-05 e RF-06, Pós-MVP.
  - Reforçar o isolamento entre organizações no banco: é a
    [SPEC-0010](./specs/SPEC-0010-isolamento-de-tenants-no-banco.md), em Draft e no MVP.

#### B-15: Módulo de pagamentos

Ainda sem detalhes; o dono vai expandir depois. O registro manual por atendimento está em B-02.

- **Conflito no RFC:** §2.6.3 diz que gateways de pagamento não serão implementados em nenhuma fase, e §2.7 lista
  gateways e cobrança online como Pós-MVP. O RFC diz que §2.7 prevalece; falta corrigir §2.6.3 ou confirmar a decisão.

#### B-16: Plano de assinatura do SaaS

Cobrar pelo uso do Planici, quando boa parte das features principais estiver pronta.

- **Hoje:** a organização já guarda um plano (`free`, `pro`, `enterprise`) e a data de início do teste.
- **A decidir:** preços, limites de cada plano, período de teste e o que acontece com os dados de quem deixa de pagar.

> **Nomes parecidos:** "assinatura" aparece como campo de formulário (B-07) e como cobrança do SaaS (B-16). "Plano"
> também pode ser pacote de serviços do profissional (RF-14 a RF-17). Vale fixar nomes diferentes antes das specs.

---

## Parte 2: sugestões do Claude

Ainda não avaliadas pelo dono.

| # | Sugestão | Por quê |
|---|---|---|
| S-01 | **Editar e cancelar agendamento** (RF-21, MVP) | Hoje um agendamento errado não pode ser corrigido nem removido pela tela. Vem antes de B-02. |
| S-02 | **Agendamento recorrente** ("toda terça às 14h") | Comum para terapeuta e personal trainer. Dá sentido ao filtro por dia da semana (B-06). |
| S-03 | **Histórico do cliente** na ficha (RF-10, MVP) | Atendimentos, faltas e valores em um lugar só. Usa os dados de B-02. |
| S-04 | **Tela "Hoje"** | Atendimentos do dia, quem falta confirmar e quem falta pagar, com a baixa em um toque. |
| S-05 | **Indicador de faltas e política de falta** | Com B-02 pronto, mostra quem falta muito e permite marcar falta cobrada. |
| S-06 | **Lista de espera** | Quando alguém cancela, sugere quem queria aquele horário. |
| S-07 | **Importar clientes por CSV** | Parte do público hoje usa planilha; digitar tudo de novo atrapalha a adoção. |
| S-08 | **Lembrete por e-mail antes do WhatsApp** | O envio por AWS SES já existe. Valida modelos e antecedência sem custo nem risco de bloqueio de número. |
| S-09 | **Sincronizar com o Google Calendar** | Evita agenda dupla. O RFC já cita integrações de calendário como Pós-MVP. |

### Ordem sugerida

1. **Fechar o ciclo do atendimento:** S-01, B-01, B-02 e S-03. É a maior parte do que falta do MVP nesta lista.
2. **Segurança:** SPEC-0010 (ver B-04), antes de ter mais usuários e mais tabelas.
3. **Facilitar o cadastro:** B-03, com a SPEC-0019 como ponto de partida.
4. **Baratos e úteis para o lançamento:** B-12, B-13 e B-11.
5. **Reduzir faltas:** S-08 e depois B-05; S-02 e depois B-06.
6. **Expansão:** B-07, B-08, B-09 e B-10.
7. **Negócio:** B-15, B-16 e, se ainda fizer sentido, B-14.
