---
id: SPEC-0018
title: Lista de clientes em tabela
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.6
owner: Joao Izidoro
satisfies: [RF-08, RF-09, RN-02, RN-05, RN-24, RN-25, RNF-16, RNF-18]
depends_on: [SPEC-0003, SPEC-0004, SPEC-0006, SPEC-0016, SPEC-0017]
phase: MVP
ticket: -
---

# SPEC-0018 — Lista de clientes em tabela

## 1. Purpose

On wide screens, `/clients` shows each client as a full-width row with initials, and opening a client leaves the
list. The owner's redesign (Figma, "clients flow", December 2026) turns it into a table, where the first click on a
row shows the client's main data beside the list, as SPEC-0016 did for services. The professional can check a client's
contact data without losing their place in the list. This addresses RF-09 ("O profissional pode buscar clientes por
nome, e-mail ou telefone, filtrar por status e por modelo, ordenar por nome ou pela última atualização e ver quantos
clientes foram encontrados", RFC §2, UC-10) and, for the actions in each row, RF-08 ("Editar, inativar e excluir
cliente").

The client's own pages (new, details, edit) are already in SPEC-0017.

## 2. Scope

**In scope** (wide screens of `/clients` only)
- The table: columns and row content.
- Selecting a row, and the details card beside the table.
- An actions menu on each row and on the card.
- New empty and error states.
- Additive fields in the list response (§7).

**Out of scope**
- Narrow screens. They keep the cards of SPEC-0006 §4.6, as SPEC-0016 kept them for services (§9 Q8).
- The new, details and edit pages, and their delete dialog (Figma frame "clients/delete"): SPEC-0017.
- The frames "clients (view only)" and "clients (long name)" (section "permissions + long names"). Members and their
  permissions are post-MVP (SPEC-0004 §5), and the long name drawn there is the organization's, in the header
  (SPEC-0008) (§9 Q9).
- Grouping rows by template and a "Por modelo" sort (§9 Q2).
- Look only, with no change of behavior: the status filter drawn as three visible choices, the sort control without
  its "Ordenar por" label, the total beside the title, row colors.
- Choosing the columns, sorting by a column header, selecting several rows.

**Dependencies and amendments**
- SPEC-0003, SPEC-0004, SPEC-0006, SPEC-0016 and SPEC-0017 are implemented or approved. On approval, this spec amends,
  for clients on wide screens:
  - SPEC-0006 R6 and §4.1 step 2: the row's content (R1 here). AC-0006-08 is superseded by AC-0018-01, AC-0006-09
    by AC-0018-02, and AC-0006-66 (the "Inativo" badge just before the template badge on a wide row) by AC-0018-04.
    Narrow-screen cards (AC-0006-59, AC-0006-67) are unchanged.
  - SPEC-0006 §9 Q24 ("no phone line"): on wide screens a missing phone shows "—" (R1 here, §9 Q3).
  - SPEC-0004 §4.1 step 7: selecting a row (R4 here).
  - SPEC-0004 §4.4 and §4.5: inactivate, reactivate and delete are also offered from wide rows and the card (R7 here).
  - SPEC-0004 §7 and SPEC-0006 §7, "ClientSummary": the list item (§7 here).
  - SPEC-0004 §8 and SPEC-0006 §8: the rows "loading", "empty (no clients at all)", "error" and "success, wide screen"
    (§8 here). AC-0004-18 is superseded by AC-0018-34. AC-0004-19 still holds; AC-0018-36 adds the hint.
- On narrow screens those rules and criteria stay as they are.
- Each amended place gets the note "amended by SPEC-0018", a version bump and a changelog line.

## 3. Domain rules

- **R1.** **Table.** On wide screens (SPEC-0006 R10) the list is a table with the columns Cliente, E-mail, Telefone
  and Modelo (§9 Q1), and an actions menu at the end of each row. A client without a phone shows "—" in the Telefone
  column (§9 Q3). An inactive client carries the "Inativo" badge after its name (§9 Q6). Initials and the template
  badge are no longer shown. Custom-field values never appear (SPEC-0003 R9). While the details card is open and the
  list beside it is narrow (about a 64rem screen with the sidebar open), the Modelo column is hidden; the card shows the
  template. (RF-09; owner design; owner decision 2026-12-12, §11 P-4)
- **R2.** **Sorts and filters unchanged.** The search, the status filter, the template filter and the three sorts of
  SPEC-0006 (§4.2, §4.4) stay, with "Nome (A–Z)" as the default. There are no group rows. (owner design; §9 Q2)
- **R3.** **Total and end of list unchanged.** The total (SPEC-0006 §4.3), infinite scroll and the closing block
  (SPEC-0006 §4.5) work as today, below the table.
- **R4.** **Selection.** The first click on a row selects it and opens the details card. It does not leave the list.
  A click on the selected row opens the client's view page. At most one row is selected. The selected row shows an
  "Abrir página" link. Opening a row's menu does not select it. (owner design; as SPEC-0016 R4)
- **R5.** **Details card.** The card shows the client's name, its template's name and linked version ("Anamnese ·
  Versão 2"), the e-mail, the phone ("—" when there is none, §9 Q3), the "Inativo" badge when inactive, and "Mais N
  campos na página do cliente", where N is the number of custom fields in the client's linked version. With N = 0
  that line is not shown. It offers "Abrir página", "Editar", an actions menu (R7) and a close control. (owner design)
- **R6.** **No custom values.** Neither the table nor the card shows or requests a custom-field value, protected or
  not, nor a custom field's label. (SPEC-0003 R9)
- **R7.** **Row and card actions.** The menu offers "Inativar" and "Excluir" for an active client, "Reativar" and
  "Excluir" for an inactive one. They work as on the client's page (SPEC-0004 §4.4 and §4.5): inactivating asks for
  confirmation and has no "Desfazer"; reactivating needs no confirmation; deleting asks for the typed name (RN-25,
  SPEC-0004 R8). For a client with linked history, "Excluir" shows disabled, described by the hint "Clientes com
  histórico não podem ser excluídos" (RN-05, RN-24, SPEC-0017 R4). (§9 Q4)
- **R8.** **Closing the card.** The card closes, and no row stays selected, when the professional closes it or
  presses Esc, when the search, a filter, the sort or the layout changes (SPEC-0006 R8), or when its client leaves the
  list. Esc does not close it from the search box, nor from an open menu, picker or dialog, which it closes instead.
  The card stays in view while the list scrolls, and loading more rows keeps it. (as SPEC-0016 R8; §9 Q10)
- **R9.** **Where the card fits.** The card needs a viewport at least 64rem wide (RNF-16, breakpoint `lg`). Between
  48rem and 64rem the table shows with no selection and no card, and a click on a row opens the view page. (RNF-16;
  as SPEC-0016 R9)
- **R10.** **Keyboard and assistive technology.** The table is exposed as a table with named columns. Each row's name
  is a control: the first activation selects, the second opens the page. Its selected state is announced, focus stays
  on it, and the card is a region named after the client. The selected row's "Abrir página" link is the next stop
  after the name. A "—" for a missing phone is announced as "Sem telefone". (RNF-18; as SPEC-0016 R10; §9 Q3)

## 4. Behavior

### 4.1 Opening the list
1. The professional opens `/clients` on a wide screen. The list shows active clients sorted by "Nome (A–Z)", in the
   table of R1. The total and the search, status, template and sort controls work as today (R2, R3).
2. Leaving and reopening `/clients` starts again from "Nome (A–Z)", "Ativos" and "Todos os modelos", with no row
   selected (SPEC-0006 §9 Q8).

### 4.2 Looking at a client
1. A click on a row selects it and opens the card (R4, R5). A click on another row moves the selection, and the card
   shows that client.
2. A click on the selected row, or "Abrir página" on the row or the card, opens the view page. "Editar" opens the
   edit page.
3. Closing the card by its control or with Esc removes the selection and puts focus on the row's name.

### 4.3 Acting on a client
1. From the row's or the card's menu (R7), "Inativar" opens the confirmation of SPEC-0004 §4.4 step 1. On confirm,
   the client becomes inactive and the toast "Cliente inativado" shows. Cancelling sends nothing.
2. "Reativar" makes the client active at once, with the toast "Cliente reativado".
3. "Excluir" opens the typed-name dialog of SPEC-0004 §4.5 step 2. After a successful delete the professional stays
   on the list, with the toast "Cliente excluído".
4. When the client no longer matches the status filter, or was deleted, its row leaves the list, the total goes down
   by one, and the card closes if it was showing that client.
5. When the client still matches the status filter after inactivating or reactivating (under "Todos"), its row stays
   and the total does not change. The row's "Inativo" badge appears or disappears, its menu switches between
   "Inativar" and "Reativar", and an open card showing that client stays open with the new status.
6. Failures follow SPEC-0004: a failed inactivate, reactivate or delete shows its error toast and keeps the row and
   its status. A 409 `client.status-unchanged` reloads the list with the toast "O status deste cliente já foi
   alterado.". A 409 `client.has-history` on delete closes the dialog, reloads the list, where the row's "Excluir" is
   now disabled (R7), and shows the toast with the hint of R7 (§9 Q13).

## 5. Permissions and tenant isolation

Unchanged from SPEC-0004 §5 and SPEC-0006 §5. The new response fields follow the list's rule: they describe only the
tenant's own clients and templates.

| Action | Unauthenticated | Member | Owner | Other tenant |
| --- | --- | --- | --- | --- |
| List clients, with the fields of §7 | 401 | — (post-MVP) | 200, own tenant only | 404 `tenant.not-found` |
| Inactivate / reactivate / delete from the list | 401 | — | as SPEC-0004 §5 | 404 `client.not-found` |

## 6. Errors

No new error. The list errors of SPEC-0004 §6 and SPEC-0006 §6 apply, and the actions of R7 return those of
SPEC-0004 §6 (`client.status-unchanged`, `client.has-history`, `deleteConfirmation.required`, `client.not-found`).

## 7. Contract impact

Additive, non-breaking. Consumer: `apps/web`. Decided in §9 Q5:

- **ClientSummary** (list item) adds:
  - `formVersion` (int): the template version the client is linked to;
  - `customFieldCount` (int, 0 or more): how many fields of that version are not client system fields. It is a count
    only; no field label or value is sent (R6);
  - `hasHistory` (bool): the value the single-client response already carries (SPEC-0004 §7), so the menu can
    disable "Excluir" (R7).
- The list request and the rest of the list response are unchanged.

## 8. UI states

Wide screens. Rows of SPEC-0004 §8 and SPEC-0006 §8 not listed here are unchanged.

| Screen | State | Behavior | Copy key |
| --- | --- | --- | --- |
| `/clients` | loading | Table header and skeleton rows; no total | `clients.list.loading` |
| `/clients` | success | Table with columns (R1); total above | `clients.list.column.name`, `.email`, `.phone`, `.form`, `.actions` |
| `/clients` | no phone | "—" in the Telefone column and in the card, announced "Sem telefone" | `clients.list.noPhone` |
| `/clients` | inactive client | "Inativo" badge after the name | `clients.list.inactiveBadge` (existing) |
| `/clients` | empty (no clients at all) | Decorative illustration, "Nenhum cliente cadastrado.", "Cadastre seus clientes aqui para saber quem tem horário e quando." and "Adicionar cliente", which opens the [Novo] menu; no total | `clients.list.empty`, `clients.list.emptyHint`, `clients.list.add` |
| `/clients` | empty under the filters, no results | Unchanged; no table header | `clients.list.emptyFilter`, `clients.list.noResults` |
| `/clients` | error | Decorative illustration, "Não foi possível carregar os clientes.", "Verifique sua internet e tente de novo." and "Tentar novamente"; no total | `clients.list.error`, `clients.list.errorHint`, `clients.form.retry` |
| Row | selected | Highlighted, announced as selected, with the "Abrir página" link | `clients.list.openPage` |
| Row, card | actions menu | "Mais ações": "Inativar" or "Reativar", and "Excluir" (disabled with the hint for a client with history) | `clients.actions.*`, `clients.delete.hasHistory` |
| Card | open | Name, template and version, e-mail, phone, number of other fields, actions | `clients.card.version`, `clients.card.moreFields`, `clients.list.openPage`, `clients.form.edit` |
| Card | close control | Named "Fechar detalhes" | `clients.card.close` |

The card has no loading or error state: everything it shows comes with the list (§7). The inactivate confirmation,
delete dialog and toasts reuse the keys of SPEC-0004 §8.

New copy (pt-BR / en-US):
- `clients.list.column.name`: "Cliente" / "Client"; `.email`: "E-mail" / "E-mail"; `.phone`: "Telefone" / "Phone";
  `.form`: "Modelo" / "Template"; `.actions`: "Ações" / "Actions" (announced, not shown)
- `clients.list.noPhone`: "Sem telefone" / "No phone" (announced; "—" is shown)
- `clients.list.emptyHint`: "Cadastre seus clientes aqui para saber quem tem horário e quando." / "Add your clients
  here to know who has an appointment and when." (§9 Q7)
- `clients.list.add`: "Adicionar cliente" / "Add client"
- `clients.list.errorHint`: "Verifique sua internet e tente de novo." / "Check your connection and try again."
- `clients.list.openPage`: "Abrir página" / "Open page"
- `clients.card.version`: "{form} · Versão {version}" / "{form} · Version {version}"
- `clients.card.moreFields`: "{count, plural, one {Mais # campo na página do cliente} other {Mais # campos na página
  do cliente}}" / "{count, plural, one {# more field on the client page} other {# more fields on the client page}}"
- `clients.card.close`: "Fechar detalhes" / "Close details"

Where `clients.actions.*`, `clients.form.edit` or `clients.form.retry` do not exist yet, `/plan` adds them with the
wording of SPEC-0004 ("Inativar", "Reativar", "Excluir", "Mais ações", "Editar", "Tentar novamente").

## 9. Open questions

| # | Question | Answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~The frames disagree on a Modelo column: it is hidden in "clients" and "clients (row selected)" (1378:12863) and shown in "clients (view only)" (1342:11115) and "clients (long name)" (1342:11158). Without it, the table no longer shows a client's template, which SPEC-0006 R6 shows today as a badge.~~ | **Decided (owner, 2026-12-12):** **Show the Modelo column** with the template's name, after Telefone (R1). The card still shows template and version. Alternative: no column, and the template only in the card. | — |
| 2 | ~~Services got "Por modelo" grouping (SPEC-0016 R2, R3). The clients frames show "Nome (A–Z)" and no group rows.~~ | **Decided (owner, 2026-12-12):** **No grouping for clients.** The sorts and default of SPEC-0006 stay (R2). | — |
| 3 | ~~SPEC-0006 §9 Q24 decided "no phone line" because rows had no columns. The table has columns, and the frames show "—" for Lia Prado. The card's Telefone block for a client without a phone is not drawn.~~ | **Decided (owner, 2026-12-12):** **"—" in the column and in the card**, announced "Sem telefone" (R1, R5, R10). AC-0006-09 is superseded. Alternative for the card: leave the Telefone block out. | — |
| 4 | ~~The ⋮ menus on the row and the card are not drawn. Services use archive-with-undo and a toast for history (SPEC-0016 R7); clients confirm before inactivating and disable "Excluir" on their page (SPEC-0004 R8, SPEC-0017 R4).~~ | **Decided (owner, 2026-12-12):** **The client page's actions** (R7): "Inativar" with confirmation, "Reativar", "Excluir" with typed name, disabled with the hint for a client with history. | — |
| 5 | ~~The card shows "Ficha Anamnese · Versão 2" and "Mais 9 campos", and R7 needs to know whether "Excluir" is allowed. The list carries none of these today.~~ | **Decided (owner, 2026-12-12):** **The list sends `formVersion`, `customFieldCount` and `hasHistory`** (§7), as SPEC-0016 §9 Q1 decided for services: the card opens at once and no protected value is loaded to preview a client. Rejected: reading the whole client on each click. | — |
| 6 | Where does the "Inativo" badge go now that there are no initials or template badge? Not drawn. | **After the name**, as "Arquivado" for services (SPEC-0016 R1). | No |
| 7 | ~~Copy of the empty state. The frame says "Nenhum cliente cadastrado" (no period); the existing key says "Nenhum cliente cadastrado.". The hint is new.~~ | **Decided (owner, 2026-12-12):** **Keep the existing heading**; add the frame's hint "Cadastre seus clientes aqui para saber quem tem horário e quando." / "Add your clients here to know who has an appointment and when.". | — |
| 8 | The mobile page has its own "clients flow" (section 1221:2279). This draft did not compare it with SPEC-0006 §4.6. | **Narrow screens keep SPEC-0006 §4.6**, as SPEC-0016 did for services. Any visual change from the mobile frames goes in its own spec. | No |
| 9 | "clients (view only)" shows a "Somente visualização" label and no [Novo] or menus; "clients (long name)" shows a long organization name. | **Out of scope**: members are post-MVP (SPEC-0004 §5), and the header is SPEC-0008. | No |
| 10 | ~~Details the design leaves open, filled in by analogy with SPEC-0016: when the card closes and that it stays in view (R8, including SPEC-0016 P-2 for Esc); focus returns to the row (§4.2 step 3); 48–64rem has no card (R9); the list returns to "Nome (A–Z)" on each visit (§4.1 step 2).~~ | **Decided (owner, 2026-12-12):** **As written.** The plan may reuse SPEC-0016 P-1 (narrower card at 64rem with the sidebar open). | — |
| 11 | Inactivating from the list: undo like services, or confirmation like the client's page? | **Confirmation, no "Desfazer"** (SPEC-0004 §4.4, R7 here). | No (follows Q4) |
| 12 | The frame "clients (loading)" (1334:6816) was not inspected in detail for this draft. | **Header and skeleton rows, no total**, as SPEC-0016's loading state. To be checked against the frame in `/plan`. | No |
| 13 | ~~A delete refused with 409 `client.has-history` from the list: what does the professional see? SPEC-0004 §4.5 step 4 describes the client's page only.~~ | **Decided (owner, 2026-12-12):** **The dialog closes, the list reloads, the row's "Excluir" is disabled, and a toast shows the hint** `clients.delete.hasHistory` (§4.3 step 6). | — |
| 14 | Nothing in the app creates linked history yet (appointments are SPEC-0014, a Draft). AC-0018-26, -27 and -41 need a client with history. | **Test them with a client the API reports as having history**, and defer the check with a real appointment to SPEC-0014, as SPEC-0016 did for AC-0016-24. | No |

## 10. Acceptance criteria

Unless stated otherwise: the owner of tenant "studio-ana", on a screen at least 64rem wide, with active clients "Ana
Souza" (ana@example.com, "(11) 98765-4321") and "Carla Dias" (carla@example.com, "(11) 91234-5678") of template
"Anamnese", linked to its version 2, which has 9 custom fields, and "Bruno Lima" (bruno@example.com, no phone) of
template "Cliente", whose version 1 has no custom fields. None of them has linked history.

### Table

```gherkin
AC-0018-01
Given the clients above
When  the owner opens /clients
Then  a table has the columns Cliente, E-mail, Telefone and Modelo
And   the row "Ana Souza" shows "ana@example.com", "(11) 98765-4321" and "Anamnese", and no initials
```

```gherkin
AC-0018-02
Given the clients above
When  the owner opens /clients
Then  the Telefone cell of "Bruno Lima" shows "—", announced with copy key clients.list.noPhone
```

```gherkin
AC-0018-03
Given the clients above
When  the owner opens /clients
Then  the rows appear in the order "Ana Souza", "Bruno Lima", "Carla Dias", with no group rows
And   the sort control shows "Nome (A–Z)"
```

```gherkin
AC-0018-04
Given an inactive client "Lia Prado"
When  the owner chooses the status "Todos"
Then  the row "Lia Prado" shows the badge with copy key clients.list.inactiveBadge after its name, and the other rows do not
```

```gherkin
AC-0018-05
Given the owner chose the sort "Nome (Z–A)" and the status "Todos" on /clients
When  they leave and reopen /clients
Then  the sort control shows "Nome (A–Z)", the status is "Ativos" and no row is selected
```

### Selection and card

```gherkin
AC-0018-06
Given no row is selected
When  the owner clicks the row "Ana Souza"
Then  the row is marked as selected with a link with copy key clients.list.openPage
And   the details card opens and the browser stays on /clients
```

```gherkin
AC-0018-07
Given no row is selected
When  the owner clicks the row "Ana Souza"
Then  the card shows "Ana Souza", "Anamnese · Versão 2", "ana@example.com", "(11) 98765-4321" and "Mais 9 campos na página do cliente"
```

```gherkin
AC-0018-08
Given no row is selected
When  the owner clicks the row "Bruno Lima"
Then  the card shows "—" as the phone and no text with copy key clients.card.moreFields
```

```gherkin
AC-0018-09
Given a client whose linked version has exactly 1 custom field
When  the owner selects its row
Then  the card shows "Mais 1 campo na página do cliente"
```

```gherkin
AC-0018-10
Given the row "Ana Souza" is selected
When  the owner clicks it again
Then  the view page of "Ana Souza" opens
```

```gherkin
AC-0018-11
Given the row "Ana Souza" is selected
When  the owner presses "Abrir página" on the card
Then  the view page of "Ana Souza" opens
```

```gherkin
AC-0018-12
Given the row "Ana Souza" is selected
When  the owner presses "Editar" on the card
Then  the edit page of "Ana Souza" opens
```

```gherkin
AC-0018-13
Given the row "Ana Souza" is selected
When  the owner clicks the row "Carla Dias"
Then  only "Carla Dias" is marked as selected and the card shows "Carla Dias"
```

```gherkin
AC-0018-14
Given the row "Ana Souza" is selected
When  the owner presses the control with copy key clients.card.close
Then  the card closes, no row is selected and focus is on the name "Ana Souza"
```

```gherkin
AC-0018-15
Given the row "Ana Souza" is selected
When  the owner presses Esc
Then  the card closes, no row is selected and focus is on the name "Ana Souza"
```

```gherkin
AC-0018-16
Given the row "Ana Souza" is selected
When  the owner changes the search, the status, the template or the sort
Then  the card closes and no row is selected
```

```gherkin
AC-0018-17
Given an inactive client "Lia Prado" under the status "Todos"
When  the owner selects its row
Then  the card shows the badge with copy key clients.list.inactiveBadge
```

### Actions

```gherkin
AC-0018-18
Given the row "Ana Souza" and an inactive client "Lia Prado" under the status "Todos"
When  the owner opens each row's menu
Then  the menu of "Ana Souza" offers "Inativar" and "Excluir"
And   the menu of "Lia Prado" offers "Reativar" and "Excluir"
```

```gherkin
AC-0018-19
Given the row "Ana Souza" is selected under the status "Ativos"
When  the owner chooses "Inativar" in its menu
Then  the confirmation with copy key clients.inactivate.confirm opens and no request is sent yet
```

```gherkin
AC-0018-20
Given the inactivate confirmation for "Ana Souza" is open and the row is selected
When  the owner confirms and the request succeeds
Then  the row leaves the list, the total goes from 3 to 2 and the card closes
And   the toast with copy key clients.toast.inactivated shows, with no "Desfazer"
```

```gherkin
AC-0018-21
Given the inactivate confirmation for "Ana Souza" is open
When  the owner cancels it
Then  no request is sent and the row stays active
```

```gherkin
AC-0018-22
Given the row "Ana Souza"
When  the owner confirms "Inativar" from its menu and the response is 500
Then  the toast with copy key clients.inactivate.error shows and the row stays
```

```gherkin
AC-0018-23
Given the row "Ana Souza", whose client was inactivated in another window
When  the owner confirms "Inativar" from its menu
Then  the list reloads and the toast with copy key clients.status.unchanged shows
```

```gherkin
AC-0018-24
Given an inactive client "Lia Prado" under the status "Inativos"
When  the owner chooses "Reativar" in its menu and the request succeeds
Then  no confirmation opens, the row leaves the list and the toast with copy key clients.toast.reactivated shows
```

```gherkin
AC-0018-25
Given the owner chose "Excluir" in the menu of "Ana Souza"
When  they type "Ana Souza", confirm and the request succeeds
Then  the row leaves the list, the browser stays on /clients and the toast with copy key clients.toast.deleted shows
```

```gherkin
AC-0018-26
Given a client "Marina Alves" with linked history
When  the owner opens its row's menu
Then  "Excluir" is disabled and described by the text with copy key clients.delete.hasHistory
And   choosing it opens no dialog and sends no request
```

```gherkin
AC-0018-27
Given the delete dialog for "Ana Souza" is open, and the client gained linked history since the list loaded
When  the owner types "Ana Souza" and confirms, and the response is 409 client.has-history
Then  the dialog closes, the list reloads, the row's "Excluir" is disabled
And   the toast with copy key clients.delete.hasHistory shows
```

```gherkin
AC-0018-28
Given no row is selected
When  the owner opens the menu of the row "Ana Souza"
Then  the menu opens, no row is selected and no card opens
```

```gherkin
AC-0018-45
Given the row "Ana Souza" is selected under the status "Todos"
When  the owner confirms "Inativar" from its menu and the request succeeds
Then  the row stays, and the row and the card show the badge with copy key clients.list.inactiveBadge
And   the row's menu offers "Reativar" and no "Inativar", and the total stays 3
```

```gherkin
AC-0018-46
Given the row "Ana Souza" is selected
When  the owner opens the card's menu "Mais ações"
Then  it offers "Inativar" and "Excluir", the same items as the row's menu
```

```gherkin
AC-0018-47
Given the row "Ana Souza" is selected and the owner chose "Excluir" in the card's menu
When  they type "Ana Souza", confirm and the request succeeds
Then  the card closes, the row leaves the list, the browser stays on /clients
And   the toast with copy key clients.toast.deleted shows
```

```gherkin
AC-0018-48
Given an inactive client "Lia Prado" under the status "Inativos"
When  the owner chooses "Reativar" in its menu and the response is 500
Then  the toast with copy key clients.reactivate.error shows, and the row stays, still inactive
```

```gherkin
AC-0018-49
Given the owner chose "Excluir" in the menu of "Ana Souza"
When  they type "Ana Souza", confirm and the response is 500
Then  the toast with copy key clients.delete.error shows, and the client and its row are kept
```

### Keyboard and assistive technology

```gherkin
AC-0018-29
Given focus on the name "Ana Souza" of an unselected row
When  the owner presses Enter twice
Then  the first press opens the card with focus still on the name, and the second opens the view page
```

```gherkin
AC-0018-30
Given the row "Ana Souza" is selected
When  a screen reader reads the page
Then  the name "Ana Souza" is announced as selected and the card is a region named "Ana Souza"
```

### Widths

```gherkin
AC-0018-31
Given a screen 50rem wide
When  the owner clicks the row "Ana Souza"
Then  the view page of "Ana Souza" opens and no card was shown
```

```gherkin
AC-0018-32
Given a screen narrower than 48rem
When  the owner opens /clients
Then  the cards of SPEC-0006 §4.6 show, with no table and no details card
```

```gherkin
AC-0018-33
Given the row "Ana Souza" is selected
When  the screen becomes narrower than 64rem and then wide again
Then  no row is selected and no card is open
```

### States

```gherkin
AC-0018-34
Given a tenant with no clients
When  its owner opens /clients
Then  the texts with copy keys clients.list.empty and clients.list.emptyHint show, with no total
And   the button with copy key clients.list.add opens the [Novo] menu
```

```gherkin
AC-0018-35
Given the first page of clients is loading
When  the owner looks at /clients
Then  the table's column names and skeleton rows with copy key clients.list.loading show, with no total
```

```gherkin
AC-0018-36
Given the list request fails
When  the owner opens /clients
Then  the texts with copy keys clients.list.error and clients.list.errorHint show, with no total
And   "Tentar novamente" requests the list again
```

```gherkin
AC-0018-37
Given no client matches the search "xyz"
When  the owner searches for "xyz"
Then  the text with copy key clients.list.noResults shows, with no table and no card
```

```gherkin
AC-0018-38
Given the row "Ana Souza" is selected and more pages exist
When  the next page fails to load
Then  the loaded rows, the selection and the card stay, with the text with copy key clients.list.loadMoreError
```

```gherkin
AC-0018-39
Given the clients above, all on one page
When  the owner opens /clients
Then  the closing block with copy key clients.list.end shows below the table
```

### API

```gherkin
AC-0018-40
Given "Ana Souza" is linked to version 2 of "Anamnese", and version 3, with 10 custom fields, is published
When  the owner lists clients
Then  the item "Ana Souza" has formVersion 2 and customFieldCount 9
```

```gherkin
AC-0018-41
Given "Bruno Lima" has no linked history and "Marina Alves" has
When  the owner lists clients with status "all"
Then  the item "Bruno Lima" has hasHistory false and the item "Marina Alves" has hasHistory true
```

```gherkin
AC-0018-42
Given "Ana Souza" has a value for a protected custom field
When  the owner lists clients
Then  the response contains neither that value nor the field's label
```

```gherkin
AC-0018-43
Given a request with no valid session
When  it lists clients
Then  the response is 401
```

```gherkin
AC-0018-44
Given tenant "studio-bia" with a client of its own template, which has 4 custom fields
When  the owner of "studio-ana" lists clients
Then  the response lists none of the clients of "studio-bia"
And   each item's formVersion and customFieldCount describe a template of "studio-ana"
```

## 11. Implementation plan

_Written by `/plan`, 2026-12-12. Approved by the owner, 2026-12-12 (v1.3)._

The services table of SPEC-0016 is the model. What is new: three fields in the client list response, a clients table
and card, the list's actions menu, and the page that puts them together. Bracketed route segments (`[lang]`,
`[tenant]`) are written as `*` in the scope block, because the lock reads `[...]` as a character class.

### Decisions this plan makes

- **P-1. Copy, do not generalize, the services table.** `ServicesTable` is built around its columns and its group
  rows. The clients table gets its own component with the same row, selection and container-width behavior
  (SPEC-0016 §11 P-1: below a 60rem container the columns tighten and "Abrir página" shows only its icon). Making one
  generic table would change a page that was just accepted. The duplication is a follow-up, not part of this plan.
- **P-2. One selection hook for both lists.** `useServiceSelection` is already generic. It moves to
  `_components/list/use-row-selection.ts`, and the services list imports it from there. Behavior unchanged; the
  services tests guard it.
- **P-3. One set of client actions for the page and the list.** The dialogs and requests in `client-actions.tsx`
  (the client's page) move to a hook, `use-client-actions.tsx`, which the page and the list both use. The page keeps
  its behavior (its tests in `clients-view.test.tsx` stay green); the list passes its own reaction to success and to
  409 (§4.3).
- **P-4. Columns at 64rem.** Four text columns, a menu column and a 20rem card leave little room with the sidebar
  open. Below a 60rem container (the list and the card together) the columns tighten, and while the card is open the
  Modelo column is hidden. Checked in the table story beside the card: with Modelo kept and truncated, e-mails showed
  about ten characters and the "Inativo" badge was cut off, so the owner chose to hide Modelo there (2026-12-12; R1).
  With no card open Modelo always shows; at 1440 px the list and card together are about 72rem and keep it.
- **P-5. The telescope drawing.** `public/illustrations/telescope.svg` is not drawn in `currentColor` and has no
  `#art` element, which `Illustration` needs. It is converted as `rocket.svg` was, and gets its size (201 × 209) in
  `Illustration`.
- **P-6. Amendment notes.** SPEC-0004 and SPEC-0006 get the "amended by SPEC-0018" notes, version bumps and changelog
  lines that §2 lists, in the same commit as the web change.
- **P-7. Loading frame checked (§9 Q12).** Frame 1334:6816 ("clients (loading)") was compared on 2026-12-12: the
  title with no total, the search, status, Modelo and sort controls in place, the table header with Cliente, E-mail,
  Telefone and Modelo, and 8 skeleton rows with one bar per column and an empty menu cell. It agrees with AC-0018-35
  and R1 (it also draws the Modelo column, as Q1 decided). `ClientsTableSkeleton` follows it: 8 rows, bars of
  varying width in the name cell, fixed widths in the others. No spec change.

### Scope

```scope
packages/schemas/src/clients/responses.ts
apps/api/src/modules/clients/ports/client.repository.ts
apps/api/src/modules/clients/ports/client-history.reader.ts
apps/api/src/modules/clients/infrastructure/zero-client-history.reader.ts
apps/api/src/modules/clients/infrastructure/persistence/client.drizzle.repository.ts
apps/api/src/modules/clients/queries/list-clients/*
apps/api/test/e2e/clients-list.e2e-spec.ts
apps/api/test/e2e/clients-lifecycle.e2e-spec.ts
apps/api/test/utils/clients-fixtures.ts
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
apps/web/public/illustrations/telescope.svg
apps/web/src/components/ui/illustration.tsx
apps/web/src/app/*/orgs/*/_components/list/use-row-selection.ts
apps/web/src/app/*/orgs/*/services/_components/use-service-selection.ts
apps/web/src/app/*/orgs/*/services/_components/services-wide-list.tsx
apps/web/src/app/*/orgs/*/clients/_components/*
apps/web/tests/clients-table.test.tsx
apps/web/tests/clients-list.test.tsx
apps/web/tests/clients-view.test.tsx
apps/web/tests/clients-harness.tsx
docs/specs/SPEC-0004-clientes.md
docs/specs/SPEC-0006-lista-de-clientes.md
docs/specs/SPEC-0018-lista-de-clientes-em-tabela.md
```

### Contracts (`packages/schemas/src/clients/responses.ts`)

Additive. Consumer: `apps/web` (the BFF route `app/api/clients/route.ts` and `lib/api/clients.ts` parse with these
schemas; neither changes).

- `ClientSummarySchema` gains `formVersion` (positive int), `customFieldCount` (int ≥ 0) and `hasHistory` (boolean),
  all required, as `ServiceSummarySchema` has them.
- No change to the request, the list response's other fields or the error keys.
- i18n (`packages/i18n/messages/*.json`), new keys of §8 in both languages: `clients.list.column.{name,email,phone,
  form,actions}`, `clients.list.noPhone`, `clients.list.emptyHint`, `clients.list.add`, `clients.list.errorHint`,
  `clients.list.openPage`, `clients.card.{version,moreFields,close}`, and `clients.actions.{inactivate,reactivate,
  delete}` for the menu items. `clients.actions.menu`, `clients.form.edit`, `clients.form.retry` and every key of the
  dialogs and toasts already exist.

### Persistence

None. No table, column, index or migration. Rollback loses nothing.

### API

`GET /clients`, same path, guards and status codes. ACs 40 to 44.

1. **Port** (`ClientRepository`): `ClientListRow` gains `formVersion` and `customFieldCount`.
   `ClientHistoryReader` gains `withHistory(tenantId, clientIds): Promise<Set<string>>`, one call per page, as
   `ServiceHistoryReader.withHistory`. The zero adapter returns an empty set.
2. **Repository** (`list`): also joins `form_versions` through `form_records.form_version_id` for the number, and
   counts in a subquery the version's fields whose `system_key` is null, as the services repository does. Every join
   filters `tenant_id`. No field label or value is selected (R6). `count` is unchanged.
3. **Handler** (`list-clients.handler.ts`): maps the two new row fields and sets `hasHistory` from one
   `withHistory` call on the page's ids.
4. **Test fake** (`clients-fixtures.ts`, `FakeClientHistory`): gains `withHistory` over its set.

### Web (`apps/web/src/app/[lang]/(private)/orgs/[tenant]/`)

1. **Page split** (`clients/_components/clients-list.tsx`): it only picks the layout, as `services-list.tsx` does.
   The narrow list moves to `clients-narrow-list.tsx` with today's cards, toolbar and behavior (§9 Q8). The wide list
   is the new `clients-wide-list.tsx`. Its 48rem width cap goes, or the card has no room.
2. **Wide list** (`clients-wide-list.tsx`): the order and states of `services-wide-list.tsx`: title with the total
   and [Novo]; search, status and pickers; the table with the card beside it; the closing block (R3). Sort starts at
   `name` with no group rows (R2). Every state is the component's own, so leaving the page resets it (§4.1 step 2).
   The Modelo picker keeps SPEC-0006's rules (only from two client templates; archived marked; hidden while loading
   or on error).
3. **Controls**: `clients-toolbar.tsx` and `clients-pickers.tsx` are rebuilt on `SearchField`, `SegmentedControl`
   and `Picker`, as the services ones, with today's 2-character hint and the three sorts. The narrow list renders the
   shared `ListToolbar` directly, so it does not change.
4. **Table** (new `clients-table.tsx`, with `ClientsTableSkeleton`): columns Cliente, E-mail, Telefone (masked with
   `maskPhone`, or "—" with `clients.list.noPhone` for screen readers), Modelo, and the menu (R1). "Inativo" after the
   name. Selection, "Abrir página", the name as the keyboard's control and row clicks work as `ServicesTable` (R4,
   R10, P-1, P-4).
