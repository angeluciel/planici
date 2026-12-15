---
id: SPEC-0019
title: Cliente sem modelo
status: Draft # Draft | Review | Approved | Implemented | Superseded
plan_status: Draft # Draft | Approved
version: 0.1
owner: Joao Izidoro
satisfies: [RF-07, RF-40, RN-04, RN-20, RN-21] # RF-40 and RN-21 need the amendment of §9 Q1
depends_on: [SPEC-0001, SPEC-0002, SPEC-0003, SPEC-0004, SPEC-0006, SPEC-0017, SPEC-0018]
phase: MVP
ticket: -
---

# SPEC-0019 — Cliente sem modelo

## 1. Purpose

Today a client can only be created from a client template (SPEC-0004 R1). This capability lets the professional
register a client right away, adding the fields that this person needs, and offers afterwards to keep those fields
as a template for the next clients. (owner request, 2026-12-15; RFC RF-07, RF-40)

## 2. Scope

**In scope**
- A "Cliente sem modelo" option in the **[Novo]** dropdown of `/clients`.
- Adding fields while filling in a new client that has no template.
- The "use these fields again?" popup after that client is saved, which creates a client template.
- Viewing, editing and deleting a client that has no template.
- How a client with no template appears in the client list.

**Out of scope**
- Services without a template: services keep SPEC-0005 R1.
- "Salvar como modelo" from the client page after the popup was dismissed: follow-up (§9 Q5).
- Turning a client that has a template into one without it, or moving a client to another existing template.

## 3. Domain rules

- **R1.** A client has either one client template or **no template**. A client with no template has its own fields,
  visible only on that client. Amends SPEC-0004 R1 and SPEC-0003 R1. (assumption, §9 Q1)
- **R2.** A client with no template always has name, e-mail and phone, with the same rules as SPEC-0004 R2–R5.
  Phone is optional. (RN-04)
- **R3.** Its own fields follow the field types, protection and limits of template fields (SPEC-0001, SPEC-0002),
  and their values follow SPEC-0003 R3–R6 and R9–R12: required fields must be filled, values are encrypted, and
  values never appear in lists or logs. (RN-20)
- **R4.** The consent attestation of SPEC-0004 R12 applies unchanged.
- **R5.** A client with no template does not add to the template list, to any template picker or filter, or to the
  200-template limit (SPEC-0001 R19). Its fields have no template name, so they never collide with one.
  (assumption)
- **R6.** Saving the fields as a template creates an ordinary, active client template with those fields, in the
  same order, and **links the client to it**. The client's values are unchanged. From then on the client is an
  ordinary client of that template. (assumption, §9 Q3)
- **R7.** The client is saved **before** the popup appears. Nothing that happens in the popup can lose the client.
  (assumption, §9 Q2)

## 4. Behavior

### 4.1 Create
1. The professional presses **[Novo]** on `/clients`. The dropdown shows "Criar novo modelo", then
   **"Cliente sem modelo"**, a divider, then the active client templates. Amends SPEC-0004 §4.2. With no active
   template, "Cliente sem modelo" still shows.
2. The fill-in page opens with name, e-mail and phone, the consent checkbox, and an **"Adicionar campo"** control.
   The header tag reads "Sem modelo".
3. "Adicionar campo" adds a field: the professional names it, picks its type, says whether it is required, and
   fills in its value on the same page. A field can be renamed, reordered or removed before saving.
4. **[Salvar]** validates everything as SPEC-0003 §4.1 does. On success the client is stored and its view page
   opens with the toast "Cliente cadastrado". Leaving with unsaved changes asks first (SPEC-0003 §4.1 step 6).

### 4.2 Popup "use these fields again?"
1. It appears over the view page right after the create of §4.1, **only if the client has at least one added
   field**. With only name, e-mail and phone there is nothing worth saving.
2. Text:
   - Title: **"Quer usar estes campos nos próximos clientes?"**
   - Body: "Se salvar, eles já vêm prontos quando você cadastrar outro cliente."
   - Input: "Nome do modelo" (for example "Ficha de massagem").
   - Buttons: **"Sim, salvar"** and **"Não, só neste cliente"**.
3. "Sim, salvar" with a valid name creates the template (R6), closes the popup, shows the toast "Modelo salvo",
   and the page's header tag shows the template name.
4. "Não, só neste cliente", closing the popup, or Escape keeps the client with no template. The popup does not
   appear again for this client.
5. Name errors and the template limit show inside the popup, which stays open (§6).

