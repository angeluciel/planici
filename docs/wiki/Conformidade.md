# Conformidade

Como o Planici trata a LGPD, a acessibilidade (WCAG 2.1) e as licenças de software de terceiros. A base é o
[RFC §6 — Segurança e Privacidade](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/06-seguranca-e-privacidade.md),
os RNF-12 a RNF-18 e as specs citadas abaixo.

## LGPD

### Termos de Serviço e Política de Privacidade

| Documento | Português | Inglês |
| --- | --- | --- |
| Termos de Serviço | https://joaoizidoro.com/pt-BR/terms | https://joaoizidoro.com/en-US/terms |
| Política de Privacidade | https://joaoizidoro.com/pt-BR/privacy | https://joaoizidoro.com/en-US/privacy |

As páginas são públicas (não exigem login), mostram a versão vigente de cada documento e têm um link para cada
seção. Elas são citadas na etapa de aceite do cadastro e no banner de cookies (SPEC-0013).

> **TODO (dono):** os textos dos dois documentos ainda não foram publicados (`apps/web/src/content/legal/published.json`
> está vazio). Por regra da SPEC-0013, o dono escreve os textos; agentes não os redigem. Publicar a versão 1 de cada
> documento nos dois idiomas antes do Demo Day e confirmar os endereços acima.

### Papéis e bases legais

- Sobre os dados dos **clientes finais** cadastrados no sistema, o **profissional é o controlador** e o **Planici é o
  operador**, tratando os dados em nome do profissional (RFC §6.2, "Papéis: Controlador e Operador"; art. 39).
- O aceite dos Termos e da Política no cadastro tem base em **execução de contrato** (art. 7º, V). Consentimento
  (art. 7º, I e art. 8º) só é usado em tratamentos que dependem dele, como comunicações de marketing (RFC §6.2).

### Como o sistema cumpre

