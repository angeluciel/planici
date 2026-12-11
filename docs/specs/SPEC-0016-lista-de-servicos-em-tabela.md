---
id: SPEC-0016
title: Lista de serviços em tabela
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.5
owner: Joao Izidoro
satisfies: [RF-12, RF-13, RN-02, RN-25, RNF-16, RNF-18]
depends_on: [SPEC-0003, SPEC-0004, SPEC-0005, SPEC-0006]
phase: MVP
ticket: -
---

# SPEC-0016 — Lista de serviços em tabela

## 1. Purpose

On wide screens, `/services` shows each service as a full-width row with initials, and opening a service leaves the
list. The owner's redesign (Figma, "services" screens v2, December 2026) turns it into a table grouped by template,
where the first click on a row shows the service's main data beside the list. The professional can compare services
and check one without losing their place. This addresses RF-13 ("O profissional visualiza todos os procedimentos
cadastrados em uma lista", RFC §2, Procedimentos e serviços) and, for the actions in each row, RF-12.

The service's own pages (new, details, edit) are in SPEC-0017.

## 2. Scope

**In scope** (wide screens of `/services` only)
- The table: columns, rows grouped by template, and the "Por modelo" sort.
- Selecting a row, and the details card beside the table.
- An actions menu on each row and on the card.
- New empty and error states.
- Three additive fields in the list response (§7).

**Out of scope**
- Narrow screens. They keep the list of SPEC-0005 R14 and R15: cards rather than a table (owner, 2026-12-11).
- `/clients`. The same table for clients is a separate spec.
- The new, details and edit pages: SPEC-0017.
- Look only, with no change of behavior: the status filter drawn as three visible choices, the total beside the
  title, row colors and the delete dialog's layout.
- Choosing the columns, sorting by a column header, selecting several rows.

**Dependencies and amendments**
- SPEC-0003 to SPEC-0006 are implemented. On approval, this spec amends, for services on wide screens:
  - SPEC-0005 R9 and R11, and SPEC-0006 §4.4 steps 1 and 6 as applied to services: the sorts the page offers and the
    page's default sort (R2 here). The list request's default sort stays `name`. The layout no longer follows
    SPEC-0006 §4.1. On the page, AC-0005-12 is superseded by AC-0016-02; its check of the list request's default
    order stays.
  - SPEC-0005 §4.1 item 1: the row's content (R1 here). AC-0005-57 is superseded by AC-0016-01 and AC-0016-05.
  - SPEC-0005 §4.4: archive, reactivate and delete are also offered from wide rows (R7 here).
  - SPEC-0005 §7: the list response (§7 here).
  - SPEC-0005 §8: the rows "loading", "empty (no services at all)", "error", "success, wide screen", "archived service
    (wide)" and "sort (wide)" (R1 and §8 here). AC-0005-18 is superseded by AC-0016-32.
  - SPEC-0004 §4.1 step 7, as applied to services: selecting a row opens the view page (R4 here).
- On narrow screens those rules and criteria stay as they are.
- Each amended place gets the note "amended by SPEC-0016", a version bump and a changelog line.

## 3. Domain rules

- **R1.** **Table.** On wide screens (SPEC-0006 R10) the list is a table with the columns Serviço, Duração and Preço,
  and an actions menu at the end of each row. Duration shows as SPEC-0005 R12 and price as "R$ 150,00". An archived
  service carries the "Arquivado" badge after its name. Initials are no longer shown. (RF-13; owner design)
- **R2.** **Sorts.** The sort control offers "Por modelo" (the default), "Nome (A–Z)", "Nome (Z–A)" and "Última
  atualização". "Por modelo" orders by template name, then service name, then `id` (sort `form`, SPEC-0005 R11).
  (owner design; owner decision, 2026-12-11, §9 Q4)
- **R3.** **Groups.** Under "Por modelo", a group row with the template's name and the number of its services comes
  before that template's first service. The number counts every service matching the search, the status filter and the
  template filter, loaded or not. The group row is not repeated when the next page continues the same template. With
  a single template chosen in the filter, its group row still shows. Under any other sort there are no group rows, and
  each row shows its template badge after the name. (owner design; owner decisions, 2026-12-11, §9 Q2, Q4 and Q8)
- **R4.** **Selection.** The first click on a row selects it and opens the details card. It does not leave the list. A
  click on the selected row opens the service's view page. At most one row is selected. The selected row shows an
  "Abrir página" link. Opening a row's menu does not select it. (owner design)
- **R5.** **Details card.** The card shows the service's name, its template's name and linked version ("Estética ·
  Versão 1"), the duration, the price, the "Arquivado" badge when archived, and "Mais N campos na página do serviço",
  where N is the number of custom fields in the service's linked version. With N = 0 that line is not shown. It offers
  "Abrir página", "Editar", an actions menu (R7) and a close control. (owner design)
- **R6.** **No custom values.** Neither the table nor the card shows or requests a custom-field value, protected or
  not. (SPEC-0003 R9)
- **R7.** **Row and card actions.** The menu offers "Arquivar" and "Excluir", or "Reativar" and "Excluir" for an
  archived service. They work as on a narrow row: archive at once with "Desfazer" (SPEC-0005 R8), typed-name delete
  (RN-25, SPEC-0005 R8), and the reason toast instead of a dialog for a service with history (SPEC-0005 R15).
  (owner decision, 2026-12-11, §9 Q5)
- **R8.** **Closing the card.** The card closes, and no row stays selected, when the professional closes it or presses
  Esc, when the search, a filter, the sort or the layout changes (SPEC-0006 R8), or when its service leaves the list.
  Esc does not close it from the search box, nor from an open menu, picker or dialog, which it closes instead. The card
  stays in view while the list scrolls, and loading more rows keeps it. (owner decisions, 2026-12-11, §9 Q8 and §11
  P-2)
- **R9.** **Where the card fits.** The card needs a viewport at least 64rem wide (RNF-16, breakpoint `lg`). Between
  48rem and 64rem the table shows with no selection and no card, and a click on a row opens the view page. (RNF-16;
  owner decision, 2026-12-11, §9 Q3)
- **R10.** **Keyboard and assistive technology.** The table is exposed as a table with named columns. Each row's name
  is a control: the first activation selects, the second opens the page. Its selected state is announced, focus stays
  on it, and the card is a region named after the service. The selected row's "Abrir página" link is the next stop
  after the name. (RNF-18; owner decision, 2026-12-11, §9 Q6)

## 4. Behavior

### 4.1 Opening the list
1. The professional opens `/services` on a wide screen. The list shows active services under "Por modelo" (R2), in
   the table of R1 with the group rows of R3. The total and the search, status and template controls work as today.
2. Leaving and reopening `/services` starts again from "Por modelo", with no row selected.
3. Infinite scroll and the closing block follow SPEC-0006 §4.5. New rows join the last group when they belong to it.

### 4.2 Looking at a service
1. A click on a row selects it and opens the card (R4, R5). A click on another row moves the selection, and the card
   shows that service.
2. A click on the selected row, or "Abrir página" on the row or the card, opens the view page. "Editar" opens the edit
   page.
3. Closing the card by its control or with Esc removes the selection and puts focus on the row's name.

### 4.3 Acting on a service
1. From the row's or the card's menu (R7), archive, reactivate and delete follow SPEC-0005 §4.4, with the wide row in
   place of the narrow one: where a narrow row would snap closed, nothing else happens.
2. When the service no longer matches the status filter, its row leaves the list, the total and the group's number go
   down by one, the group row leaves with its last service, and the card closes if it was showing that service.
3. After a successful delete the professional stays on the list, with the toast "Serviço excluído".

## 5. Permissions and tenant isolation

Unchanged from SPEC-0005 §5. The new response fields follow the list's rule: they describe only the tenant's own
services and templates.

| Action | Unauthenticated | Member | Owner | Other tenant |
| --- | --- | --- | --- | --- |
| List services, with the fields of §7 | 401 | — (post-MVP) | 200, own tenant only | 404 `tenant.not-found` |
| List with another tenant's template as filter | 401 | — | 200, empty list, total 0; `formCounts` is `[]` when the sort is `form` | — |

## 6. Errors

No new error. The list errors of SPEC-0005 §6 apply, and the actions of R7 return those of SPEC-0005 §6
(`service.status-unchanged`, `service.has-history`, `deleteConfirmation.required`, `service.not-found`).

## 7. Contract impact

Additive, non-breaking. Consumer: `apps/web`. Decided in §9 Q1 and Q2:

- **ServiceSummary** (list item) adds:
  - `formVersion` (int): the template version the service is linked to;
  - `customFieldCount` (int, 0 or more): how many fields of that version are not service system fields. It is a count
    only; no field label or value is sent (R6).
- **List response** adds `formCounts`: `{ formId, count }[]`, only when the sort is `form`; absent otherwise. One
  entry per template with at least one service matching the search, status and template filter; `[]` when no service
  matches. The same on every page of one list.
- The list request is unchanged: sort `form` already exists (SPEC-0005 §7).

## 8. UI states

Wide screens. Rows of SPEC-0005 §8 not listed here are unchanged.

| Screen | State | Behavior | Copy key |
| --- | --- | --- | --- |
| `/services` | loading | Table header and skeleton rows; no total, no group rows | `services.list.loading` |
| `/services` | success | Table with columns and group rows (R1, R3) | `services.list.column.name`, `.duration`, `.price`, `.actions` |
| `/services` | sort control | "Por modelo", "Nome (A–Z)", "Nome (Z–A)", "Última atualização" | `services.list.sort.form` and the existing sort keys |
| `/services` | empty (no services at all) | "Nenhum serviço cadastrado.", "Cadastre os serviços que você oferece para usá-los na agenda." and "Adicionar serviço", which opens the [Novo] menu; no total | `services.list.empty`, `services.list.emptyHint`, `services.list.add` |
| `/services` | empty under the filters, no results | Unchanged; no table header | `services.list.emptyFilter`, `services.list.noResults` |
| `/services` | error | Sad illustration (decorative), "Não foi possível carregar os serviços.", "Verifique sua internet e tente de novo." and "Tentar novamente"; no total | `services.list.error`, `services.list.errorHint`, `services.form.retry` |
| Row | selected | Highlighted, announced as selected, with the "Abrir página" link | `services.list.openPage` |
| Row, card | actions menu | "Mais ações": "Arquivar" or "Reativar", and "Excluir" | `services.actions.*` |
| Card | open | Name, template and version, duration, price, number of other fields, actions | `services.card.version`, `services.card.moreFields`, `services.list.openPage`, `services.form.edit` |
| Card | close control | Named "Fechar detalhes" | `services.card.close` |

The card has no loading or error state: everything it shows comes with the list (§7).

New copy (pt-BR / en-US):
- `services.list.column.name`: "Serviço" / "Service"; `.duration`: "Duração" / "Duration"; `.price`: "Preço" /
  "Price"; `.actions`: "Ações" / "Actions" (announced, not shown)
- `services.list.sort.form`: "Por modelo" / "By template"
- `services.list.emptyHint`: "Cadastre os serviços que você oferece para usá-los na agenda." / "Add the services you
  offer to use them in your schedule."; `services.list.add`: "Adicionar serviço" / "Add service"
- `services.list.errorHint`: "Verifique sua internet e tente de novo." / "Check your connection and try again."
- `services.list.openPage`: "Abrir página" / "Open page"
- `services.card.version`: "{form} · Versão {version}" / "{form} · Version {version}"
- `services.card.moreFields`: "{count, plural, one {Mais # campo na página do serviço} other {Mais # campos na página
  do serviço}}" / "{count, plural, one {# more field on the service page} other {# more fields on the service page}}"
- `services.card.close`: "Fechar detalhes" / "Close details"

## 9. Open questions

| # | Question | Answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~The card shows the version and "Mais 5 campos", which the list does not carry today. Where do they come from?~~ | **Decided (owner, 2026-12-11):** The list sends the version number and the field count (§7). The card opens at once and no personal or protected value is loaded just to preview a service. Rejected: reading the whole service on each click. | — |
| 2 | ~~Each group row shows a number ("Estética 5"). The list loads 50 services at a time, so counting the loaded rows would show a wrong number.~~ | **Decided (owner, 2026-12-11):** The server sends the count per template (§7). Cheaper alternative: drop the number; then no API change for groups. | — |
| 3 | ~~Table and card do not fit side by side on tablets (768–1023 px); the design shows 1440 px only.~~ | **Decided (owner, 2026-12-11):** Below 1024 px there is no card: a click opens the page (R9). | — |
| 4 | ~~The design replaces "Ordenar por" with "Por modelo" and does not draw the other options, nor where the template shows when rows are not grouped.~~ | **Decided (owner, 2026-12-11):** Keep the three sorts of today, add "Por modelo" as default, and show today's template badge after the name when not grouped (R2, R3). | — |
| 5 | ~~The ⋮ menus on the row and the card are not drawn.~~ | **Decided (owner, 2026-12-11):** The same actions as a narrow row (R7). | — |
| 6 | ~~With "first click selects, second click opens", how does a keyboard user work the row, and is it fine that the name is no longer a plain link (no "open in new tab" until the row is selected)?~~ | **Decided (owner, 2026-12-11):** Yes: Enter on the name selects, Enter again opens; "Abrir página" is a real link on the selected row (R10). | — |
| 7 | ~~The empty state says "Serviços são a base para criar agendas, planos e estimativas." Plans are post-MVP (RF-15) and "estimativas" is not in the RFC.~~ | **Decided (owner, 2026-12-11):** "Cadastre os serviços que você oferece para usá-los na agenda." / "Add the services you offer to use them in your schedule." | — |
| 8 | ~~Details the design leaves open, filled in here: when the card closes and that it stays in view (R8); focus returns to the row (§4.2 step 3); a single chosen template still shows its group row (R3); the list returns to "Por modelo" on each visit (§4.1 step 2).~~ | **Decided (owner, 2026-12-11):** As written. | — |

## 10. Acceptance criteria

Unless stated otherwise: the owner of tenant "studio-ana", on a screen at least 64rem wide, with active services
"Avaliação inicial" (1h, R$ 150,00) and "Retorno" (30min, R$ 90,00) of template "Consulta", and "Peeling" (1h 20min,
R$ 320,00) of template "Estética". Version 1 of "Estética" has 5 custom fields, and version 1 of "Consulta" has none.

### Table and groups

```gherkin
AC-0016-01
Given the services above
When  the owner opens /services
Then  a table has the columns Serviço, Duração and Preço
And   the row "Avaliação inicial" shows "1h" and "R$ 150,00" and no initials
```

```gherkin
AC-0016-02
Given the services above
When  the owner opens /services
Then  the rows appear in the order: group "Consulta", "Avaliação inicial", "Retorno", group "Estética", "Peeling"
And   the sort control shows "Por modelo"
```

```gherkin
AC-0016-03
Given template "Consulta" has 60 active services, 50 of them on the first page
When  the next page loads
Then  the new rows follow the first 50 and no second group row "Consulta" appears
```

```gherkin
AC-0016-04
Given template "Consulta" has 60 active services, 50 of them on the first page
When  the owner opens /services
Then  the group row "Consulta" shows 60
```

```gherkin
AC-0016-05
Given the services above
When  the owner chooses the sort "Nome (A–Z)"
Then  no group row shows
And   each row shows its template's badge after the name
```

```gherkin
AC-0016-06
Given the owner chose the sort "Nome (Z–A)" on /services
When  they leave and reopen /services
Then  the sort control shows "Por modelo" and no row is selected
```

```gherkin
AC-0016-07
Given an archived service "Laser antigo"
When  the owner chooses the status "Todos"
Then  the row "Laser antigo" shows the badge with copy key services.list.inactiveBadge and the other rows do not
```

```gherkin
AC-0016-43
Given the services above
When  the owner chooses the template "Consulta" in the template filter
Then  the rows appear in the order: group "Consulta", showing 2, "Avaliação inicial", "Retorno"
```

### Selection and card

```gherkin
AC-0016-08
Given no row is selected
When  the owner clicks the row "Peeling"
Then  the row is marked as selected with a link with copy key services.list.openPage
And   the details card opens and the browser stays on /services
```

```gherkin
AC-0016-09
Given no row is selected
When  the owner clicks the row "Peeling"
Then  the card shows "Peeling", "Estética · Versão 1", "1h 20min", "R$ 320,00" and "Mais 5 campos na página do serviço"
```

```gherkin
AC-0016-10
Given no row is selected
When  the owner clicks the row "Retorno"
Then  the card shows no text with copy key services.card.moreFields
```

```gherkin
AC-0016-11
Given a service whose linked version has exactly 1 custom field
When  the owner selects its row
Then  the card shows "Mais 1 campo na página do serviço"
```

```gherkin
AC-0016-12
Given the row "Peeling" is selected
When  the owner clicks it again
Then  the view page of "Peeling" opens
```

```gherkin
AC-0016-13
Given the row "Peeling" is selected
When  the owner presses "Abrir página" on the card
Then  the view page of "Peeling" opens
```

```gherkin
AC-0016-14
Given the row "Peeling" is selected
When  the owner presses "Editar" on the card
Then  the edit page of "Peeling" opens
```

```gherkin
AC-0016-15
Given the row "Peeling" is selected
When  the owner clicks the row "Retorno"
Then  only "Retorno" is marked as selected and the card shows "Retorno"
```

```gherkin
AC-0016-16
Given the row "Peeling" is selected
When  the owner presses the control with copy key services.card.close
Then  the card closes, no row is selected and focus is on the name "Peeling"
```

```gherkin
AC-0016-17
Given the row "Peeling" is selected
When  the owner presses Esc
Then  the card closes, no row is selected and focus is on the name "Peeling"
```

```gherkin
AC-0016-18
Given the row "Peeling" is selected
When  the owner changes the search, the status, the template or the sort
Then  the card closes and no row is selected
```

### Actions

```gherkin
AC-0016-19
Given the row "Peeling" is selected under the status "Ativos"
When  the owner chooses "Arquivar" in its menu and the request succeeds
Then  the row and the group row "Estética" leave the list, the total goes from 3 to 2 and the card closes
And   the toast with copy key services.toast.archived offers "Desfazer"
```

```gherkin
AC-0016-20
Given the row "Peeling"
When  the owner chooses "Arquivar" in its menu and the response is 500
Then  the toast with copy key services.inactivate.error shows and the row stays
```

```gherkin
AC-0016-21
Given the row "Peeling", whose service was archived in another window
When  the owner chooses "Arquivar" in its menu
Then  the list reloads and the toast with copy key services.status.unchanged shows
```

```gherkin
AC-0016-22
Given an archived service "Laser antigo" under the status "Arquivados"
When  the owner chooses "Reativar" in its menu and the request succeeds
Then  the row leaves the list and the toast with copy key services.toast.reactivated shows
```

```gherkin
AC-0016-23
Given the owner chose "Excluir" in the menu of "Peeling", which has no history
When  they type "Peeling", confirm and the request succeeds
Then  the row leaves the list, the browser stays on /services and the toast with copy key services.toast.deleted shows
```

```gherkin
AC-0016-24
Given a service with linked history
When  the owner chooses "Excluir" in its menu
Then  no dialog opens, no request is sent and the toast with copy key services.delete.hasHistory offers "Arquivar"
```

```gherkin
AC-0016-25
Given focus on the name "Peeling" of an unselected row
When  the owner presses Enter twice
Then  the first press opens the card with focus still on the name, and the second opens the view page
```

```gherkin
AC-0016-26
Given the row "Peeling" is selected
When  a screen reader reads the page
Then  the name "Peeling" is announced as selected and the card is a region named "Peeling"
```

```gherkin
AC-0016-27
Given no row is selected
When  the owner opens the menu of the row "Peeling"
Then  the menu opens, no row is selected and no card opens
```

### Widths

```gherkin
AC-0016-28
Given a screen 50rem wide
When  the owner clicks the row "Peeling"
Then  the view page of "Peeling" opens and no card was shown
```

```gherkin
AC-0016-29
Given a screen narrower than 48rem
When  the owner opens /services
Then  the list of SPEC-0005 R14 shows, with no table and no card
```

```gherkin
AC-0016-30
Given the row "Peeling" is selected
When  the screen becomes narrower than 64rem and then wide again
Then  no row is selected and no card is open
```

### States

```gherkin
AC-0016-31
Given the first page of services is loading
When  the owner looks at /services
Then  the table's column names and skeleton rows with copy key services.list.loading show, with no total
```

```gherkin
AC-0016-32
Given a tenant with no services
When  its owner opens /services
Then  the texts with copy keys services.list.empty and services.list.emptyHint show
And   the button with copy key services.list.add opens the [Novo] menu
```

```gherkin
AC-0016-33
Given no service matches the search "xyz"
When  the owner searches for "xyz"
Then  the text with copy key services.list.noResults shows, with no table and no card
```

```gherkin
AC-0016-34
Given the list request fails
When  the owner opens /services
Then  the texts with copy keys services.list.error and services.list.errorHint show, with no total
And   "Tentar novamente" requests the list again
```

```gherkin
AC-0016-35
Given the row "Peeling" is selected and more pages exist
When  the next page fails to load
Then  the loaded rows, the selection and the card stay, with the text with copy key services.list.loadMoreError
```

### API

```gherkin
AC-0016-36
Given tenants "studio-ana" and "studio-bia", each with a service of its own template
When  the owner of "studio-ana" lists services with sort "form"
Then  formCounts has one entry, for the template of "studio-ana", with count 1
```

```gherkin
AC-0016-37
Given the services above and an archived service "Peeling antigo" of template "Estética"
When  the owner lists services with sort "form", status "active" and q "peel"
Then  formCounts has one entry, for template "Estética", with count 1
```

```gherkin
AC-0016-38
Given the services above
When  the owner lists services with sort "name"
Then  the response has no formCounts
```

```gherkin
AC-0016-39
Given "Peeling" is linked to version 1 of "Estética", and version 2, with 6 custom fields, is published
When  the owner lists services
Then  the item "Peeling" has formVersion 1 and customFieldCount 5
```

```gherkin
AC-0016-40
Given "Peeling" has a value for a protected custom field
When  the owner lists services
Then  the response contains neither that value nor the field's label
```

```gherkin
AC-0016-41
Given a request with no valid session
When  it lists services with sort "form"
Then  the response is 401
```

```gherkin
AC-0016-42
Given a service template of tenant "studio-bia" with one active service
When  the owner of "studio-ana" lists services with sort "form" and that template's id as formId
Then  the response is 200 with no services, total 0 and formCounts []
```

## 11. Implementation plan

_Written by `/plan`, 2026-12-11. Approved by the owner, 2026-12-11 (v1.3)._

The table, the card and the base components already exist with their stories (approved by the owner, 2026-12-11). What
is left: the API's three fields and the page that puts the components together. Bracketed route segments (`[lang]`,
`[tenant]`) are written as `*` in the scope block, because the lock reads `[...]` as a character class.

### Approved with the plan

- **P-1. The card at 64rem.** With the sidebar open, a 64rem screen leaves about 48rem for the table and the card. The
  component's 24rem card would leave the name column under 5rem. So, while the area is that narrow: the card is 20rem
  wide, the Duração and Preço columns are tighter, and the selected row's "Abrir página" link shows only its icon (the
  name stays for screen readers). From 80rem up it looks as designed.