### 4.3 View, edit and delete
1. The view page shows the client's own fields as SPEC-0003 §4.2 does, with the tag "Sem modelo", no version tag
   and no link to a template.
2. The edit page allows adding, renaming, reordering and removing fields. Removing a field that already holds a
   value asks "Excluir este campo e o que foi preenchido?" before saving (RN-25). (§9 Q4)
3. Editing never shows the popup.
4. Deleting the client deletes its fields and values. SPEC-0004 R7 and R8 apply.

### 4.4 List
A client with no template appears in search and in every status filter. The template column (SPEC-0018) and the
card badge (SPEC-0006) read "Sem modelo". The template filter does not list "Sem modelo"; under a chosen template
these clients are not shown. (assumption, §9 Q6)

## 5. Permissions and tenant isolation

| Action | Unauthenticated | Member | Owner | Other tenant |
| --- | --- | --- | --- | --- |
| Create client with no template | 401 | — (post-MVP) | 201 | 404 `tenant.not-found` |
| Read / update / delete it | 401 | — | 200 / 204 | 404 `client.not-found` |
| Save its fields as a template | 401 | — | 201 | 404 `client.not-found` |

A client's own fields are never readable or changeable through another client, a template route or another tenant.
Tenant context errors follow `api-convention.md`.

## 6. Errors

| Situation | Status | `error` key | `field` |
| --- | --- | --- | --- |
| Invalid field definition (label, type, options, too many fields) | 422 | the existing template field keys (SPEC-0001, SPEC-0002) | the field |
| Invalid or missing value of an added field | as SPEC-0003 §6 | the existing value keys | the field |
| Template name missing, too long or already used | as SPEC-0001 §6 | `formName.required` / `.max` / `.taken` | `name` |
| Template limit reached | as SPEC-0001 §6 | `form.limit-reached` | — |
| Save as template for a client that already has one | 409 | `client.has-template` (new) | — |
| Unknown client or another tenant's client | 404 | `client.not-found` | — |

`client.has-template` pt-BR: "Este cliente já usa um modelo." en-US: "This client already uses a template."

A request that names a template and also sends own fields is rejected; the key is set in `/plan`.

## 7. Contract impact

**Breaking** for `apps/web`, the only consumer: fields that are always present today become nullable.

- **Create client request:** template id and version become optional. Without them, it carries a list of fields,
  each with its definition (label, type, required, protected, options) and its value.
- **Update client request:** for a client with no template, carries the same list; existing fields keep their id.
- **Client response:** `form` is `null` for a client with no template, and the response carries the client's own
  field definitions.
- **Client summary:** `formId`, `formName` and `formVersion` are `null`.
- **New action:** save a client's fields as a template; input `{ name }`; answers with the updated client.

## 8. UI states

| Screen | State | Copy (pt-BR / en-US) | Key |
| --- | --- | --- | --- |
| [Novo] | option | "Cliente sem modelo" / "Client without a template" | `clients.new.blank` |
| Fill-in, view, list | tag | "Sem modelo" / "No template" | `clients.noTemplate` |
| Fill-in / edit | add control | "Adicionar campo" / "Add field" | `clients.form.addField` |
| Edit | remove filled field | "Excluir este campo e o que foi preenchido?" / "Delete this field and what was filled in?" | `clients.form.removeField` |
| Popup | title | "Quer usar estes campos nos próximos clientes?" / "Use these fields for your next clients?" | `clients.saveTemplate.title` |
| Popup | body | "Se salvar, eles já vêm prontos quando você cadastrar outro cliente." / "If you save them, they will be ready the next time you add a client." | `clients.saveTemplate.body` |
| Popup | input | "Nome do modelo" / "Template name" | `clients.saveTemplate.name` |
| Popup | confirm | "Sim, salvar" / "Yes, save" | `clients.saveTemplate.confirm` |
| Popup | dismiss | "Não, só neste cliente" / "No, only this client" | `clients.saveTemplate.dismiss` |
| Popup | saving | buttons disabled, confirm shows progress | — |
| Popup | success | "Modelo salvo" / "Template saved" | `clients.saveTemplate.saved` |
| Popup | unexpected failure | "Não foi possível salvar o modelo. Tente de novo." / "Could not save the template. Try again." | `clients.saveTemplate.error` |