| Exigência | Implementação | Referência |
| --- | --- | --- |
| Aceite explícito e rastreável no cadastro (RNF-12) | Etapa obrigatória de aceite no cadastro. Cada aceite gera uma linha em `user_consents` com documento, versão, data e hora, IP e user agent; o registro só recebe inclusões | SPEC-0013, SPEC-0009 |
| Textos versionados | Cada versão publicada fica imutável no repositório; a versão aceita é sempre recuperável | SPEC-0013, [ADR-014](Decisoes-Tecnicas#adr-014-textos-legais-versionados-no-repositório) |
| Atestado de consentimento do cliente final | Ao salvar um cliente pela primeira vez, o profissional atesta que tem o consentimento dele; o sistema guarda quem atestou, quando e a versão do texto | SPEC-0004 (R12) |
| Minimização (RNF-15) | Cliente exige só nome e e-mail (telefone opcional); qualquer outro dado é um campo que o próprio profissional decide criar | SPEC-0001, SPEC-0004 |
| Dados sensíveis (art. 11) | Campos de tipos pessoais (CPF, endereço, nome completo, e-mail, telefone) são sempre "Dado protegido" e aparecem mascarados até o profissional pedir; valores de campos personalizados são cifrados com AES-256-GCM | SPEC-0002, SPEC-0003 |
| Isolamento entre profissionais | `tenant_id` em toda tabela operacional, organização resolvida no servidor, testes de não vazamento | [Modelo de dados](Modelo-de-Dados#isolamento-por-tenant) |
| Segurança de credenciais | Senhas com bcrypt; tokens e códigos guardados só como hash; sessão em cookies httpOnly | [ADR-013](Decisoes-Tecnicas#adr-013-autenticação-própria-com-jwt-e-refresh-rotativo) |
| Logs sem dados pessoais | Erros do banco convertidos antes de registrar; instrumentação não captura parâmetros de consulta | [ADR-006](Decisoes-Tecnicas#adr-006-postgresql-com-drizzle-orm) |
| Cookies | Banner com "aceitar todos", "rejeitar todos" e preferências; cookies de sessão, idioma, escolha de cookies e tema descritos com finalidade e duração | `apps/web/src/components/consent/` |

### Direitos do titular

O RFC §6.2 garante já no MVP os direitos de acesso, correção, eliminação, portabilidade, oposição e revogação do
consentimento (arts. 18, 19 e 8º, §5). Enquanto não há tela de autoatendimento (RNF-13 e RNF-14 são Pós-MVP), as
solicitações são atendidas por um canal do Encarregado (DPO), com resposta em até 15 dias.

> **TODO (dono):** o RFC usa `dpo@planici.com.br` apenas como exemplo. Definir o e-mail real do Encarregado e
> publicá-lo aqui e na Política de Privacidade.

### Retenção

Política do RFC §6.2: dados operacionais enquanto a conta ou organização estiver ativa; eliminação ou anonimização em
até 30 dias após o encerramento, ressalvadas obrigações legais; logs de auditoria por 90 dias; backups por 7 dias.

> **TODO (dono):** não há rotina automatizada de eliminação após encerramento nem tela de encerramento de conta.
> Documentar como a política é cumprida hoje (atendimento manual pelo canal do DPO).

### Operadores e transferência internacional

Serviços de terceiros que tratam dados pessoais pelo Planici, conforme o código e o pipeline atuais:

| Operador | Uso | Dados |
| --- | --- | --- |
| Amazon Web Services (ECS, ECR, SES), região `us-east-2` (EUA) | Hospedagem da aplicação e e-mail transacional | Todos os dados que passam pela aplicação; e-mail do destinatário |
| Provedor do PostgreSQL de produção | Banco de dados | Todos os dados persistidos |
| Cloudflare | DNS, proxy e TLS na borda | Tráfego HTTP, IP do visitante |
| Google | Login com conta Google | E-mail e identificador da conta Google |
| NestJS Observe | Observabilidade da API | Traces, erros e logs da API |

Como parte desses serviços processa dados fora do Brasil, a transferência internacional segue as salvaguardas dos
arts. 33 a 35 (RFC §6.2, "Compartilhamento com Terceiros").

> **TODO (dono):** o RFC §6.2 lista Amplify, Lambda, S3, Neon e Sentry como operadores. Atualizar a lista do RFC e da
> Política de Privacidade para a infraestrutura real e confirmar o provedor do PostgreSQL.

## Acessibilidade (WCAG 2.1 AA)

O RNF-18 exige WCAG 2.1 nível AA nos fluxos principais do MVP: navegação por teclado, foco visível, contraste
adequado, rótulos acessíveis nos campos, erro descrito em texto (não só por cor), estados vazios compreensíveis,
botões com nome acessível e fluxo público utilizável no celular.

O que o projeto já faz:

- **Testes por papel e nome acessível.** Os testes da web encontram elementos com `getByRole` e `getByLabelText`: um
  controle sem nome acessível ou um campo sem rótulo faz o teste falhar.
- **Lint de acessibilidade.** As regras recomendadas do Biome (inclusive as de acessibilidade) rodam no
  `pre-commit` e na CI.
- **Especificação por tela.** Cada spec define os estados de carregamento, vazio, erro e sucesso, e os critérios de
  aceite incluem foco, teclado e nomes acessíveis. Exemplos: o título da página de cadastro como campo editável com
  um `h1` visualmente oculto para leitores de tela (SPEC-0007) e o cabeçalho com menu em folha no celular (SPEC-0008).
- **Erros em texto.** A API devolve chaves de erro que a interface traduz em mensagens ligadas ao campo.
- **Foco visível e temas.** Componentes usam `focus-visible` com tokens de cor do design system; tema claro e escuro.
- **Responsivo e mobile-first** (RNF-16), em pt-BR e en-US.

| Fluxo (RNF-18) | Situação |
| --- | --- |
| Login e cadastro | Implementado; sem auditoria WCAG registrada |
| Criação de organização | Implementado; sem auditoria WCAG registrada |
| Cadastro de cliente | Implementado; sem auditoria WCAG registrada |
| Cadastro de serviço | Implementado; sem auditoria WCAG registrada |
| Agenda e agendamento manual | Não implementado |
| Link público | Não implementado |
| Registro de pagamento e visão financeira | Não implementado |

> **TODO (dono):** não há auditoria WCAG registrada (ferramenta automática como axe ou Lighthouse, mais verificação
> manual com teclado e leitor de tela). O RFC §7 (marco M7) prevê essa verificação. Registrar aqui as ferramentas, a
> data e os resultados por fluxo, inclusive contraste.

## Licenças de software

O Planici é distribuído sob a [licença MIT](https://github.com/angeluciel/planici/blob/main/LICENSE).

Licenças das dependências diretas de produção (`dependencies` de `apps/api`, `apps/web` e `packages/transactional`):

| Licença | Pacotes |
| --- | --- |
| MIT | `next`, `react`, `react-dom`, `next-intl`, `next-themes`, `@next/mdx`, `@mdx-js/loader`, `@mdx-js/react`, `rehype-slug`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `@base-ui/react`, `@dnd-kit/*`, `motion`, `sonner`, `input-otp`, `axios`, `clsx`, `tailwind-merge`, `tailwind-variants`, `es-toolkit`, `negotiator`, `@formatjs/intl-localematcher`, `react-email`, `@nestjs/common`, `@nestjs/core`, `@nestjs/config`, `@nestjs/cqrs`, `@nestjs/jwt`, `@nestjs/platform-express`, `@nestjs/swagger`, `@nestjs/throttler`, `helmet`, `pg`, `nanoid`, `zod`, `zod-openapi` |
| Apache-2.0 | `drizzle-orm`, `@aws-sdk/client-sesv2`, `google-auth-library`, `rxjs`, `reflect-metadata` |
| BSD-3-Clause | `bcryptjs` |
| ISC | `lucide-react` |
| NestJS Observe Agent License (proprietária; versões até 0.3.20 eram MIT) | `@nestjs/observe` |

Ferramentas de desenvolvimento (não vão para produção) incluem, além de pacotes MIT, `typescript` e `@swc/core`
(Apache-2.0), `@biomejs/biome` (MIT ou Apache-2.0), `dotenv` (BSD-2-Clause), `rimraf` (BlueOak-1.0.0) e
`@sonar/scan` (LGPL-3.0-only).

Licenças levantadas dos `package.json` instalados em 3/dez/2026. Dependências transitivas não estão listadas.

> **TODO (dono):** gerar o inventário completo, com dependências transitivas (por exemplo `pnpm licenses list --prod`),
> e publicá-lo no repositório; conferir se os termos da licença do `@nestjs/observe` são compatíveis com o uso no
> projeto.

Recursos visuais: os ícones vêm do `lucide-react` (ISC).

> **TODO (dono):** listar fontes, imagens e ilustrações usadas na interface e nos documentos (por exemplo
> `docs/assets/hero.png` e as imagens de concorrentes no RFC §1.3), com origem e licença.