5. **Card** (new `client-details-card.tsx`): as `ServiceDetailsCard`, with E-mail and Telefone facts, the template and
   version line, "Inativo", and the more-fields line only when `customFieldCount` > 0 (R5).
6. **Selection**: `use-row-selection.ts` (P-2), keyed on search, status, template, sort and the 64rem width (R8, R9).
7. **Actions** (new `use-client-actions.tsx`, new `client-row-menu.tsx`; P-3): the menu offers "Inativar" or
   "Reativar", and "Excluir", disabled and described by `clients.delete.hasHistory` when `hasHistory` (R7). Inactivate
   opens the confirmation; delete opens the typed-name dialog; both dialogs render once, in the page. On success the
   list query refetches, so a row that no longer matches leaves and one under "Todos" shows its new status (§4.3 steps
   4–5). 409 `client.status-unchanged` and `client.has-history` refetch with their toasts (§4.3 step 6). The page's
   `ClientActions` keeps its header and passes "reload the client" and "go back to the list" as before.
8. **States**: `ClientsTableSkeleton` while loading; `StateMessage` with `telescope` when there is no client at all,
   with `NewClientMenu` labelled "Adicionar cliente" (it gains an optional label, as `NewServiceMenu` did); with
   `rocket-crash` on error. Filtered-empty and no-results keep their text.
