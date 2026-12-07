# Planici

**Gestão de agenda e negócios para profissionais independentes.**

O Planici ajuda profissionais autônomos e microempreendedores de serviços personalizados (terapeutas, nutricionistas,
personal trainers, esteticistas, consultores) a organizar clientes, serviços, agenda e finanças em um só lugar, sem
planilhas e sem ferramentas caras ou complicadas.

Projeto de Portfólio da linha **Aplicação Web** do curso de Engenharia de Software da Católica SC.
Autor: João Pedro Medeiros Izidoro.

| Recurso | Link |
| --- | --- |
| Aplicação em produção | https://joaoizidoro.com |
| Repositório | https://github.com/angeluciel/planici |
| RFC (documento de requisitos e arquitetura) | [`docs/RFC.md`](https://github.com/angeluciel/planici/blob/main/docs/RFC.md) · [versão segmentada](https://github.com/angeluciel/planici/tree/main/docs/RFC-segmented) |
| Especificações (specs) | [`docs/specs/`](https://github.com/angeluciel/planici/tree/main/docs/specs) |
| Protótipo no Figma | [Planici no Figma](https://www.figma.com/design/rWWne0gLS6YsVEuz4c7Amg/Planici?node-id=0-1&t=J5LLtwXO2fQxcF8H-1) |
| Análise estática | [SonarCloud — angeluciel_planici](https://sonarcloud.io/project/overview?id=angeluciel_planici) |
| Licença | [MIT](https://github.com/angeluciel/planici/blob/main/LICENSE) |

> **TODO (dono):** confirmar o endereço público da aplicação. O domínio acima vem da configuração de produção
> (Cloudflare → ALB → ECS); o RFC §5.5 ainda cita `https://planici.co`.

## Motivação

A demanda nasceu do contato direto com uma terapeuta autônoma com CNPJ próprio que controlava agenda e financeiro
em planilhas Excel, sem integração entre as informações (RFC §1.1 e §1.2). Os aplicativos especializados que ela
encontrou eram caros ou não permitiam personalizar o que é registrado sobre cada cliente e cada serviço.

Ao observar o fluxo de trabalho dela, ficou claro um padrão comum a micro-empreendedores de serviços personalizados:
trabalham sozinhos, têm pouco suporte técnico, usam o celular logo após fechar um atendimento e não toleram fluxos
longos. O fluxo esperado é *fechou o acordo → abriu o app → registrou a consulta*, em menos de 5 minutos (RFC §1.4).

Nenhuma solução analisada (Acuity Scheduling, MinhaAgenda, Google Agenda) combina agenda, cadastro de clientes e
serviços, personalização dos dados coletados e preço acessível (RFC §1.3). O Planici busca preencher essa lacuna com:

- **Integração:** clientes, serviços, agenda, pagamentos e visão financeira no mesmo lugar.
- **Personalização:** modelos de formulário versionados definem o que o profissional registra sobre cada cliente e
  cada serviço (ex.: "Anamnese adulto", "Anamnese infantil").
- **Simplicidade:** interface mobile-first, ações essenciais em poucos cliques, sem manual nem configuração complexa.
- **Privacidade:** isolamento de dados por espaço de trabalho (tenant), aceite versionado de Termos e Política de
  Privacidade, dados sensíveis cifrados (LGPD).

Persona primária: **Mariana**, terapeuta autônoma de 35–55 anos que usa smartphone no dia a dia, sem conhecimento
técnico (RFC §2.1).

## Estado atual (3 de dezembro de 2026)

| Área | Situação | Specs |
| --- | --- | --- |
| Cadastro, verificação de e-mail, login (e-mail/senha e Google), sessão | Implementado | — (anterior ao fluxo de specs), [SPEC-0013](https://github.com/angeluciel/planici/blob/main/docs/specs/SPEC-0013-termos-de-servico-e-privacidade.md) |
| Organizações (tenants): criar, listar, trocar, renomear | Implementado | [SPEC-0008](https://github.com/angeluciel/planici/blob/main/docs/specs/SPEC-0008-cabecalho-e-menu-movel.md) |
| Modelos de formulário versionados e seus campos | Implementado | SPEC-0001, SPEC-0002 |
| Clientes (cadastro por modelo, lista, busca, filtro, inativação, exclusão) | Implementado | SPEC-0003, SPEC-0004, SPEC-0006, SPEC-0007 |
| Serviços (cadastro por modelo, lista, inativação, exclusão) | Implementado | SPEC-0003, SPEC-0005 |
| Termos de Serviço e Política de Privacidade (páginas e aceite versionado) | Implementado, aguardando os textos | SPEC-0013 |
| IP do cliente nas requisições (rate limit, auditoria, aceite) | Implementado | SPEC-0009 |
| Página "não encontrada" localizada | Implementado | SPEC-0015 |
| Recuperação de senha (telas) | Em especificação | SPEC-0012 |
| Perfil do profissional | Em especificação | SPEC-0011 |
| Isolamento de tenants no banco (RLS) | Em especificação | SPEC-0010 |
| Agenda e novo agendamento | Em especificação | SPEC-0014 |
| Link público, pagamentos, visão financeira | Planejado (MVP) | — |

Detalhes e rastreabilidade em [Requisitos](Requisitos).

## Guia rápido de uso

1. **Crie sua conta** em `/pt-BR/register`: informe o e-mail, digite o código de 6 dígitos enviado por e-mail, defina
   a senha, aceite os Termos de Serviço e a Política de Privacidade e preencha nome, sobrenome e apelido. Também é
   possível entrar com a conta Google.
2. **Crie sua organização** (o espaço de trabalho do seu negócio). Quem tem mais de uma organização troca entre elas
   pelo cabeçalho.
3. **Monte seus modelos** em *Formulários*: escolha o tipo (cliente ou serviço), adicione campos (texto, data,
   seleção, CPF, endereço…), marque os obrigatórios e os protegidos, e ordene-os. Toda alteração de estrutura publica
   uma nova versão do modelo; os cadastros antigos continuam ligados à versão com que foram feitos.
4. **Cadastre clientes** em *Clientes → Novo*, escolhendo um modelo de cliente. Busque por nome, e-mail ou telefone,
   filtre por modelo e status, e inative um cliente quando ele tiver histórico.
5. **Cadastre serviços** em *Serviços → Novo*, com nome, duração e preço, a partir de um modelo de serviço.

O app está disponível em português (`/pt-BR/…`) e inglês (`/en-US/…`).

## Páginas desta wiki

| Página | Conteúdo |
| --- | --- |
| [Requisitos](Requisitos) | Requisitos funcionais e não funcionais, casos de uso, histórias de usuário, fluxos de negócio, rastreabilidade para RFC e specs |
| [Arquitetura](Arquitetura) | Diagramas C4 (contexto, containers, componentes da API), camadas e fluxo de uma requisição |
| [Modelo de dados](Modelo-de-Dados) | Entidades, relacionamentos, isolamento por `tenant_id`, criptografia de campos |
| [Decisões técnicas](Decisoes-Tecnicas) | Registro de decisões (ADRs) com contexto, decisão e consequências |
| [Deploy e operação](Deploy-e-Operacao) | CI/CD, ambientes, hospedagem, rollback, monitoramento, SonarCloud |
| [Como contribuir](Como-Contribuir) | Ambiente local, comandos, testes, fluxo de specs, branches e commits |
| [Qualidade e testes](Qualidade-e-Testes) | TDD, tipos de teste, metas e valores de cobertura |
| [Roteiro de teste](Roteiro-de-Teste) | Passo a passo para testar o sistema pela interface |
| [Conformidade](Conformidade) | LGPD, Termos e Privacidade, WCAG 2.1, licenças de terceiros |