**Design.** Figma file `rWWne0gLS6YsVEuz4c7Amg` has no frame for a client without a template or for this popup
(checked 2026-12-15). "Adicionar campo" exists only in the forms flow (mobile `1387:5944`); the client fill-in
pages are web `1334:7165` and mobile `103:164`. (§9 Q7)

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | RN-21 says each client is linked to exactly one template, and RF-40 that it is created from one. This spec contradicts both. Amend them? | Yes: "um cliente pode não ter modelo; nesse caso os campos são só dele". Internally it may still be kept as a private, hidden template (`/plan`). | approval |
| 2 | Popup before or after the client is saved? | After, so the client is never lost. | R7, §4.2 |
| 3 | After "Sim", does this client start using the new template? | Yes, linked, no copy. | R6 |
| 4 | Can own fields be added and removed when editing? | Yes, with confirmation when a filled field is removed. | §4.3 |
| 5 | After "Não", is there a way to save as template later? | Not now; follow-up button on the client page. | — |
| 6 | Does the list filter need a "Sem modelo" option? | Not now. | §4.4 |
| 7 | No Figma frame exists. Draw first, or build from the existing fill-in page, the forms "Adicionar campo" and the app's dialog? | Owner draws or approves reuse before `/plan`. | `/plan` |
| 8 | MVP or post-MVP? The default "Cliente" template already allows a quick registration with no extra fields. | MVP, after the current agenda work. | phase |

## 10. Acceptance criteria

```gherkin
AC-0019-01
Given a tenant with no active client template
When  its owner opens the [Novo] dropdown of /clients
Then  it offers "Criar novo modelo" and "Cliente sem modelo"

AC-0019-02
Given an owner on the fill-in page of a client with no template
When  they add a required field "Alergias" of type text, fill it, attest consent and save
Then  the response is 201, the client has no template, and its view page shows "Alergias" with the value and the tag "Sem modelo"

AC-0019-03
Given a client with no template being created with a required added field left blank
When  the owner saves
Then  the response is 422 with { "error": "value.required" } on that field and no client is stored

AC-0019-04
Given a client with no template being created without consent
When  the owner saves
Then  the response is 422 with { "error": "consentAttested.required" } and no client is stored

AC-0019-05
Given a tenant with a client whose e-mail is "ana@example.com"
When  its owner creates a client with no template with e-mail "ANA@example.com "
Then  the response is 409 with { "error": "clientEmail.taken", "field": "email" }

AC-0019-06
Given a client with no template was created
Then  the template list, the [Novo] dropdown and the template filter show the same templates as before

AC-0019-07
Given an owner just saved a client with no template that has one added field
When  the view page opens
Then  the popup "Quer usar estes campos nos próximos clientes?" shows with "Sim, salvar" and "Não, só neste cliente"

AC-0019-08
Given an owner just saved a client with no template and no added field
When  the view page opens
Then  no popup shows

AC-0019-09
Given the popup is open
When  the owner types "Ficha" and presses "Sim, salvar"
Then  an active client template "Ficha" exists with the same fields in the same order, the client uses it with the same values, and the toast "Modelo salvo" shows

AC-0019-10
Given the popup is open
When  the owner presses "Não, só neste cliente", closes it or presses Escape
Then  no template is created, the client is unchanged, and reloading the page does not show the popup again

AC-0019-11
Given the tenant already has a client or service template named "Ficha"
When  the owner saves a client's fields as "Ficha"
Then  the response has { "error": "formName.taken", "field": "name" }, the popup stays open and the client still has no template

AC-0019-12
Given the tenant already has 200 templates
When  the owner saves a client's fields as a template
Then  the response has { "error": "form.limit-reached" } and the client still has no template

AC-0019-13
Given a client that already has a template
When  saving its fields as a template is requested
Then  the response is 409 with { "error": "client.has-template" } and no template is created

AC-0019-14
Given a client with no template of tenant A
When  the owner of tenant B reads, updates, deletes it or saves its fields as a template
Then  the response is 404 with { "error": "client.not-found" } and nothing changes

AC-0019-15
Given a client with no template with a filled field "Alergias"
When  the owner removes that field on the edit page, confirms and saves
Then  the client no longer has the field or its value

AC-0019-16
Given a client with no template
When  the owner edits and saves it
Then  no popup shows

AC-0019-17
Given a client with no template
When  the owner opens /clients
Then  its row or card reads "Sem modelo", and it is not shown under a chosen template filter

AC-0019-18
Given a client with no template
When  the owner deletes it, typing its name
Then  the response is 204 and the client, its fields and its values no longer exist

AC-0019-19
Given the popup is saving and the request fails unexpectedly
When  the failure arrives
Then  the popup stays open with "Não foi possível salvar o modelo. Tente de novo." and the client is unchanged
```

## 11. Implementation plan

Written by `/plan` after the spec is Approved. Empty until then.

```scope
```

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-15 | Draft |
