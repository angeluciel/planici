# Modelo de dados

O banco é PostgreSQL. O esquema é declarado com Drizzle ORM em
[`apps/api/src/database/schema/`](https://github.com/angeluciel/planici/tree/main/apps/api/src/database/schema) e as
migrações SQL geradas ficam em
[`apps/api/drizzle/`](https://github.com/angeluciel/planici/tree/main/apps/api/drizzle). O modelo de referência do
produto, incluindo tabelas ainda não implementadas, está em
[`docs/schema.dbml`](https://github.com/angeluciel/planici/blob/main/docs/schema.dbml) (abre em
[dbdiagram.io](https://dbdiagram.io)) e no MER do
[RFC §5.2](https://github.com/angeluciel/planici/blob/main/docs/RFC-segmented/05-arquitetura-do-sistema.md).

Esta página mostra primeiro o que **existe no banco hoje** e depois o que está **planejado** no `schema.dbml`.

## Entidades implementadas

```mermaid
erDiagram
    users ||--o{ tenant_memberships : "participa de"
    tenants ||--o{ tenant_memberships : "tem"
    users ||--o{ user_identities : "entra com"
    users ||--o{ refresh_tokens : "tem sessões"
    users ||--o{ password_reset_tokens : "pede"
    users ||--o{ user_consents : "aceita"

    tenants ||--o{ forms : "define"
    forms ||--|{ form_versions : "publica"
    forms ||--o{ form_fields : "contém"
    form_fields ||--o{ form_field_options : "oferece"
    form_versions ||--|{ form_version_fields : "posiciona"
    form_fields ||--o{ form_version_fields : "aparece em"
    form_versions ||--o{ form_version_field_options : "ordena"

    forms ||--o{ form_records : "modelo de"
    form_versions ||--o{ form_records : "versão de"
    form_records ||--o{ form_record_values : "guarda"
    form_fields ||--o{ form_record_values : "valor de"
    form_records ||--o| clients : "é"
    form_records ||--o| services : "é"
    tenants ||--o{ clients : "tem"
    tenants ||--o{ services : "oferece"

    users {
        uuid id PK
        text email UK
        text slug UK
        text name
        text surname
        text password_hash "nulo em contas só Google"
        timestamptz email_verified_at
        record_status status
    }
    tenants {
        text id PK "slug + sufixo aleatório"
        text name
        text slug UK
        record_status status
        tenant_plan plan
        jsonb settings
    }
    tenant_memberships {
        text id PK
        uuid user_id FK
        text tenant_id FK
        text role "owner no MVP"
        record_status status
    }
    user_consents {
        uuid id PK
        uuid user_id FK
        consent_document document
        text version
        boolean granted
        timestamptz accepted_at
        text ip
    }
    forms {
        uuid id PK
        text tenant_id FK
        form_type type "client ou service"
        text name
        form_status status
        int latest_version
    }
    form_versions {
        uuid id PK
        text tenant_id FK
        uuid form_id FK
        int number
    }
    form_fields {
        uuid id PK
        text tenant_id FK
        uuid form_id FK
        field_type type
        text system_key
        text label
        boolean sensitive
    }
    form_field_options {
        uuid id PK
        text tenant_id FK
        uuid field_id FK
        text label
    }
    form_version_fields {
        uuid version_id PK
        uuid field_id PK
        text tenant_id FK
        int position
        boolean required
    }
    form_version_field_options {
        uuid version_id PK
        uuid option_id PK
        text tenant_id FK
        int position
    }
    form_records {
        uuid id PK
        text tenant_id FK
        uuid form_id FK
        uuid form_version_id FK
        int revision
    }
    form_record_values {
        uuid form_record_id PK
        uuid field_id PK
        text tenant_id FK
        smallint key_version
        bytea value_ciphertext "AES-256-GCM"
    }
    clients {
        uuid id PK
        text tenant_id FK
        uuid form_record_id FK
        text name
        text email
        text phone
        record_status status
        uuid consent_attested_by FK
        text consent_text_version
    }
    services {
        uuid id PK
        text tenant_id FK
        uuid form_record_id FK
        text name
        int duration_minutes
        int price_cents
        text currency "BRL"
        record_status status
    }
```

Tabelas de autenticação não mostradas no diagrama: `user_identities` (provedor `email` ou `google`),
`refresh_tokens` (hash, família, revogação), `email_verifications` (hash do código, tentativas, expiração),
`password_reset_tokens` (hash, expiração, uso) e `login_attempts` (falhas e bloqueio por e-mail).

### Conceitos principais

| Conceito | Tabelas | Regra |
| --- | --- | --- |
| **Organização (tenant)** | `tenants`, `tenant_memberships` | O espaço de trabalho de um negócio. Um usuário pode ter várias; no MVP cada uma tem um único usuário, com papel `owner` (RF-04a, RN-02). O `id` é texto legível, como `studio-ana-4f9k2m7x1q`. |
| **Modelo de formulário** | `forms`, `form_fields`, `form_field_options` | Define o que se registra sobre um cliente ou um serviço (SPEC-0001, SPEC-0002). |
| **Versão do modelo** | `form_versions`, `form_version_fields`, `form_version_field_options` | Alterar a estrutura de um modelo publica uma nova versão: quais campos, em que ordem, quais obrigatórios (RN-21). |
| **Cadastro (record)** | `form_records`, `form_record_values` | Um cliente ou serviço preenchido a partir de uma versão do modelo. Os valores dos campos personalizados são cifrados (SPEC-0003). |
| **Cliente / Serviço** | `clients`, `services` | Cada um aponta para exatamente um `form_records`. Os campos fixos (nome, e-mail, telefone; duração, preço) ficam na própria tabela para busca, ordenação e unicidade (SPEC-0004, SPEC-0005). |
| **Aceite** | `user_consents` | Registro só de inclusão do aceite dos Termos e da Política: documento, versão, data/hora, IP e user agent (RNF-12, SPEC-0013). |

### Status e exclusão

- `record_status` (`active`, `suspended`, `deleted`): em clientes e serviços, `suspended` é o "inativo" do contrato da
  API; uma exclusão é física e só é permitida sem histórico vinculado (RN-05, RN-24).
- `form_records.form_id` e `form_version_id` usam `ON DELETE RESTRICT`: um modelo com cadastros não pode ser apagado
  por engano. As demais tabelas de formulário caem em cascata com o modelo.
- Dinheiro é inteiro em centavos com o código da moeda ao lado (`price_cents`, `currency = 'BRL'`), conforme a seção
  *Money* da [convenção da API](https://github.com/angeluciel/planici/blob/main/docs/architecture/api-convention.md).

## Isolamento por tenant

Todo dado operacional pertence a uma organização. A regra (RN-02, RNF-07) é aplicada em camadas:

1. **Coluna `tenant_id` em toda tabela operacional.** `forms`, `form_versions`, `form_fields`,
   `form_field_options`, `form_version_fields`, `form_version_field_options`, `form_records`, `form_record_values`,
   `clients` e `services` têm `tenant_id NOT NULL` com chave estrangeira para `tenants` e `ON DELETE CASCADE`. Até as
   tabelas de junção repetem o `tenant_id`, para que nenhuma consulta precise "atravessar" outra tabela para saber a
   que organização uma linha pertence.
2. **Índices começando por `tenant_id`.** Unicidade e buscas são por organização: o mesmo e-mail de cliente pode
   existir em organizações diferentes (`idx_clients_tenant_email`), assim como o mesmo nome de serviço
   (`idx_services_tenant_name_key`) ou de modelo (`idx_forms_tenant_name_key`).
3. **A organização vem do servidor, nunca do cliente.** O `ActiveTenantGuard` resolve a organização a partir do
   vínculo ativo do usuário autenticado (`tenant_memberships`). Um `X-Tenant-Id` ou `:tenantId` de uma organização à
   qual o usuário não pertence responde `404 tenant.not-found`, sem revelar se ela existe.
4. **Repositórios sempre filtram por `tenant_id`.** Os handlers recebem o vínculo resolvido pelo guard e os
   repositórios Drizzle incluem o `tenant_id` dele em toda leitura e escrita.
5. **Testes de não vazamento.** [`apps/api/test/e2e/tenant-isolation.e2e-spec.ts`](https://github.com/angeluciel/planici/blob/main/apps/api/test/e2e/tenant-isolation.e2e-spec.ts)
   e os testes de cada spec (seção 5, "Permissions and tenant isolation") verificam, contra um PostgreSQL real, que
   uma organização não lê nem altera dados de outra.

> **TODO (dono):** o RNF-07 pede Row-Level Security no PostgreSQL ("mesmo em caso de erro de aplicação"). Hoje o
> isolamento é garantido pela API (itens 1 a 5); o RLS está especificado em
> [SPEC-0010](https://github.com/angeluciel/planici/blob/main/docs/specs/SPEC-0010-isolamento-de-tenants-no-banco.md)
> (rascunho). Atualizar esta seção quando a SPEC-0010 for implementada.

## Proteção de dados sensíveis

| Dado | Proteção |
| --- | --- |
| Valores de campos personalizados (`form_record_values`) | Cifrados com AES-256-GCM na API antes de gravar; `key_version` permite rotação de chave (SPEC-0003). |
| Campos protegidos (`form_fields.sensitive`) | Campos como CPF, endereço e nome completo são sempre protegidos e ficam ocultos até o profissional pedir para vê-los (SPEC-0002, RFC §6 "Dados Sensíveis"). |
| Senhas | Hash bcrypt (custo 12). |
| Códigos de verificação, tokens de redefinição e refresh tokens | Apenas o hash é guardado. |
| Erros de banco | Mensagens do Drizzle carregam parâmetros da consulta (dados pessoais); os repositórios as convertem em erros próprios antes de registrar ou responder. |

## Entidades planejadas (`schema.dbml`)

Ainda não existem no banco; aparecem no `docs/schema.dbml` e serão detalhadas pelas specs de cada área.

| Área | Tabelas | Fase | Spec |
| --- | --- | --- | --- |
| Agenda | `availability_rules`, `availability_overrides`, `time_blocks`, `appointments` | MVP | SPEC-0014 (rascunho) para agendamentos |
| Pagamentos | `payments` | MVP | — |
| Planos e pacotes | `plans`, `plan_services` | Pós-MVP | — |
| Permissões | `roles`, `permissions`, `role_permissions`, `user_roles` | Pós-MVP | — |
| Ocupação e labels | `occupation_config` | Pós-MVP | — |

A proteção contra dois agendamentos no mesmo horário será garantida pelo banco (constraint `EXCLUDE USING gist`
sobre o intervalo de tempo, RFC §5.3.2), não só pela aplicação.

> **TODO (dono):** o `docs/schema.dbml` diverge do esquema implementado: `tenants.id` aparece como `uuid` (é `text`),
> `users.id` como `text` (é `uuid`), `tenant_memberships` usa `role_id` (é a coluna `role`, texto) e as tabelas de
> autenticação e de aceite (`user_identities`, `refresh_tokens`, `email_verifications`, `password_reset_tokens`,
> `login_attempts`, `user_consents`) não estão no arquivo. Atualizar o `.dbml` e regenerar o MER do RFC §5.2.
