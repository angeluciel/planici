---
id: SPEC-0016
title: Lista de serviços em tabela
status: Draft # Draft | Review | Approved | Implemented | Superseded
plan_status: Draft # Draft | Approved
version: 0.3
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
  a single template chosen in the filter, its group row still shows (`assumption`, §9 Q8). Under any other sort there
  are no group rows, and each row shows its template badge after the name. (owner design; owner decision, 2026-12-11,
  §9 Q2 and Q4)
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
  It stays in view while the list scrolls, and loading more rows keeps it. (`assumption`, §9 Q8)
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
| 8 | Details the design leaves open, filled in here: when the card closes and that it stays in view (R8); focus returns to the row (§4.2 step 3); a single chosen template still shows its group row (R3); the list returns to "Por modelo" on each visit (§4.1 step 2). | **Waiting for the owner.** | Approval |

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

Written by `/plan` after the spec is Approved. Empty until then.

```scope
```

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-11 | Draft |
| 0.2 | 2026-12-11 | Owner accepted the proposed answers to §9 Q1–Q7; the rules they support are no longer assumptions. Q8 is confirmed at approval |
| 0.3 | 2026-12-11 | Spec review (2026-12-11), required changes 1–4: the SPEC-0005 and SPEC-0006 rules and criteria this spec replaces are all listed; `formCounts` is `[]` when nothing matches (AC-0016-42 added); AC-0016-37 names its archived service and filters by status; the group row of a single chosen template moved from §9 Q8 to R3 (AC-0016-43 added). Q8 still waits for the owner |