- **P-2. Esc.** Esc closes the card wherever focus is, with two exceptions. In an open menu, picker or dialog it
  closes that instead, and the next Esc closes the card. In the search box it is left to the browser, where it may
  clear the text: one press would otherwise clear the search and move focus to the table.

### Scope

```scope
packages/schemas/src/services/responses.ts
apps/api/src/modules/services/domain/service-requests.spec.ts
apps/api/src/modules/services/ports/service.repository.ts
apps/api/src/modules/services/infrastructure/persistence/service.drizzle.repository.ts
apps/api/src/modules/services/queries/list-services/*
apps/api/test/e2e/services-list.e2e-spec.ts
apps/api/test/utils/services-fixtures.ts
docs/architecture/api-convention.md
apps/web/src/app/*/orgs/*/_components/list/use-list-query.ts
apps/web/src/app/*/orgs/*/services/_components/services-list.tsx
apps/web/src/app/*/orgs/*/services/_components/services-wide-list.tsx
apps/web/src/app/*/orgs/*/services/_components/services-toolbar.tsx
apps/web/src/app/*/orgs/*/services/_components/services-pickers.tsx
apps/web/src/app/*/orgs/*/services/_components/services-table.tsx
apps/web/src/app/*/orgs/*/services/_components/services-table.stories.tsx
apps/web/src/app/*/orgs/*/services/_components/service-details-card.tsx
apps/web/src/app/*/orgs/*/services/_components/service-details-card.stories.tsx
apps/web/src/app/*/orgs/*/services/_components/service-fixtures.ts
apps/web/src/app/*/orgs/*/services/_components/service-row-menu.tsx
apps/web/src/app/*/orgs/*/services/_components/service-rows.tsx
apps/web/src/app/*/orgs/*/services/_components/service-badges.tsx
apps/web/src/app/*/orgs/*/services/_components/new-service-menu.tsx
apps/web/src/app/*/orgs/*/services/_components/use-service-list.ts
apps/web/src/app/*/orgs/*/services/_components/use-service-selection.ts
apps/web/tests/services-table.test.tsx
apps/web/tests/services-list.test.tsx
apps/web/tests/services-narrow.test.tsx
apps/web/tests/services-v2-components.test.tsx
apps/web/tests/services-harness.tsx
apps/web/tests/clients-harness.tsx
docs/specs/SPEC-0016-lista-de-servicos-em-tabela.md
```

