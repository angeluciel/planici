---
id: SPEC-0017
title: Página do cadastro
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.6
owner: Joao Izidoro
satisfies: [RF-40, RF-41, RF-42, RN-02, RN-20, RNF-16, RNF-18]
depends_on: [SPEC-0003, SPEC-0004, SPEC-0005, SPEC-0006, SPEC-0007]
phase: MVP
ticket: -
---

# SPEC-0017 — Página do cadastro

## 1. Purpose

A record's pages (new, details and edit) are the same for clients and services (SPEC-0003). Today the new and edit
pages end with the [Salvar] button, so in a long template the professional scrolls to save, and the details page has
no visible title. The owner's redesign (Figma, "services" and "clients" screens v2, December 2026) gives the three
pages one header, always in reach, and shows the fields as compact rows. It addresses RF-40, RF-41 and RF-42, which
asks for the filled data "com o nome e a versão do modelo" (RFC §2, requirement tables).

Nothing changes in what can be filled in, how it is validated or what is stored.

## 2. Scope

**In scope**
- The new, details and edit pages of a client and of a service, on wide and narrow screens (§9 Q1).
- The shared header: way back, name, tags, unsaved-changes status and actions.
- Fields as rows, with long text as blocks.
- The note "Campos com * são obrigatórios".

**Out of scope**
- Value rules, errors, protected values, template changes while filling, revision conflicts: SPEC-0003, unchanged.
- The lists: SPEC-0016 for services; the clients list is a separate spec.
- The template editor, and choosing an icon per field: the forms redesign spec.
- Look only: colors, spacing, the delete dialog's layout.

**Dependencies and amendments**
- SPEC-0003, SPEC-0004, SPEC-0005 and SPEC-0007 are implemented. On approval, this spec amends:
  - SPEC-0003 §4.1 step 2 and SPEC-0007 §4.1 step 2: the subtitle "Modelo: <name>" becomes a tag (R2 here).
    In AC-0007-01, "above the subtitle" becomes "in the header". In AC-0007-02, "below the subtitle "Modelo: Ficha""
    becomes "below the header", as "below the subtitle" does in AC-0007-04 and -11.
  - SPEC-0003 §4.1 step 6: the way back asks too, narrow screens have no [Cancelar] (R4 here), and leaving an edit
    page leads to the details page instead of the list (R5 here).
  - SPEC-0003 §4.2 step 3: "Modelo: <name> · Versão N" becomes two tags (R2 here). AC-0003-46 is superseded by
    AC-0017-01.
  - SPEC-0003 §4.2 step 1: the field list of the details page leaves the name out (R6 here).
  - SPEC-0003 §4.2 step 5: the breadcrumb and the "Voltar" link are replaced by the header's way back on every width
    (R1 here). AC-0003-97 and -98 are superseded by AC-0017-03.
  - SPEC-0003 §8, rows "version badge", "loaded, 768 px or wider" and "loaded, narrower than 768 px", and SPEC-0007
    §8, row "subtitle": replaced by the tags and the way back (R1, R2 and §8 here).
  - SPEC-0004 §4.3 and SPEC-0007 §4.1 step 2: the consent checkbox comes after the last field, no longer "above
    [Salvar]" (R8 here). AC-0004-29 is superseded by AC-0017-30.
  - SPEC-0004 R7, §4.5 steps 1 and 4 and §8, and SPEC-0005 R7, §4.4 and §8: what the details page shows for a record
    with history, also after a delete refused with 409 (R4 here). Where they offer no "Excluir", or only "Inativar" or
    "Arquivar" with the hint, the page offers "Inativar" or "Arquivar", and "Excluir" disabled and described by the
    hint. AC-0004-33, AC-0004-71, AC-0005-55 and AC-0005-84 change in that point only. So do AC-0014-123, -124, -125
    and -127 and §2 of SPEC-0014 (Draft), which repeat them. Narrow rows of the services list are unchanged.
- Each amended place gets the note "amended by SPEC-0017", a version bump and a changelog line.

## 3. Domain rules

A screen is *narrow* when its viewport is under 48rem wide, and *wide* otherwise, as in SPEC-0006 R10 (RNF-16,
breakpoint `md`).

- **R1.** **Header.** The new, details and edit pages show the same header: a way back named "Voltar", the record's
  name, tags (R2) and actions (R4). It stays at the top of the screen while the page scrolls. The name is the heading
  input of SPEC-0007 on the new and edit pages, and the page's visible level-1 heading on the details page. (owner
  design; RNF-18)