9. **Removed**: `client-rows.tsx`. `client-badges.tsx` stays for the narrow cards.

### Tests

`E-clist` = `apps/api/test/e2e/clients-list.e2e-spec.ts`; `W-ctable` = `apps/web/tests/clients-table.test.tsx` (new);
`W-clist` = `apps/web/tests/clients-list.test.tsx`. Every name starts with its AC.

| AC | Test | Name |
| --- | --- | --- |
| 0018-01 | W-ctable | shows the columns Cliente, E-mail, Telefone and Modelo, and the row's values with no initials |
| 0018-02 | W-ctable | a client without a phone shows "—", announced "Sem telefone" |
| 0018-03 | W-ctable | opens under "Nome (A–Z)" with no group rows |
| 0018-04 | W-ctable | only the inactive client has "Inativo", after its name, under "Todos" |
| 0018-05 | W-ctable | starts again from "Nome (A–Z)", "Ativos" and nothing selected when reopened |
| 0018-06 | W-ctable | a first click selects the row, opens the card and does not navigate |
| 0018-07 | W-ctable | the card shows name, template and version, e-mail, phone and 9 more fields |
| 0018-08 | W-ctable | the card shows "—" for no phone and nothing about more fields when there are none |
| 0018-09 | W-ctable | the card says "Mais 1 campo" for one |
| 0018-10 | W-ctable | a click on the selected row opens its page |
| 0018-11 | W-ctable | "Abrir página" on the card leads to the page |
| 0018-12 | W-ctable | "Editar" on the card leads to the edit page |
| 0018-13 | W-ctable | a click on another row moves the selection and the card |
| 0018-14 | W-ctable | the close control closes the card and focuses the row's name |
| 0018-15 | W-ctable | Esc closes the card and focuses the row's name; not from an open menu, picker or dialog, nor from the search box (four cases) |
| 0018-16 | W-ctable | changing search, status, template or sort closes the card, and changing it back does not reopen it (four cases) |
| 0018-17 | W-ctable | the card of an inactive client shows "Inativo" |
| 0018-18 | W-ctable | the row menus offer "Inativar"/"Excluir" and "Reativar"/"Excluir" |
| 0018-19 | W-ctable | "Inativar" opens the confirmation and sends nothing yet |
| 0018-20 | W-ctable | confirming removes the row, the total becomes 2, the card closes, and the toast has no "Desfazer" |
| 0018-21 | W-ctable | cancelling the confirmation sends nothing |
| 0018-22 | W-ctable | a failed inactivate shows the error toast and keeps the row |
| 0018-23 | W-ctable | a 409 on inactivate reloads the list and says the status had changed |
| 0018-24 | W-ctable | reactivating asks nothing and removes the row from "Inativos" |
| 0018-25 | W-ctable | deleting with the typed name removes the row and stays on the list |
| 0018-26 | W-ctable | "Excluir" of a client with history is disabled, described by the hint, and opens nothing |
| 0018-27 | W-ctable | a 409 has-history on delete closes the dialog, reloads, disables "Excluir" and shows the hint |
| 0018-28 | W-ctable | opening a row's menu selects nothing |
| 0018-29 | W-ctable | Enter on the name selects and keeps focus; Enter again opens the page |
| 0018-30 | W-ctable | the name exposes its selected state and the card is a region named after the client |
| 0018-31 | W-ctable | on an 800 px screen a click on the row opens its page, with no card |
| 0018-32 | W-clist | narrow: shows the cards of SPEC-0006 §4.6, with no table and no card |
| 0018-33 | W-ctable | narrowing below 64rem and widening again leaves nothing selected |
| 0018-34 | W-clist | with no clients shows the text and hint with no total, and "Adicionar cliente" opens the [Novo] menu |
| 0018-35 | W-clist | while loading shows the column names and skeleton rows, with no total |
| 0018-36 | W-clist | a failed list shows the text and hint with no total, and "Tentar novamente" asks again |
| 0018-37 | W-clist | a search with no result shows the message, with no table or card |
| 0018-38 | W-ctable | a failed next page keeps the rows, the selection and the card |
| 0018-39 | W-clist | the closing block shows below the table |
| 0018-40 | E-clist | a client on an older version keeps that version's number and field count |
| 0018-41 | E-clist | lists hasHistory true for a client with history and false for one without |
| 0018-42 | E-clist | the list carries neither a protected value nor its field's label |
| 0018-43 | E-clist | answers 401 without a session |
| 0018-44 | E-clist | lists none of another tenant's clients, and the new fields describe the tenant's own templates |
| 0018-45 | W-ctable | inactivating under "Todos" keeps the row, shows "Inativo" in row and card, offers "Reativar", total stays 3 |
| 0018-46 | W-ctable | the card's menu offers the row menu's items |
| 0018-47 | W-ctable | deleting from the card closes it and removes the row |
| 0018-48 | W-ctable | a failed reactivate shows the error toast and keeps the row inactive |
| 0018-49 | W-ctable | a failed delete shows the error toast and keeps the row |