### Contracts (`packages/schemas/src/services/responses.ts`)

Additive. Consumer: `apps/web` (the BFF route and `lib/api/services.ts` parse with these schemas; neither changes).

- `ServiceSummarySchema` gains `formVersion` (positive int) and `customFieldCount` (int ≥ 0), both required.
- `ServiceListResponseSchema` gains `formCounts`, optional: an array of `{ formId: uuid, count: positive int }`.
- No change to the request, the error keys or the copy: every key of §8 is already in both languages (commit 4a8d918).
- `docs/architecture/api-convention.md`, Pagination: one line saying a list may also carry counts per group when its
  spec asks for them, with the rules of `total` (same filters, same on every page), and `formCounts` as the example.

### Persistence

None. No table, column, index or migration. Rollback loses nothing.

### API

`GET /services`, same path, guards and status codes. ACs 36 to 42.

1. **Port** (`ServiceRepository`): `ServiceListRow` gains `formVersion` and `customFieldCount`. New
   `countByForm(tenantId, filter: ServiceCountFilter)`, which returns `{ formId, count }[]`.
2. **Repository**: `list` also joins `form_versions` (through `form_records.form_version_id`) for the number, and
   counts in a subquery the version's fields whose `system_key` is null. Both filter `tenant_id`, as every join of the
   query does. `countByForm` runs the query of `count` grouped by template, on the shared `filterConditions`, so list,
   total and counts cannot disagree. No field label or value is selected (R6).