- **R2.** **Tags.** The template's name on every page, then "Versão N" on the details and edit pages, then "Arquivado"
  (service) or "Inativo" (client) when the record is inactive. On the details page the template tag links to the
  template editor, as the name does today. (RF-42; owner design; owner decision, 2026-12-11, §9 Q2)
- **R3.** **Unsaved changes.** On the new and edit pages the header shows "Alterações não salvas" while any value, the
  name included, differs from what the page opened with. It is announced without moving focus. (owner design)
- **R4.** **Actions.**

  | Page | Wide screens | Narrow screens |
  | --- | --- | --- |
  | New, edit | [Cancelar], [Salvar] | [Salvar] |
  | Details | [Arquivar] (service) or [Inativar] (client), or [Reativar]; [Editar]; a menu with "Excluir" | [Editar]; a menu with "Arquivar" / "Inativar" or "Reativar", and "Excluir" |

  They do what they do today (SPEC-0003 §4.1, SPEC-0004 §4.4–§4.5, SPEC-0005 §4.4). When the record has history,
  "Excluir" is shown disabled with today's hint as its description. (owner design; RF-12, RN-24; owner
  decision, 2026-12-11, §9 Q3)
- **R5.** **Leaving.** The way back and [Cancelar] lead to the same place: the list, or from an edit page the record's
  details page. With unsaved changes (R3) both ask "Descartar cadastro?" first. On the edit page of a record that was
  not found, the way back leads to the list. (SPEC-0003 §4.1 step 6 and §8; owner decisions, 2026-12-11, §9 Q7 and §11
  P-2)
- **R6.** **Fields.** Fields keep the order the professional set: "A ordem dos campos definida pelo profissional deve
  ser preservada na exibição do formulário." Each field is one row with an icon for its type, its label and its value or
  input: side by side on wide screens, the label above on narrow ones. A long-text field shows its label above its
  value or input on every width, in its place in the order. An address field shows its seven inputs in the value's
  place (§9 Q4). The icon is one per field type and decorative (§9 Q8). The name is in the header, so the details page
  no longer repeats it among the fields. (RN-20; RNF-16; owner design; owner decisions, 2026-12-11)
- **R7.** **Required note.** The new and edit pages show "Campos com * são obrigatórios" above the fields. Every
  template has at least one field marked "*" (SPEC-0001 §3.2). (RNF-18; owner design)
- **R8.** **Consent.** On a new client's page the consent checkbox comes after the last field. Its text and rules are
  unchanged (SPEC-0004 R12). (owner design; owner decision, 2026-12-11, §9 Q6)
- **R9.** Everything else SPEC-0003 §8 and SPEC-0007 §8 show stays: banners and the error summary below the header,
  help texts, inline errors, "Preenchimento pendente", the notice of an older version, and "—" for a field with no
  value on the details page.

## 4. Behavior

### 4.1 New record
1. The professional opens the fill-in page as in SPEC-0003 §4.1. The header shows the way back, the heading input, the
   template tag and [Cancelar] / [Salvar] (R1, R4). Below come the banners when present, the required note (R7), the
   fields (R6) and, for a client, the consent checkbox (R8).
2. An empty input shows a hint of what goes in it: "Vazio", "Escreva aqui…" for long text, "Escolher opção" for a
   select, "1h 30" for a duration, "0,00" for a price (§11 P-3), or the format for dates, CPF, phone and e-mail. A
   yes/no field with no value shows "Não" (SPEC-0003 §3.1).
3. Once something is typed, "Alterações não salvas" shows (R3). Restoring every value removes it. A failed save keeps
   it.
4. **[Salvar]** works as in SPEC-0003 §4.1 steps 3–5. While saving, the header's actions are disabled. Pressing Enter
   in a single-line input also saves, as today.

### 4.2 Details
1. The header shows the way back, the name, the tags and the actions (R1, R2, R4).
2. Fields show as rows with their values (R6). Protected values keep the "Mostrar" control (SPEC-0003 R9).
3. "Excluir", in the header's menu, opens the typed-name dialog (SPEC-0004 §4.5, SPEC-0005 §4.4).

### 4.3 Edit
As 4.1, pre-filled, with the version tag (R2) and without the consent checkbox. It opens with no unsaved changes.

## 5. Permissions and tenant isolation

Nothing changes on the server: SPEC-0003 §5, SPEC-0004 §5 and SPEC-0005 §5 apply.

| Action | Unauthenticated | Member | Owner | Other tenant |
| --- | --- | --- | --- | --- |
| Open a record's details or edit page | 401 | — (post-MVP) | 200 | 404 `client.not-found` / `service.not-found`; the page says "Cadastro não encontrado." and its header shows only the way back |
| Open the new-record page with another tenant's template | 401 | — | — | the page says "Este modelo não está disponível." and its header shows only the way back |