Existing tests that change:
- `W-clist`, "Wide rows": AC-0006-08, -09 and -66 are superseded (replaced by 0018-01, -02 and -04) and removed;
  AC-0006-65 (archived template's name alone) moves to the Modelo column. AC-0004-18 is superseded by 0018-34.
  AC-0004-19, AC-0004-49 and AC-0004-12 keep their copy with the new markup. AC-0006-43, -44 and -52 find rows as
  table rows.
- `apps/web/tests/clients-view.test.tsx`: unchanged assertions; it must stay green across P-3.
- `apps/api/test/e2e/clients-lifecycle.e2e-spec.ts`: its `FakeClientHistory` use needs `withHistory` (through the
  fixture); no assertion changes.
- Harness (`clients-harness.tsx`): `clientRow` gets the three new fields; `rowOf` also finds table rows. The 800 px
  screen already exists.

**Deferred checks.** AC-0018-26, -27 and -41 with a real linked appointment: SPEC-0014. Until then the tests use a
client the API reports as having history (§9 Q14).

**Checks.** `pnpm lint && pnpm typecheck && pnpm test`, `pnpm --filter api test:e2e`, and
`pnpm --filter web test:storybook`, which neither `pnpm test` nor CI runs.

### Sequence

0. Before the lock: the owner commits the spec and the pending illustrations (the lock would report them as out of
   scope).
1. Contracts and i18n keys; `clients-fixtures.ts` and the harness for the new fields (schemas build). The API does
   not typecheck until step 2.
2. Failing `E-clist` tests, then the port, repository and handler (api and web typecheck).
3. Behavior-preserving web moves: the selection hook (P-2) and the client actions hook (P-3), with `services-*.test`
   and `clients-view.test` green before and after.
4. Failing `W-ctable` and changed `W-clist` tests, then the page split, controls, table and states; then selection
   and card; then the menu.
5. The telescope drawing (P-5), stories for the table and card (P-4), screenshots in both themes at 1440, 1024 and
   800 px against the Figma frames (1334:6646, 1378:12863, 1334:6816 per P-7, 1334:6920, 1334:7040), then the amendment notes
   (P-6).

Commits: steps 1 and 2 as `feat(api): … [SPEC-0018]`, since the contracts alone do not typecheck; step 3 as
`refactor(web): … [SPEC-0018]`; steps 4 and 5 as `feat(web): … [SPEC-0018]`; the spec files as
`docs(specs): … [SPEC-0018]`.

### Risks

- **Room at 64rem (P-4).** Four text columns beside the card were never drawn. Check first in step 5, with the table
  and card stories in a 48rem frame; if the e-mail cannot be read, the cheapest fix is hiding Modelo below a 60rem
  container, which needs the owner's word since Q1 decided the column.
- **The actions hook (P-3).** Moving the page's dialogs can change their focus or timing. `clients-view.test.tsx`
  runs before and after step 3; nothing else moves in that step.
- **Deploy order.** The web refuses a list without the new fields, so the API must be live first. Both ship from the
  same tag today.
- **Cost of `hasHistory`.** One more call per page. The zero adapter answers at once; the real one (SPEC-0014) must
  answer for 50 ids in one query.
- **Illustration credit.** The telescope is from the same free set as the rockets; the credit is still the owner's
  call before release.

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-12 | Draft |
| 0.2 | 2026-12-12 | Spec review (2026-12-12), required changes 2–5: AC-0006-66 and SPEC-0006 §9 Q24 listed as amended; §4.3 step 5 covers a client that stays in the list after inactivating or reactivating (AC-0018-45); the card's menu and a delete from the card (AC-0018-46, -47); reactivate and delete failures (AC-0018-48, -49). Required change 1, the owner's decisions on §9 Q1–Q5, Q7, Q10 and Q13, is still open |
| 0.3 | 2026-12-12 | Owner (Joao Izidoro) accepted the proposed answers to §9 Q1–Q5, Q7, Q10 and Q13, 2026-12-12; review required change 1 done. Rules and criteria unchanged |
| 1.0 | 2026-12-12 | Approved by Joao Izidoro, 2026-12-12, after the spec review and its re-check (both 2026-12-12). The review's non-blocking notes stay follow-ups |
| 1.1 | 2026-12-12 | Implementation plan written (§11); waiting for the owner's approval |
| 1.2 | 2026-12-12 | Plan review (2026-12-12), required change: the loading frame (§9 Q12) compared now, not in step 5; it agrees with AC-0018-35 (§11 P-7). Its notes N1–N6 stay follow-ups. Nothing outside §11 changed |
| 1.3 | 2026-12-12 | Plan approved by Joao Izidoro, 2026-12-12, after the plan review (2026-12-12) and its required change (P-7). Notes N1–N6 stay follow-ups |
| 1.4 | 2026-12-12 | Learned in implementation (step 5): beside the card at 64rem four columns do not fit; e-mails and "Inativo" were cut off. Owner decision (Joao Izidoro, 2026-12-12): R1 and P-4 amended, Modelo hidden below a 60rem container. No AC changed |
| 1.5 | 2026-12-12 | Implemented per §11: list response fields (`formVersion`, `customFieldCount`, `hasHistory`), wide table with details card and row/card menus, new empty and error states, stories. All 49 ACs pass (W-ctable, W-clist, E-clist); /review PASS after one re-check. No deferred checks; AC-0018-26, -27 and -41 use a history flag, a real linked appointment waits for SPEC-0014 (§9 Q14). Status stays Approved until the owner accepts the behavior on a running system |
| 1.6 | 2026-12-15 | Status Implemented: Joao Izidoro accepted the client table, 2026-12-15 |