3. **Handler**: under sort `form` it calls `countByForm` instead of `count`, sends the result as `formCounts`, and the
   total is the sum of the counts. Under any other sort nothing changes and `formCounts` is left out.

### Web (`apps/web/src/app/[lang]/(private)/orgs/[tenant]/`)

1. **List query** (`_components/list/use-list-query.ts`): a page may carry `formCounts`, and the hook returns the last
   page's, as it does with `total`. The clients list sends none and is unchanged. `use-service-list.ts` passes it on.
2. **Page** (`services-list.tsx`, new `services-wide-list.tsx`): `ServicesList` still picks narrow or wide; the wide
   list moves to its own file. Its sort starts at `form` (R2) and every state is the component's own, so leaving the
   page resets it (§4.1 step 2). Today's 48rem cap on the page's width goes, or the card has no room. Order on the page:
   title with the total, and [Novo]; search, status and pickers; the table with the card beside it; the closing block.
   No total while loading, empty or in error.
3. **Controls** (`services-toolbar.tsx`, `services-pickers.tsx`): rebuilt on `SearchField`, `SegmentedControl` and
   `Picker`, with today's rules: the 2-character hint, the template picker only from two templates, archived ones
   marked. The sorts are `form`, `name`, `-name`, `-updatedAt`, in that order. The shared toolbar and pickers stay for
   clients and the narrow list.