## 6. Errors

No new error. Every error keeps its key, copy and place, and name errors show under the heading input, inside the
header (SPEC-0007 R6).

## 7. Contract impact

None. The pages already receive every value they show.

## 8. UI states

`{entity}` is `clients` or `services`. Rows of SPEC-0003 §8 and SPEC-0007 §8 not listed here, nor replaced in §2, are
unchanged.

| Screen | State | Behavior | Copy key |
| --- | --- | --- | --- |
| New, edit | loading | Header with the way back, skeleton rows; no actions | `{entity}.form.loading` |
| Details | loading | As above | `{entity}.view.loading` |
| New, edit, details | load error, unavailable, not found | Today's message; header with only the way back | as SPEC-0003 §8 |
| New, edit, details | way back | Arrow named "Voltar" | `{entity}.form.back` |
| New, edit | unsaved changes | "Alterações não salvas" in the header (R3) | `{entity}.form.unsaved` |
| New, edit | loaded | Note above the fields (R7) | `{entity}.form.requiredNote` |
| New, edit | empty inputs | Hints of 4.1 step 2 | `{entity}.form.placeholder.*` |
| New, edit | saving | Header actions disabled, [Salvar] with spinner | `{entity}.form.saving` |
| New, edit | leaving with unsaved changes | "Descartar cadastro?", from the way back or [Cancelar] | `{entity}.form.discard` |
| Details | tags | Template, "Versão N", "Arquivado" / "Inativo" | `{entity}.view.versionTag`, `{entity}.list.inactiveBadge` |
| Details | actions menu | Named "Mais ações" (R4) | `{entity}.actions.menu` |
| Details | "Excluir" with history | Disabled, with the hint as its description | `{entity}.delete.hasHistory` |

New copy (pt-BR / en-US), the same for both entities:
- `{entity}.form.unsaved`: "Alterações não salvas" / "Unsaved changes"
- `{entity}.form.requiredNote`: "Campos com * são obrigatórios" / "Fields marked with * are required"
- `{entity}.form.placeholder.empty`: "Vazio" / "Empty"; `.longText`: "Escreva aqui…" / "Write here…"; `.select`:
  "Escolher opção" / "Choose an option"; `.email`: "email@exemplo.com" / "email@example.com"; dates, CPF and phone
  show their format ("dd/mm/aaaa", "000.000.000-00", "(11) 90000-0000")
- `{entity}.view.versionTag`: "Versão {version}" / "Version {version}"
- `clients.actions.menu`: "Mais ações" / "More actions" (`services.actions.menu` exists)

No longer used: `{entity}.form.subtitle`, `{entity}.view.version`.

## 9. Open questions

| # | Question | Answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~Clients and services use the same pages. Change both at once?~~ | **Decided (owner, 2026-12-11):** Yes. It is one page; changing only services would mean keeping two versions of it. The clients designs already follow the same pattern. | — |
| 2 | ~~Today the template's name on the details page opens the template editor. The design turned it into a tag and draws no link.~~ | **Decided (owner, 2026-12-11):** Keep the link, on the tag (R2). | — |
| 3 | ~~The ⋮ menu is not drawn. What is in it, and what happens to "Excluir" when the record has history? Today it is not offered and a hint shows instead.~~ | **Decided (owner, 2026-12-11):** The menus of R4; "Excluir" shown disabled with the hint. | — |
| 4 | ~~An address has seven inputs; the design draws it as one row. How is it filled in?~~ | **Decided (owner, 2026-12-11):** The seven inputs of today, always visible, on the value's side of the row. | — |
| 5 | ~~The designs disagree on an unanswered yes/no field: "Sim ou não" for clients, "Não" for services. SPEC-0003 §3.1 says no answer counts as "Não".~~ | **Decided (owner, 2026-12-11):** "Não" in both, as SPEC-0003. | — |
| 6 | ~~[Salvar] moves to the top and the consent checkbox stays at the bottom, so the professional can press [Salvar] without having seen it.~~ | **Decided (owner, 2026-12-11):** Accept: the save is refused, the error shows under the checkbox and focus goes to it, as today. | — |
| 7 | ~~Today [Cancelar] on an edit page goes to the list.~~ | **Decided (owner, 2026-12-11):** Go to the record's details page, where the professional came from (R5). | — |
| 8 | ~~Rows show an icon, but a template field has none.~~ | **Decided (owner, 2026-12-11):** One icon per field type. A chosen icon comes with the forms redesign. | — |
| 9 | ~~Details the design leaves open, filled in here: the edit page looks like the new one, with the version tag; the header stays on top while scrolling; the Tab order follows the screen (way back, name, actions, fields); the notices and badges of R9 stay.~~ | **Decided (owner, 2026-12-11):** As written. | — |

