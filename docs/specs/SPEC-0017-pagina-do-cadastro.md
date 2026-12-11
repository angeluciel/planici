---
id: SPEC-0017
title: Página do cadastro
status: Draft # Draft | Review | Approved | Implemented | Superseded
plan_status: Draft # Draft | Approved
version: 0.3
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
  details page. With unsaved changes (R3) both ask "Descartar cadastro?" first. (SPEC-0003 §4.1 step 6;
  owner decision, 2026-12-11, §9 Q7)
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
   select, or the format for dates, CPF, phone and e-mail. A yes/no field with no value shows "Não" (SPEC-0003 §3.1).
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
| 9 | Details the design leaves open, filled in here: the edit page looks like the new one, with the version tag; the header stays on top while scrolling; the Tab order follows the screen (way back, name, actions, fields); the notices and badges of R9 stay. | Confirm at approval. | No |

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

Written by `/plan` after the spec is Approved. Empty until then.

```scope
```

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-11 | Draft |
| 0.2 | 2026-12-11 | Owner accepted the proposed answers to §9 Q1–Q8; the rules they support are no longer assumptions. Q9 is confirmed at approval |
| 0.3 | 2026-12-11 | Spec review (2026-12-11), required changes 1–3: wide and narrow defined as in SPEC-0006 R10 (`depends_on` gains SPEC-0006); every rule, §8 row and criterion this spec replaces in SPEC-0003, SPEC-0004, SPEC-0005, SPEC-0007 and draft SPEC-0014 is listed with its new wording; AC-0017-37 added for another tenant's template |