4. **Selection** (new `use-service-selection.ts`): holds the selected id and clears it for good, not just hides it,
   when the search, status, template or sort changes, below 64rem (`useWideScreen`), and when the service is no longer
   among the rows (R8). So changing the sort and back, or "Desfazer", does not open the card again. Esc per P-2;
   closing returns focus to the row's name (§4.2 step 3).
5. **Table and card**: `ServicesTable` gets `groupCounts` only under sort `form` and `onSelect` only from 64rem (R9).
   The card is sticky beside it (R8). `ServicesTable` gains the hook for the focus and P-1's narrow form.
6. **Menu** (new `service-row-menu.tsx`): "Arquivar" or "Reativar", and "Excluir", over the existing
   `useServiceActions`, for the row and the card. Its dialog renders once, in the page.
7. **States**: `ServicesTableSkeleton` while loading; `StateMessage` with the illustrations when there is no service at
   all and on error. `NewServiceMenu` takes an optional label, for "Adicionar serviço". Filtered-empty and no-results
   keep their text. Before the screen's width is known, today's plain skeleton rows stay, so a phone does not flash a
   table.
8. **Removed**: `service-rows.tsx`, and `service-badges.tsx`, which only it used.

### Tests

`E-slist` = `apps/api/test/e2e/services-list.e2e-spec.ts`; `W-stable` = `apps/web/tests/services-table.test.tsx` (new);
`W-slist` = `apps/web/tests/services-list.test.tsx`. Every name starts with its AC.