## 10. Acceptance criteria

Unless stated otherwise: the owner of tenant "studio-ana", on a wide screen; service template "Estética", version 1,
with, in this order, Nome, Duração\*, Preço\*, "Região do corpo" (select), "Cuidados" (long text) and "Avaliação"
(yes/no); and service "Peeling" made from it, with no history. Every criterion about services without "service-only"
also holds for a client with the client's wording (SPEC-0004: "Inativar", "Inativo", "Clientes").

### Header: details

```gherkin
AC-0017-01
Given service "Peeling"
When  the owner opens its details page
Then  the header shows "Peeling" as the page's only level-1 heading and the tags "Estética" and "Versão 1"
```

```gherkin
AC-0017-02
Given the details page of "Peeling"
When  the owner follows the tag "Estética"
Then  the editor of template "Estética" opens
```

```gherkin
AC-0017-03
Given the details page of "Peeling", on a wide or a narrow screen
When  the owner looks at the header
Then  a link with copy key services.form.back leads to /services and no breadcrumb shows
```

```gherkin
AC-0017-04
Given "Peeling" is on version 1 and version 2 of "Estética" is published
When  the owner opens its details page
Then  the tag reads "Versão 1" and the notice with copy key services.view.olderVersion shows below the header
```

```gherkin
AC-0017-05
Given "Peeling" is archived
When  the owner opens its details page
Then  the header shows the tag "Arquivado" and the action "Reativar", and no action "Arquivar"
```

```gherkin
AC-0017-06
Given an inactive client "Ana Souza"
When  the owner opens its details page
Then  the header shows the tag "Inativo" and the action "Reativar", and no action "Inativar"
```

```gherkin
AC-0017-07
Given the details page of "Peeling", with fields taller than the screen
When  the owner scrolls to the last field
Then  the header, with "Editar", is still visible
```

```gherkin
AC-0017-08
Given the details page of "Peeling"
When  the owner opens the menu with copy key services.actions.menu
Then  it offers "Excluir" only, which opens the typed-name dialog
```

```gherkin
AC-0017-09
Given a service with linked history
When  the owner opens the menu on its details page
Then  "Excluir" is disabled and described by the text with copy key services.delete.hasHistory
```

```gherkin
AC-0017-10
Given the details page of "Peeling" on a narrow screen
When  the owner opens the menu
Then  it offers "Arquivar" and "Excluir", and the header itself offers "Editar" but not "Arquivar"
```

```gherkin
AC-0017-11
Given the details page of active client "Ana Souza" on a narrow screen
When  the owner chooses "Inativar" in the menu
Then  the confirmation of SPEC-0004 §4.4 step 1 shows
```

### Header: new and edit

```gherkin
AC-0017-12
Given template "Estética"
When  the owner opens the new-service page for it
Then  the header shows the heading input, the tag "Estética", "Cancelar" and "Salvar"
And   the page shows no other "Salvar" and no text "Modelo: Estética"
```

```gherkin
AC-0017-13
Given the new-service page
When  nothing was typed
Then  the text with copy key services.form.unsaved does not show
```

```gherkin
AC-0017-14
Given the new-service page
When  the owner types "Drenagem" in the heading input
Then  the text with copy key services.form.unsaved shows and is announced, with focus still in the input
```

```gherkin
AC-0017-15
Given the edit page of "Peeling", where the owner changed the name to "Peeling 2"
When  they change it back to "Peeling"
Then  the text with copy key services.form.unsaved does not show
```

```gherkin
AC-0017-16
Given unsaved changes on the edit page of "Peeling"
When  the owner presses "Salvar" and the response is 500
Then  the banner with copy key services.form.saveError shows below the header and the unsaved text stays
```

```gherkin
AC-0017-17
Given service "Peeling"
When  the owner opens its edit page
Then  the header shows the heading input with "Peeling", the tags "Estética" and "Versão 1", "Cancelar" and "Salvar"
```

```gherkin
AC-0017-18
Given the new-service page on a narrow screen
When  the page has loaded
Then  the header shows "Salvar" and the way back, and no "Cancelar"
```

```gherkin
AC-0017-19
Given unsaved changes on the new-service page
When  the owner presses the way back
Then  the confirmation with copy key services.form.discard shows before leaving
```