| AC | Test | Name |
| --- | --- | --- |
| 0016-01 | W-stable | shows the columns, and "1h" and "R$ 150,00" with no initials in the row |
| 0016-02 | W-stable | opens under "Por modelo" with each group before its services |
| 0016-03 | W-stable | a second page of the same template adds no second group row |
| 0016-04 | W-stable | the group shows 60, from the server, with 50 rows loaded |
| 0016-05 | W-stable | under "Nome (A–Z)" shows no group row and a template badge in each row |
| 0016-06 | W-stable | starts again from "Por modelo", with nothing selected, when reopened |
| 0016-07 | W-stable | only the archived service has the "Arquivado" badge under "Todos" |
| 0016-08 | W-stable | a first click selects the row, opens the card and does not navigate |
| 0016-09 | W-stable | the card shows name, template and version, duration, price and 5 more fields |
| 0016-10 | W-stable | the card says nothing about more fields when there are none |
| 0016-11 | W-stable | the card says "Mais 1 campo" for one |
| 0016-12 | W-stable | a click on the selected row opens its page |
| 0016-13 | W-stable | "Abrir página" on the card leads to the page |
| 0016-14 | W-stable | "Editar" on the card leads to the edit page |
| 0016-15 | W-stable | a click on another row moves the selection and the card |
| 0016-16 | W-stable | the close control closes the card and focuses the row's name |
| 0016-17 | W-stable | Esc closes the card and focuses the row's name; not from an open menu, picker or delete dialog, nor from the search box (P-2, four cases) |
| 0016-18 | W-stable | changing search, status, template or sort closes the card, and changing it back does not reopen it (four cases) |
| 0016-19 | W-stable | archiving removes the row and its group, the total becomes 2, the card closes, and "Desfazer" is offered |
| 0016-20 | W-stable | a failed archive shows the error toast and keeps the row |
| 0016-21 | W-stable | a 409 on archive reloads the list and says the status had changed |
| 0016-22 | W-stable | reactivating removes the row from "Arquivados" |
| 0016-23 | W-stable | deleting with the typed name removes the row and stays on the list |
| 0016-24 | W-stable | "Excluir" on a service with history opens no dialog, sends nothing and offers "Arquivar" |
| 0016-25 | W-stable | Enter on the name selects and keeps focus; Enter again opens the page |
| 0016-26 | W-stable | the name is announced as selected and the card is a region with the service's name |
| 0016-27 | W-stable | opening a row's menu selects nothing |
| 0016-28 | W-stable | on an 800 px screen a click on the row opens its page, with no card |
| 0016-29 | W-narrow `apps/web/tests/services-narrow.test.tsx` | shows the narrow list, with no table |
| 0016-30 | W-stable | narrowing below 64rem and widening again leaves nothing selected |
| 0016-31 | W-slist | while loading shows the column names and skeleton rows, with no total |
| 0016-32 | W-slist | with no services shows the text and hint, and "Adicionar serviço" opens the [Novo] menu |
| 0016-33 | W-slist | a search with no result shows the message, with no table or card |
| 0016-34 | W-slist | a failed list shows the text and hint with no total, and "Tentar novamente" asks again |
| 0016-35 | W-stable | a failed next page keeps the rows, the selection and the card |
| 0016-36 | E-slist | formCounts has only the tenant's own template |
| 0016-37 | E-slist | formCounts follows status and search |
| 0016-38 | E-slist | sort "name" has no formCounts |
| 0016-39 | E-slist | a service on an older version keeps that version's number and field count |
| 0016-40 | E-slist | the list carries neither a protected value nor its field's label |
| 0016-41 | E-slist | answers 401 without a session, with sort "form" |
| 0016-42 | E-slist | another tenant's template as filter gives no services, total 0 and formCounts [] |
| 0016-43 | W-stable | with one template chosen its group row still shows, with 2 |

`E-slist` also checks, under the number of the AC it supports: formCounts is the same on the second page (04), and the
total equals the sum of formCounts (37).

Existing tests that change:
- `W-slist`: AC-0005-18 and AC-0005-57 (superseded, replaced by 32 and 01; the "R$ 0,00" and under-an-hour formats
  move to W-stable), AC-0005-13 (the badge no longer precedes a template badge), AC-0005-48 and -49 (same copy, new
  markup), and AC-0005-75 (it counts list items; they are table rows now).
- `apps/api/src/modules/services/domain/service-requests.spec.ts`: AC-0005-111, whose example service needs the two
  new required fields.
- Harness: `services-harness.tsx` gives its services the two new fields, serves `formCounts`, and its `rowOf` also
  finds table rows; `clients-harness.tsx` gains an 800 px screen.
- AC-0005-12's API test stays as it is.

**Deferred checks.** AC-0016-24 with a real linked appointment: SPEC-0014. Until then nothing in the app gives a
service history, and the test uses a service the API reports as having it.

**Checks.** `pnpm lint && pnpm typecheck && pnpm test`, `pnpm --filter api test:e2e`, and
`pnpm --filter web test:storybook`, which neither `pnpm test` nor CI runs.

### Sequence

0. Before the lock: the owner commits the pending files. The page imports the illustrations, and the lock would report
   the rest as out of scope.