```gherkin
AC-0017-20
Given the new-service page where nothing was typed
When  the owner presses the way back
Then  /services opens with no confirmation
```

```gherkin
AC-0017-21
Given the edit page of "Peeling" where nothing was changed
When  the owner presses "Cancelar"
Then  the details page of "Peeling" opens
```

```gherkin
AC-0017-22
Given the new-service page with valid values
When  the owner presses "Salvar" and the response is pending
Then  the header's actions are disabled and "Salvar" shows copy key services.form.saving
```

```gherkin
AC-0017-23
Given the new-service page with a blank name, scrolled to the last field
When  the owner presses "Salvar"
Then  the name's error shows under the heading input, inside the header, with focus on that input
```

### Fields

```gherkin
AC-0017-24
Given template "Estética"
When  the owner opens the details page of "Peeling"
Then  the fields appear in the order Duração, Preço, "Região do corpo", "Cuidados", "Avaliação"
```

```gherkin
AC-0017-25
Given the details page of "Peeling"
When  it shows on a wide screen, and then on a narrow one
Then  the value of Duração is beside its label on the wide screen and below it on the narrow one
And   the value of "Cuidados" is below its label on both
```

```gherkin
AC-0017-26
Given the new-service page for "Estética"
When  a screen reader reads its fields
Then  each input is named by its field's label and no icon is announced
```

```gherkin
AC-0017-27
Given the new-service page for "Estética"
When  the owner has not answered "Avaliação"
Then  it shows "Não"
```

```gherkin
AC-0017-28
Given a template with an address field
When  the owner opens its new-record page
Then  the seven address inputs of SPEC-0003 §3.1 show in that field's place
```

```gherkin
AC-0017-29
Given a service with "Preenchimento pendente" on a required field
When  the owner opens its details page
Then  the badge with copy key services.view.missingRequired shows in that field's row
```

```gherkin
AC-0017-30
Given the new-client page
When  the page has loaded
Then  an unchecked checkbox with copy key clients.form.consent shows after the last field
```

```gherkin
AC-0017-31
Given the new-service page for "Estética"
When  the page has loaded
Then  the text with copy key services.form.requiredNote shows above the first field
```

```gherkin
AC-0017-32
Given service "Peeling"
When  the owner opens its details page
Then  "Peeling" shows in the header and in no field row
```

### States and isolation

```gherkin
AC-0017-33
Given the details page of "Peeling" is loading
When  the owner looks at it
Then  the header shows only the way back, above skeleton rows with copy key services.view.loading
```

```gherkin
AC-0017-34
Given a service of tenant "studio-bia"
When  the owner of "studio-ana" opens its details page inside "studio-ana"
Then  the text with copy key services.view.notFound shows and the header shows no name, tag or action
```

```gherkin
AC-0017-35
Given an archived template "Antigo"
When  the owner opens the new-service page for it
Then  the text with copy key services.form.unavailable shows and the header shows no heading input, tag or action
```

```gherkin
AC-0017-36
Given the new-service page with focus at the start of the main content
When  the owner presses Tab repeatedly
Then  focus goes, with a visible outline, to the way back, the heading input, "Cancelar", "Salvar" and the first field
```

```gherkin
AC-0017-37
Given an active service template of tenant "studio-bia"
When  the owner of "studio-ana" opens the new-service page for it inside "studio-ana"
Then  the text with copy key services.form.unavailable shows and the header shows only the way back
And   the template's name and fields appear nowhere on the page
```

## 11. Implementation plan

_Written by `/plan`, 2026-12-11. Approved by the owner, 2026-12-11 (v1.3)._

Web only. The header, its actions and the field rows already exist with their stories (approved by the owner,
2026-12-11). What is left is to put them in the pages of both entities. Bracketed route segments (`[lang]`,
`[tenant]`) are written as `*` in the scope block, because the lock reads `[...]` as a character class. To be
implemented after SPEC-0016, in a run of its own.

### Approved with the plan

- **P-1. One way back per page.** The "not found" and "unavailable" messages have their own "Voltar" link today. The
  header now has one on every page, so theirs goes.
- **P-2. Where the edit page's way back leads before it loads.** While loading and on a load error: the details page,
  as R5. When the record was not found: the list (SPEC-0003 §8, "back to the list"). R5 gained this
  exception with the approval.
- **P-3. Hints for duration and price.** §4.1 step 2 does not name them, so read to the letter they would show
  "Vazio". They keep today's "1h 30" and "0,00"; step 2 gained them with the approval.

### Scope

```scope
apps/web/src/app/*/orgs/*/_components/records/*
apps/web/src/app/*/orgs/*/clients/_components/client-actions.tsx
apps/web/src/app/*/orgs/*/clients/_components/client-adapter.ts
apps/web/src/app/*/orgs/*/clients/_components/client-system-inputs.tsx
apps/web/src/app/*/orgs/*/clients/_components/client-view-page.tsx
apps/web/src/app/*/orgs/*/clients/_components/consent-field.tsx
apps/web/src/app/*/orgs/*/clients/_components/new-client-page.tsx
apps/web/src/app/*/orgs/*/services/_components/service-actions.tsx
apps/web/src/app/*/orgs/*/services/_components/service-adapter.ts
apps/web/src/app/*/orgs/*/services/_components/service-system-inputs.tsx
apps/web/src/app/*/orgs/*/services/_components/service-view-page.tsx
apps/web/src/components/ui/breadcrumb.tsx
apps/web/tests/record-form.test.tsx
apps/web/tests/record-view.test.tsx
apps/web/tests/record-title.test.tsx
apps/web/tests/record-v2-components.test.tsx
apps/web/tests/record-harness.tsx
apps/web/tests/clients-form.test.tsx
apps/web/tests/clients-view.test.tsx
apps/web/tests/clients-harness.tsx
apps/web/tests/services-form.test.tsx
apps/web/tests/services-view.test.tsx
apps/web/tests/services-harness.tsx
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
docs/specs/SPEC-0017-pagina-do-cadastro.md
```

### Contracts

None (§7). Copy: every new key of §8 is already in both languages (commit 4a8d918). `form.subtitle` and `view.version`
are removed from `clients` and `services` (§8, "No longer used"), and `common.breadcrumb` with its component (Web, item 8).

### Persistence

None. Rollback loses nothing.

### API

None. §5 is already enforced and tested: `apps/api/test/e2e/{services,clients}-records.e2e-spec.ts` (AC-0003-22) for a
record and `forms.e2e-spec.ts` (AC-0001-15) for a template.

### Web (`apps/web/src/app/[lang]/(private)/orgs/[tenant]/`)

1. **Page frame** (new `_components/records/record-page.tsx`): the sticky header across the full width, the content
   centered below, and the loading, load error and "nothing here" states with only the way back in the header.
   `RecordForm`, `RecordView` and `NewClientPage` (which waits for the consent text) all use it, so the five states of
   §8 are written once. It is one element of its own around header and content, which grows with the content: the app's
   `<main>` is about one screen tall, so in a fragment or a fixed height the header would stop sticking. Inputs get a
   scroll margin as tall as the header, so one focused under it scrolls into view.