1. Contracts, the convention's line, and the fixtures that need the new fields (schemas build). The API does not
   typecheck until step 2.
2. Failing `E-slist` tests, then the API (api and web typecheck).
3. Failing web tests, then the page: list query, controls, table and states; then selection and card; then menus.
4. Removals, stories for P-1, screenshots in both themes at 1440, 1024 and 800 px against the Figma frames (1335:7441,
   1360:11179, 1335:7617, 1335:7728, 1335:7855).

Commits: steps 1 and 2 together as `feat(api): … [SPEC-0016]`, since the contracts alone do not typecheck; steps 3 and
4 as `feat(web): … [SPEC-0016]`.

### Risks

- **P-1's room.** The only layout not drawn in Figma. Check first in step 4, with the table and card stories in a
  48rem frame.
- **Deploy order.** The web refuses a list without the new fields, so the API must be live first. Both ship from the
  same tag today; if that changes, deploy the API first.
- **Cost of `formCounts`.** One grouped count per request under sort `form`, which the narrow list also uses. Today's
  count is skipped when the first page holds everything; this one is not. It reads the same rows as that count.
- **Illustration credit.** The two drawings are from Streamline's free set, which asks for a credit (streamlinehq.com).
  Where it goes is the owner's call, before release; it does not hold this plan.

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-11 | Draft |
| 0.2 | 2026-12-11 | Owner accepted the proposed answers to §9 Q1–Q7; the rules they support are no longer assumptions. Q8 is confirmed at approval |
| 0.3 | 2026-12-11 | Spec review (2026-12-11), required changes 1–4: the SPEC-0005 and SPEC-0006 rules and criteria this spec replaces are all listed; `formCounts` is `[]` when nothing matches (AC-0016-42 added); AC-0016-37 names its archived service and filters by status; the group row of a single chosen template moved from §9 Q8 to R3 (AC-0016-43 added). Q8 still waits for the owner |
| 1.0 | 2026-12-11 | Approved by Joao Izidoro, 2026-12-11, after the spec review and its re-check (both 2026-12-11), confirming §9 Q8 and the new `formCounts` field of the list response (§7). The review's non-blocking items stay follow-ups |
| 1.1 | 2026-12-11 | Implementation plan written (§11); waiting for the owner's approval |
| 1.2 | 2026-12-11 | Plan review (2026-12-11): the required change (the API test AC-0005-111 joins the scope and the changed tests) and all its notes applied. Nothing outside §11 changed |
| 1.3 | 2026-12-11 | Plan approved by Joao Izidoro, 2026-12-11, after the plan review and its re-check (both 2026-12-11), with P-1 and P-2. R8 gains P-2's exceptions |
| 1.4 | 2026-12-11 | Implementation built: the 43 criteria have passing tests and the review passed with nothing blocking (2026-12-11). AC-0016-24 with a real linked appointment stays deferred to SPEC-0014. Not yet `Implemented`: waiting for the owner to accept the page on a running system |
| 1.5 | 2026-12-11 | Status Implemented: Joao Izidoro accepts the page on a running system, 2026-12-11. Deferred: AC-0016-24 with a real linked appointment, to SPEC-0014 |