2. **Details** (`record-view.tsx`): header with the heading, the tags (the template's links to its editor) and the
   entity's actions; the older-version notice; the fields as rows, without the name. The breadcrumb, `trail` and
   `backHref` go, from `service-view-page.tsx` and `client-view-page.tsx` too: the way back is always
   `adapter.listHref`.
3. **Details actions** (`service-actions.tsx`, `client-actions.tsx`): `RecordViewActions` over the calls, dialogs and
   toasts they have today. The badge moves to the header's tags. A 409 for history closes the dialog and reloads, and
   the reloaded page has "Excluir" disabled (§2).
4. **Form** (`record-form.tsx`): the `<form>` wraps the header and the fields, so Enter in an input still saves (§4.1
   step 4). Header: the heading input at size `sm`, the template tag, on the edit page "Versão N" and, when the record
   is inactive, "Arquivado" or "Inativo" (R2; `use-record-form.ts` exposes the record's status, which it does not
   today), the unsaved text and the actions. Below: banners and error summary, the required note, the field rows, then
   the entity's extra fields (R8; `consent-field.tsx` changes only its comment, "above [Salvar]"). The way back is a
   link, which the leave guard already intercepts when something changed, so `RecordHeader` loses its unused callback
   form of `back`.
5. **Leaving** (`use-record-form.ts`): [Cancelar] and the way back lead to the list on a new record, and to the
   details page on an edit (R5, P-2).
6. **Unsaved changes** (`use-record-form.ts`, adapters): the status is the form's own "differs from how it opened",
   which the leave guard uses. Today it stays on after a value is typed back, in two cases, and R3 needs it off: a
   system value opens in its stored form (90, 15000, "11987654321") but is typed as text ("1h 30min"), and an empty one
   opens as null but is cleared to "". So `SystemFieldConfig` gains an optional `toInput`, and each value opens as its
   input shows it. What is sent does not change: the schemas already read both forms.
7. **Field rows**: custom fields use `FieldInputRow`. A system input becomes only the control inside a `FieldRow` that
   the form draws, so `SystemInputProps` loses `label`, `status` and `help`. Hints as §4.1 step 2 and P-3,
   in the address's inputs too, which have none today.
8. **Removed**: `field-input.tsx` and the five inputs under `field-inputs/` that the rows replace; `CONFIG` moves
   beside `FieldInputRow`. Also `components/ui/breadcrumb.tsx` and its copy key, which nothing else uses.

### Tests

In `apps/web/tests/`: `W-form` = `record-form`, `W-view` = `record-view`, `W-title` = `record-title`, `W-cform` /
`W-cview` = `clients-form` / `-view`, `W-sform` / `W-sview` = `services-form` / `-view`. `SB` =
`_components/records/record-page.stories.tsx` (new): play tests in a real browser, for what depends on layout, over the
real header and rows. Cases in W-form and W-view run for both entities, which is how "also holds for a client" is
checked. Every name starts with its AC.

| AC | Test | Name |
| --- | --- | --- |
| 0017-01 | W-view | the header shows the name as the only level-1 heading, and the template and version tags |
| 0017-02 | W-view | the template tag links to the template's editor |
| 0017-03 | W-view | "Voltar" leads to the list and there is no breadcrumb, wide and narrow |
| 0017-04 | W-view | a record on version 1 shows "Versão 1" and the older-version notice |
| 0017-05 | W-sview | an archived service shows "Arquivado" and "Reativar", and no "Arquivar" |
| 0017-06 | W-cview | an inactive client shows "Inativo" and "Reativar", and no "Inativar" |
| 0017-07 | SB | the header, with "Editar", stays in view at the last field |
| 0017-08 | W-sview, W-cview | the menu offers only "Excluir", which opens the typed-name dialog |
| 0017-09 | W-sview, W-cview | with history "Excluir" is disabled and described by the hint |
| 0017-10 | W-sview, W-cview | on a narrow screen the status change is in the menu and "Editar" in the header |
| 0017-11 | W-cview | "Inativar" in the narrow menu asks for confirmation |
| 0017-12 | W-form | the header has the heading input, the template tag, "Cancelar" and the page's only "Salvar"; no "Modelo:" |
| 0017-13 | W-form | a page where nothing was typed does not say it has unsaved changes |
| 0017-14 | W-form | typing a name announces unsaved changes and keeps focus |
| 0017-15 | W-form, W-sform, W-cform | typing a value back removes the unsaved text: name; duration and price; phone |
| 0017-16 | W-form | a failed save shows the banner and keeps the unsaved text |
| 0017-17 | W-form | the edit page has the name, the template and version tags, "Cancelar" and "Salvar" |
| 0017-17 | W-form | the edit page of an inactive record also has its "Arquivado" or "Inativo" tag (R2) |
| 0017-18 | SB | on a narrow screen the header has "Salvar" and the way back, and no "Cancelar" |
| 0017-19 | W-form | the way back asks before discarding changes |
| 0017-20 | W-form | the way back with nothing typed goes to the list |
| 0017-21 | W-form | "Cancelar" on an unchanged edit page goes to the details page |
| 0017-21 | W-form | the way back of an unchanged edit page goes to the details page (R5) |
| 0017-22 | W-form | while saving the header's actions are disabled and "Salvar" says so |
| 0017-23 | W-title | a blank name shows its error in the header and takes focus |
| 0017-24 | W-view | the fields keep the template's order, without the name |
| 0017-25 | SB | a value is beside its label when wide and below when narrow; a long text's is always below |
| 0017-26 | W-form | each input has its field's label as name, and icons are hidden |
| 0017-27 | W-form | an unanswered yes/no shows "Não" |
| 0017-28 | W-form | an address shows its seven inputs in its place |
| 0017-29 | W-view | "Preenchimento pendente" shows in its field's row |
| 0017-30 | W-cform | the consent checkbox comes after the last field, unchecked |
| 0017-31 | W-form | the required note comes before the first field |
| 0017-32 | W-view | the name is in the header and in no row |
| 0017-33 | W-view, W-form, W-cform | while loading the header has only the way back, above skeleton rows |
| 0017-33 | W-view, W-form, W-cform | after a load error the header has only the way back, and "Tentar novamente" loads again (§8); on the edit page it leads to the details page, also while loading (P-2) |
| 0017-34 | W-form | on the edit page of a record not found, the way back leads to the list (P-2) |
| 0017-34 | W-view | a 404 shows "Cadastro não encontrado." with only the way back |
| 0017-35 | W-form | an archived template is unavailable, with only the way back |
| 0017-36 | SB, W-form | Tab goes through the way back, name, "Cancelar", "Salvar" and first field, each with an outline (W-form: the same order on the whole page) |
| 0017-37 | W-form | another tenant's template (404) is unavailable, and nothing of it shows |

Existing tests that change. Kept under a new name: the duration and price formats in W-view, now named after
AC-0003-46, join 24. Superseded: AC-0003-46, -97, -98 (W-view, W-cview, W-sview) and AC-0004-29 (W-cform),
replaced by 01, 03 and 30. Reworded by §2: AC-0007-01, -02, -11 (W-title; none is named after AC-0007-04), AC-0004-33,
-71 and AC-0005-55, -84. Same criterion, new place: the delete and status tests of W-cview and W-sview (the header
and its menu), AC-0001-10 (the tag), AC-0003-47, -53 (P-1), -49, -90, -92.

**Deferred checks.** AC-0017-09 with a real linked appointment: SPEC-0014.

**Checks.** `pnpm lint && pnpm typecheck && pnpm test`, and `pnpm --filter web test:storybook`, which neither
`pnpm test` nor CI runs: without it 07, 18 and 25 are untested.

### Sequence

1. Failing tests for the details page, with `SB` 07 and 25; then page frame, details page, actions (clients and
   services).
2. Failing tests for the form, with `SB` 18 and 36; then adapters' `toInput`, rows, header, leaving.
3. Failing tests for the new client page; then that page and the removals, copy keys included.
4. Screenshots in both themes at 1440 and 375 px against the Figma frames (1335:7979, 1335:8112).

Commits: one `feat(web): … [SPEC-0017]` for each of steps 1 to 3. Step 4 only checks.

### Risks

- **Sticky in the app shell.** The story cannot show whether a parent of the real page stops the header from sticking.
  Reading the shell, none does as long as the page frame grows with its content (Web, item 1). Check it in the running
  app at the end of step 1, before the form is built on it.
- **Screen sizes in browser tests.** No story sets one yet. If the Storybook test runner ignores the story's screen
  size, AC-18 and -25 need the browser's own resize. Check with one story at the start of step 1.
- **Wide change in old tests.** About 25 tests move to the menu or the header. Each keeps its AC number; a test may
  only be dropped if its criterion is superseded in the list above.

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-11 | Draft |
| 0.2 | 2026-12-11 | Owner accepted the proposed answers to §9 Q1–Q8; the rules they support are no longer assumptions. Q9 is confirmed at approval |
| 0.3 | 2026-12-11 | Spec review (2026-12-11), required changes 1–3: wide and narrow defined as in SPEC-0006 R10 (`depends_on` gains SPEC-0006); every rule, §8 row and criterion this spec replaces in SPEC-0003, SPEC-0004, SPEC-0005, SPEC-0007 and draft SPEC-0014 is listed with its new wording; AC-0017-37 added for another tenant's template |
| 1.0 | 2026-12-11 | Approved by Joao Izidoro, 2026-12-11, after the spec review and its re-check (both 2026-12-11), confirming §9 Q9. The review's non-blocking items stay follow-ups |
| 1.1 | 2026-12-11 | Implementation plan written (§11); waiting for the owner's approval |
| 1.2 | 2026-12-11 | Plan review (2026-12-11): the required change (the "Arquivado" / "Inativo" tag of R2 on the edit page, with its test) and all its notes applied. Nothing outside §11 changed |
| 1.3 | 2026-12-11 | Plan approved by Joao Izidoro, 2026-12-11, after the plan review and its re-check (both 2026-12-11), with P-1 to P-3. R5 gains P-2's exception and §4.1 step 2 the hints of P-3. After the re-check, three of its small notes were added to §11 |
| 1.4 | 2026-12-11 | Implemented: AC-0017-01 to -37, each tested, reviewed on 2026-12-11 with no blocking items. AC-0017-09 with a real linked appointment is left for SPEC-0014. Beyond the plan: the consent checkbox lines up with the rows, and after a save refused because the template or the record is gone the way back works (it did nothing before). Waiting for the owner to accept it in the running app |
| 1.5 | 2026-12-12 | Status Implemented: Joao Izidoro accepts the record page on a running system, 2026-12-12. Deferred: AC-0017-09 with a real linked appointment, to SPEC-0014 |
| 1.6 | 2026-12-14 | AC-0017-09 verified with SPEC-0014, 2026-12-14 (as AC-0014-139, with an appointment created through SPEC-0014) |
