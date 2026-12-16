---
id: SPEC-0020
title: Diálogos reutilizáveis com transição
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.6
owner: Joao Izidoro
satisfies: [] # Owner request, 2026-12-15; supports RNF-18 (WCAG 2.1 AA)
depends_on: [SPEC-0001, SPEC-0002, SPEC-0003, SPEC-0004, SPEC-0005, SPEC-0014, SPEC-0017, SPEC-0018]
phase: MVP
ticket: -
---

# SPEC-0020 — Diálogos reutilizáveis com transição

## 1. Purpose

Dialogs across Planici currently use several frames and dismissal mechanisms, and appear and disappear abruptly. The owner requested one reusable dialog that callers use directly, with animated entrance and exit. This spec covers the shared dialog experience; each feature spec remains the source of truth for its dialog's content and actions.

## 2. Scope

**In scope**
- One dialog frame, used by every dialog below. Its design base is the Figma dialog `1263:970`: title with the close control at its right, optional description, content, and right-aligned actions with the main one last.

| Dialog | Feature spec | Width, or the screen's width minus 32 px if that is smaller |
| --- | --- | --- |
| Publish, apply, archive and delete a form template | SPEC-0001 | 512 px |
| Remove a field | SPEC-0002 | 512 px |
| Leave with unsaved changes | SPEC-0001, SPEC-0003 | 512 px |
| Inactivate and delete a client | SPEC-0004, SPEC-0017, SPEC-0018 | 512 px |
| Delete a service | SPEC-0005, SPEC-0017 | 512 px |
| New appointment | SPEC-0014 | 384 px |
| Cookie preferences | none; R7 | 640 px |

- A reusable key hint, which shows a keyboard key as a small key cap. Its first use is the close control of dialogs.
- Entrance and exit transitions, including under reduced motion.
- Preservation of each dialog's copy, controls, validation, permission checks, data effects and close rules. The existing tests of the feature specs listed above keep passing, changed only where this spec changes behavior: the close control (R9, R10), the appointment dialog's width, the transition (R3), focus on close (§4 step 6) and a failed "Inativar" (R11).

- "Amended by SPEC-0020" notes, added when this spec is implemented, in SPEC-0014 §4.2 step 15 (the close control, R9, and Escape with a list open, R12), SPEC-0004 §4.4 step 3 (R11), SPEC-0001 §4.4 and §4.7 and SPEC-0005 §4.4 (the errors that close the dialog, §4 step 7).

**Out of scope**
- Menus, popovers, sheets (including the narrow photo picker, Figma `1292:2736`) and toast notifications.
- Changes to a feature's copy, business rules or API contract. In particular, delete confirmations keep their full text in the title, although Figma draws "Esta ação não pode ser desfeita." as a description (`1334:7435`, `1335:8231`; §9 Q5).
- Sidebar preferences. They become a menu opened from the sidebar row (Figma `1429:28220`, owner decision, 2026-12-15), in SPEC-0021 (Implemented).
- The cookie dialog's redesign (Figma `1424:12892`, `1431:13026`): its new texts, "Aceitar Todos" and collapsible categories go in a spec of their own (§9 Q1). Here that dialog gets the shared frame, the transition and the close control.
- The profile dialogs (SPEC-0011, Draft). They use this frame, at 480 px (Figma `1305:6012`), when that spec is implemented.

## 3. Domain rules

- **R1.** Feature-specific behavior remains as approved in the feature spec named in §2.
- **R2.** Every dialog has a backdrop in the theme's blanket color, on wide and narrow screens. For the wide appointment dialog this differs from Figma `1267:2596`, by owner decision (§9 Q3).
- **R3.** A dialog opens and closes in 200 ms: the backdrop fades, and the panel fades while growing from, or shrinking to, 96% of its size. Under reduced motion both only fade, in 100 ms. Values come from `docs/architecture/motion.md`.
- **R4.** While an operation that blocks dismissal runs, the close control is not shown, and Escape and a press on the backdrop do nothing.
- **R5.** The appointment dialog is nonmodal: the agenda behind it stays available to assistive technology. A press outside the dialog does not close it. This is today's behavior; SPEC-0014 §4.2 does not state it (§9 Q6).
- **R6.** Removed in 0.4: sidebar preferences are out of scope (§2).
- **R7.** Cookie preferences close with the close control, the save button and Escape. A press on the backdrop does not close them. This is today's behavior. _(amended by SPEC-0022, 2026-12-16: "Aceitar todos" also saves and closes them)_
- **R8.** The caller chooses the style of each action button. It does not follow from the dialog.
- **R9.** On screens 1024 px wide or more, the close control shows "Fechar" followed by the key hint "Esc" (Figma `1424:12892`), instead of the ×. On narrower screens it shows the ×. Pressing it closes the dialog on both. This replaces the × named in the feature specs (such as SPEC-0014 §4.2 step 15) and drawn in Figma, by owner decision (§9 Q8).
- **R10.** Every button inside a dialog, the close control included, uses the app's standard button and its styles. The close control uses its subtle style.
- **R11.** If "Inativar" a client fails, its dialog stays open, with the toast of SPEC-0004 §4.4 step 3, so the professional can try again. Today it closes; SPEC-0004 does not say (owner, 2026-12-15). On 409 `client.status-unchanged` it closes and the page or list reloads (SPEC-0004 §4.4 step 4, SPEC-0018 §4.3 step 6).
- **R12.** The close control and Escape close every dialog that is not busy. While a list or menu inside the dialog is open, such as the appointment dialog's client and service lists, Escape closes only that list or menu. A press on the backdrop also closes the 512 px dialogs, as today, but not the appointment dialog (R5) or cookie preferences (R7).

## 4. Behavior

1. When a dialog opens, the backdrop and panel enter as in R3. The panel is centered, with at least 16 px between it and the screen's edges. If its content is taller than the screen, it scrolls inside the panel.
2. The title names the dialog for assistive technology, and the description, when there is one, describes it.
3. Focus moves into a dialog when it opens. In a modal dialog it stays there while the dialog is open. In the appointment dialog it is not contained.
4. When a dialog closes, the backdrop and panel leave as in R3 and are then removed. The title and content do not change while they leave. The transition does not delay the action that requested the closure. If that action opens another page, the page changes at once and the exit transition may be cut short.
5. While a dialog is leaving, its controls no longer act, so a second press does not repeat an action. Opening it again during that time shows it open. If it is opened for another record, it shows that record, with an empty field for the typed name.
6. On close, focus goes to the first of these that applies, unless the feature spec names another place or the closing error puts focus on a field (`formName.taken`, on Name):
   - if closing opened another page, that page's main heading;
   - the control that opened the dialog; if it was a menu item, the button that opened the menu;
   - if no control opened the dialog, as with the browser's Back button (SPEC-0001 §4.2 step 7), what had focus before it opened;
   - if that control or element no longer exists, or nothing had focus, the page's main heading;
   - if the page has no main heading, such as the home page, its main region.

   If the place that received focus leaves the page afterwards because of the dialog's action, such as the row of a deleted client once the list reloads, focus moves to the main heading, or to the main region if there is none.
7. If an operation that blocked dismissal fails, the dialog stays open and can be dismissed again, except for these errors, which close it:
   - those for which the feature spec closes it: 409 `client.has-history` (SPEC-0004 §4.5 step 4) and 409 `service.has-history` (SPEC-0005 §4.4 step 3);
   - 409 `client.status-unchanged` on "Inativar" (R11);
   - 409 `form.revision-conflict` and 409 `formName.taken` on publish and apply: the editor behind the dialog shows the message, for the taken name under Name. This is today's behavior, which SPEC-0001 does not state;
   - 404 `service.not-found` on delete: the page or list reloads, with the toast of SPEC-0005 §4.4. This is today's behavior, which SPEC-0005 does not state.

## 5. Permissions and tenant isolation

This presentation change grants no permissions and changes no tenant-scoped request. Existing feature authorization and tenant-isolation behavior remains unchanged.

## 6. Errors

No new error statuses or error keys. Existing feature-specific errors remain visible as specified by their feature specs.

No new copy: the close control uses the existing "Fechar" / "Close", and "Esc" is the same in both languages.

## 7. Contract impact

No request or response changes. No schema changes or new dependencies are expected.

## 8. UI states

| State | Behavior |
| --- | --- |
| Opening | Backdrop and panel transition into view; title and controls become available. |
| Open | Existing content, validation, loading and error states remain available. |
| Closing | Backdrop and panel transition out with unchanged content; the dialog is then removed. |
| Screen 1024 px wide or more | The close control shows "Fechar" and the key "Esc". |
| Screen under 1024 px wide | The close control shows the ×. |
| Busy | No close control; Escape and backdrop press do nothing, where the feature blocks dismissal. |
| Failed operation | The dialog stays open, with the feature's error, and can be dismissed, except for the errors listed in §4 step 7. |
| Reduced motion | Backdrop and panel fade without changing size or position. |

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~The cookie frames (Figma `1424:12892`, `1431:13026`) add "Aceitar Todos", collapsible categories and new text. Does that redesign go in its own spec?~~ | **Decided (owner, 2026-12-15):** yes (§2). | - |
| 2 | ~~Should the appointment dialog use the shared frame?~~ | **Decided (owner, 2026-12-15):** yes, at 384 px. | - |
| 3 | ~~Figma shows the wide appointment dialog without a backdrop, beside the draft block. Follow it?~~ | **Decided (owner, 2026-12-15):** keep the backdrop, in the blanket color. The panel stays centered (confirmed by the owner, 2026-12-15). | - |
| 4 | ~~Which transition?~~ | **Decided (owner, 2026-12-15):** an animated transition at 200 ms, honoring reduced motion. The 96% scale, the 100 ms reduced-motion fade and `docs/architecture/motion.md` were confirmed by the owner, 2026-12-15. | - |
| 5 | ~~Split the delete confirmations into title and description, as in Figma?~~ | **Decided (owner, 2026-12-15):** keep the current text. | - |
| 6 | ~~R5 comes from the current code, not from an approved spec. Confirm it?~~ | **Decided (owner, 2026-12-15):** yes, a press outside never closes the appointment dialog. | - |
| 7 | ~~Where does focus go when the opening control is gone, such as a deleted row?~~ | **Decided (owner, 2026-12-15):** the page's main heading (§4 step 6). | - |
| 8 | ~~How does the dialog show that Esc closes it?~~ | **Decided (owner, 2026-12-15):** a key hint "Esc" on wide screens, the × on mobile; the owner's frame shows "Fechar" beside the key. Details confirmed by the owner, 2026-12-15: "wide" is 1024 px, the app's existing wide-screen limit, so most tablets get the ×; the hint can also be pressed; its accessible name is what is visible, "Fechar Esc" (WCAG 2.5.3). | - |
| 9 | ~~Does a failed "Inativar" close its dialog, as today?~~ | **Decided (owner, 2026-12-15):** no, it stays open (R11). | - |

## 10. Acceptance criteria

```gherkin
AC-0020-01
Given a control that opens a dialog
When  the user presses it
Then  the backdrop fades in, and the panel fades in while growing from 96% to full size
And   both transitions end 200 ms after they start
```

```gherkin
AC-0020-02
Given an open dialog
When  the user closes it through an allowed control, without leaving the page
Then  the backdrop fades out, and the panel fades out while shrinking to 96%
And   the dialog is removed from the page when the 200 ms transition ends
```

```gherkin
AC-0020-03
Given the user prefers reduced motion
When  a dialog opens or closes
Then  the backdrop and panel only fade, in 100 ms, without changing size or position
```

```gherkin
AC-0020-04
Given an open modal dialog
When  the user navigates by keyboard
Then  focus stays within the dialog while it is open
```

```gherkin
AC-0020-05
Given a modal dialog opened from a control that still exists
When  the user closes the dialog
Then  focus returns to that control
```

```gherkin
AC-0020-06
Given the appointment dialog is open over the agenda
When  assistive technology navigates the page
Then  the agenda's heading and appointments are available behind the dialog
```

```gherkin
AC-0020-07
Given the appointment dialog is open over the agenda
When  the user presses outside the dialog
Then  it remains open and its fields keep their values
```

```gherkin
AC-0020-08
Given a dialog is running an operation that blocks dismissal
When  the user presses Escape
Then  the dialog stays open
```

```gherkin
AC-0020-09
Given an open dialog with a description
When  assistive technology announces it
Then  it announces the title as the dialog's name and the description as its description
```

```gherkin
AC-0020-10
Given any dialog listed in §2
When  it opens
Then  it shows the shared frame over a backdrop in the blanket color
And   its width is the one listed in §2, or the screen's width minus 32 px if that is smaller
```

_AC-0020-11 removed in 0.5: it is now a regression requirement in §2. The ID is not reused._

_AC-0020-12 removed in 0.4: sidebar preferences are out of scope. The ID is not reused._

```gherkin
AC-0020-13
Given the cookie preferences are open
When  the user presses the backdrop
Then  they stay open and the unsaved choices are kept
```

```gherkin
AC-0020-14
Given a dialog is running an operation that blocks dismissal
When  the user presses the backdrop
Then  the dialog stays open
```

```gherkin
AC-0020-15
Given a dialog that shows a close control
When  an operation that blocks dismissal starts
Then  the close control is not shown until the operation settles
```

```gherkin
AC-0020-16
Given a dialog whose operation blocked dismissal and then failed with an error that keeps it open (§4 step 7)
When  the user presses Escape
Then  the dialog closes
```

```gherkin
AC-0020-17
Given a dialog opened from a list row, whose action deletes that row
When  the dialog has closed and the row has left the list
Then  focus is on the page's main heading, or on the place the feature spec names
```

```gherkin
AC-0020-18
Given a closed dialog
When  it opens
Then  focus moves to a control inside it or to the dialog itself
```

```gherkin
AC-0020-19
Given a dialog that is leaving the screen, with the same page still open
When  the transition runs
Then  its title and content are the same as before it was closed
```

```gherkin
AC-0020-20
Given a dialog whose main action closes it
When  the user presses that action twice in quick succession
Then  the action runs once
```

```gherkin
AC-0020-21
Given a dialog that is leaving the screen
When  it is opened again before the transition ends
Then  it is shown open and its controls work
```

```gherkin
AC-0020-22
Given a dialog whose action closes it
When  the user presses the action
Then  the action takes effect without waiting for the exit transition
```

```gherkin
AC-0020-23
Given a dialog whose content is taller than a 360 × 640 px screen
When  it is open
Then  the whole panel is on the screen, with 16 px at each side
And   every control can be reached by scrolling inside it
```

```gherkin
AC-0020-24
Given a screen 1024 px wide or more
When  a dialog that can be dismissed is open
Then  its close control shows "Fechar" and the key hint "Esc", and no ×
And   its accessible name is "Fechar Esc" ("Close Esc" in English)
```

```gherkin
AC-0020-25
Given a screen narrower than 1024 px
When  a dialog that can be dismissed is open
Then  its close control shows the × and no key hint
And   its accessible name is "Fechar" ("Close" in English)
```

```gherkin
AC-0020-26
Given an open dialog whose close control shows the key hint "Esc"
When  the user presses that control with the pointer
Then  the dialog closes
```

```gherkin
AC-0020-27
Given any dialog listed in §2 that can be dismissed
When  it is open
Then  its close control has the standard button's subtle style, with that style's hover, press and focus looks
```

```gherkin
AC-0020-28
Given any dialog listed in §2
When  it is open
Then  its action buttons have the standard button's hover, press, focus and disabled looks
```

```gherkin
AC-0020-29
Given any dialog listed in §2, with no operation running and no list or menu open inside it
When  the user presses Escape
Then  the dialog closes
```

```gherkin
AC-0020-30
Given a 512 px dialog listed in §2, with no operation running
When  the user presses the backdrop
Then  the dialog closes
```

```gherkin
AC-0020-31
Given the cookie preferences are open with a choice changed and not saved
When  the user presses Escape
Then  they close and the saved choices are unchanged
```

```gherkin
AC-0020-32
Given the appointment dialog opened from "Novo agendamento"
When  the user closes it with "Voltar"
Then  focus returns to "Novo agendamento"
```

```gherkin
AC-0020-33
Given the appointment dialog is open and focus is on its last control
When  the user presses Tab
Then  focus leaves the dialog and the dialog stays open
```

```gherkin
AC-0020-34
Given a dialog opened from an item of a menu
When  the user cancels it
Then  focus is on the button that opened the menu
```

```gherkin
AC-0020-35
Given the leave dialog opened by the browser's Back button while a field had focus
When  the user chooses to stay
Then  focus is on that field
```

```gherkin
AC-0020-36
Given a dialog whose action opens another page
When  the action succeeds
Then  the other page opens without waiting for the exit transition
```

```gherkin
AC-0020-37
Given a dialog whose action opens another page
When  the other page is shown
Then  focus is on its main heading, or on the place the feature spec names
```

```gherkin
AC-0020-38
Given the delete dialog of a client that gained history after the page opened
When  the user confirms and the response is 409 "client.has-history"
Then  the dialog closes
```

```gherkin
AC-0020-39
Given the "Inativar" dialog of an active client
When  the user confirms and the request fails with 500
Then  the dialog stays open and can be dismissed
And   the toast "Não foi possível inativar o cliente." shows
```

```gherkin
AC-0020-40
Given the delete dialog of client "Ana" was closed with "An" typed in the name field
When  the user opens it for client "Bia"
Then  it names "Bia" and the name field is empty
```

```gherkin
AC-0020-41
Given the dialog that publishes or applies a template changed in another tab
When  the user confirms and the response is 409 "form.revision-conflict"
Then  the dialog closes
And   the editor shows "Este modelo foi alterado em outra janela. Recarregue para ver a versão atual." and keeps the draft
```

```gherkin
AC-0020-42
Given the dialog that publishes or applies a template whose new name another template already has
When  the user confirms and the response is 409 "formName.taken"
Then  the dialog closes
And   the error shows under Name and focus is on Name
```

```gherkin
AC-0020-43
Given the delete dialog of a service that no longer exists
When  the user confirms and the response is 404 "service.not-found"
Then  the dialog closes and the page or list reloads
```

```gherkin
AC-0020-44
Given the appointment dialog with its client list open
When  the user presses Escape
Then  the list closes, and the dialog stays open with its values
```

```gherkin
AC-0020-45
Given the cookie preferences opened from the banner on a page with no main heading
When  the user saves them and the banner leaves the page
Then  focus is on the page's main region
```

## 11. Implementation plan

Web only. The shared `Dialog` gains the transition, the widths, the close rules and the focus rules, and the two dialogs that do not use it yet (appointment, cookie preferences) move to it.

```scope
apps/web/src/components/ui/overlays/dialog.tsx
apps/web/src/components/ui/overlays/dialog.stories.tsx
apps/web/src/components/ui/overlays/dialog-focus.ts
apps/web/src/components/ui/display/kbd.tsx
apps/web/src/components/ui/display/kbd.stories.tsx
apps/web/src/components/ui/actions/button.tsx
apps/web/src/components/ui/actions/button.stories.tsx
apps/web/src/components/ui/actions/button-link.tsx
apps/web/src/components/consent/preferences-dialog.tsx
apps/web/src/app/*/orgs/*/agenda/_components/agenda-overlays.tsx
apps/web/src/app/*/orgs/*/agenda/_components/agenda-page.tsx
apps/web/src/app/*/orgs/*/agenda/_components/new-appointment-dialog.tsx
apps/web/src/app/*/orgs/*/clients/_components/use-client-actions.tsx
apps/web/src/app/*/orgs/*/services/_components/use-service-actions.tsx
apps/web/src/app/*/orgs/*/forms/_components/form-editor.tsx
apps/web/src/app/*/orgs/*/forms/_components/forms-list.tsx
apps/web/src/app/*/orgs/*/forms/_components/fields/field-settings.tsx
apps/web/src/app/*/orgs/*/forms/_components/fields/field-list.tsx
apps/web/tests/dialog.test.tsx
apps/web/tests/consent-preferences.test.tsx
apps/web/tests/agenda-dialog.test.tsx
apps/web/tests/agenda-harness.tsx
apps/web/tests/agenda-view.test.tsx
apps/web/tests/clients-table.test.tsx
apps/web/tests/clients-view.test.tsx
apps/web/tests/form-dialogs.test.tsx
apps/web/tests/form-editor.test.tsx
apps/web/tests/form-fields.test.tsx
apps/web/tests/record-form.test.tsx
apps/web/tests/record-title.test.tsx
apps/web/tests/services-narrow.test.tsx
apps/web/tests/services-table.test.tsx
apps/web/tests/services-view.test.tsx
docs/architecture/motion.md
docs/specs/SPEC-0001-modelos-de-formulario.md
docs/specs/SPEC-0004-clientes.md
docs/specs/SPEC-0005-servicos.md
docs/specs/SPEC-0014-*.md
docs/specs/SPEC-0020-dialogos-reutilizaveis-animados.md
```

### Contracts, persistence, API

None. No schema, error key, table, migration or endpoint changes. The only web contract that changes is the props of `Dialog`; every addition is optional.

### Web

1. **`dialog.tsx`**
   - New optional props: `width` (`sm` 384 px, `md` 512 px, `lg` 640 px; default `md`), `modal` (default true) and `dismissOnBackdrop` (default true). `dismissible` stays: false while busy, and then the close control is not rendered (R4).
   - Transition: the Base UI backdrop and popup render as `motion.div`, with the portal kept mounted inside `AnimatePresence`, as `dropdown.tsx` does. Opacity 0 to 1 on both, scale 0.96 to 1 on the panel. `durations.normal` with ease-out; under `useReducedMotion`, opacity only, with `durations.instant`. No new timing values.
   - Leaving: it renders `<AnimatePresence propagate>` and passes no child when `open` is false or when `useIsPresent()` is false. The library then keeps the last rendered panel, so its content does not change (AC-19), and Base UI is told it is closed at once, so focus returns and the page is released when the exit starts. While leaving, panel and backdrop are `inert` and take no pointer events (AC-20).
   - Close control: the standard `Button` in its `subtle` style. With `useWideScreen()`, text plus the "Esc" key; otherwise the icon-only × with `aria-label` (R9, R10).
2. **`dialog-focus.ts`** (new), the focus rules of §4 step 6, used by `Dialog` through Base UI's `finalFocus`:
   - On opening it records what has focus. If that is a menu item, it records the button that opened the menu, found through the menu's `aria-labelledby`.
   - On closing it returns that element if it is still on the page. Otherwise it focuses the main heading: the first `main h1`, else the first `h1` outside a dialog (the login, register and create-organization pages have no `main`), else `main`. It gives that element `tabindex="-1"`. If the caller has already moved focus out of the dialog to a field (`formName.taken`), it leaves it there.
   - After closing it watches the page until the user's next press or key. If the address path changes, or the focused element leaves the page and focus is then on nothing (the document body), it focuses the main heading, waiting for the new page's heading if needed (AC-17, -37, -45). If something else has taken focus, such as the settings panel's own rule after a removal, it does nothing.
3. **Hosts that mount a dialog only while open** (`form-editor`, `forms-list`, `use-client-actions`, `use-service-actions`, `agenda-page`) wrap it in `AnimatePresence`, with a key made of the kind of dialog and the record id, so another record starts with an empty name field (AC-40). In `agenda-page`, where a new appointment has no id, the key is a counter that goes up at each opening, so every opening starts a fresh form, as today. Publish, apply, archive, delete, remove-field, leave and service-delete components keep their code.
4. **`use-client-actions.tsx`**: a failed "Inativar" no longer closes its dialog; success and `client.status-unchanged` still do (R11).
5. **`field-settings.tsx`, `field-list.tsx`**: the remove-field dialog is inside the settings panel, and confirming removes that panel, which would cut the exit short. The field leaves the list at once; the panel keeps its last content and closes when the dialog has left. From the confirmation until it closes, the panel is `inert` and its callbacks do nothing, because the removed field's position now belongs to the next field. The panel's own focus rule after a removal stays.
6. **`agenda-overlays.tsx`**: `AgendaDialog` is deleted and `new-appointment-dialog.tsx` uses `Dialog` with `width="sm"`, `modal={false}` and `dismissOnBackdrop={false}`. `AgendaPopover` is not touched. The preview block in the grid is cleared when the dialog starts to leave, not when it is removed. Two forms can overlap for 200 ms, so a leaving form no longer reports a preview, and its cleanup on removal does not clear the new form's.
7. **`preferences-dialog.tsx`**: the native `<dialog>` becomes `Dialog` with `width="lg"` and `dismissOnBackdrop={false}`. Content and texts stay. The draft is reset on every opening, as today. While a save runs, a second press on the save button does nothing.
8. **`kbd.tsx`** (new): the key cap of Figma `1425:1145`, with semantic tokens: sunken surface, border, secondary text, 4 px radius, 12 px monospaced.
9. **`button.tsx`**: keeps the owner's icon-only form, already in the working tree, and gains an optional `shortcut` text shown as a `Kbd` after the label. **`button-link.tsx`**: `text` becomes required again there, since the icon-only form made it optional.
10. **`motion.md`**: the "Dialogs" row leaves the table of differences.
11. **Amendment notes** in SPEC-0001, -0004, -0005 and -0014, as listed in §2.

**i18n**: no new keys. "Fechar"/"Close" is `common.close`; "Esc" is a key name and is not translated.

### Tests

`U` is `tests/dialog.test.tsx` (new, jsdom). `S` is `dialog.stories.tsx` (new, `play` functions in Chromium), for geometry, real timing and computed styles. `C` is `tests/consent-preferences.test.tsx` (new). Each test name starts with its AC id.

| AC | Where | Test |
| --- | --- | --- |
| 01 | S | `opening: backdrop and panel reach full opacity and size 200 ms after the press` |
| 02 | S, U | S: `closing: shrinks to 96% and is removed after 200 ms`; U: `is removed after closing` |
| 03 | U | `with reduced motion only opacity changes, in 100 ms`: records every scale from mount to removal, opening and closing; a control case without reduced motion shows 0.96 |
| 04 | S | `Tab and Shift+Tab stay inside a modal dialog` |
| 05 | U | `closing returns focus to the opening control` |
| 06 | `agenda-dialog` | `the agenda's heading and appointments stay available behind the dialog` |
| 07 | `agenda-dialog` | `a press outside keeps the dialog and its values` |
| 08, 14, 15 | U | `busy: Escape does nothing` · `busy: a backdrop press does nothing` · `busy: no close control until the operation settles` |
| 09 | U | `named by its title and described by its description` |
| 10 | S; `form-dialogs`, `form-fields`, `record-form`, `clients-view`, `services-view`, `agenda-dialog`, C | S: `384, 512 and 640 px at 1280 px wide, screen minus 32 px at 360 px, over the blanket color`; the others, one per dialog: `uses the shared frame at its width` |
| 13 | C | `a backdrop press keeps the preferences and the unsaved choice` |
| 16 | U; `form-dialogs` | U: `after a failure Escape closes it`; the publish dialog after a 500 |
| 17 | `clients-table`, `services-table`, `form-dialogs` (forms list) | `after a delete, focus is on the page heading once the row has left` |
| 18 | U | `opening moves focus inside` |
| 19 | U; `form-dialogs` | U: `title and content stay while leaving`; the publish dialog still shows "Publicando…" |
| 20 | U, C | U: `two quick presses run the action once`; C: `two quick presses on save store the choice once` |
| 21 | U | `reopened while leaving, it is open and its controls work` |
| 22 | U | `the action runs before the exit ends` |
| 23 | S | `long content at 360 × 640: the panel fits with 16 px at each side and the last control can be reached` |
| 24, 25 | U, S | U: `1024 px or more: Fechar Esc, no ×` and `Close Esc`; `under 1024 px: ×, named Fechar` and `Close`; S: both looks |
| 26 | U | `pressing Fechar Esc closes it` |
| 27, 28 | S | `the close control has the subtle button's hover, press and focus looks` · `action buttons have their hover, press, focus and disabled looks` |
| 29, 30 | U; one case per dialog in the files of AC-10 | U: `Escape closes it` · `a backdrop press closes it` |
| 31 | C | `Escape closes the preferences and saves nothing` |
| 32 | `agenda-dialog` | `Voltar returns focus to Novo agendamento` |
| 33 | S | `nonmodal: Tab on the last control leaves the dialog, which stays open` |
| 34 | `clients-table`, `form-dialogs` (forms list) | `cancelling a dialog opened from the row menu focuses the menu button` |
| 35 | `record-form` | `Back, then Cancelar: focus is on the field that had it` |
| 36 | `clients-view` | `after a delete the list opens without waiting for the exit` |
| 37 | U | `when the page changes, focus is on the new page's heading`, with the heading present at once and appearing later |
| 38, 39 | `clients-view` | `409 client.has-history closes the delete dialog` · `a failed Inativar keeps the dialog open, with the toast` |
| 40 | `clients-table`, `services-table`, `form-dialogs` (forms list) | `opened for another record, it names that record and the field is empty` |
| 41, 42 | `form-editor` | `409 form.revision-conflict closes the dialog and shows the message`, `409 formName.taken closes the dialog and focuses Name`; each for publish and apply |
| 43 | `services-view`, `services-table` | `404 service.not-found closes the dialog and reloads` |
| 44 | `agenda-dialog` | `Escape with the client list open closes only the list` |
| 45 | C | `saving on a page with no heading focuses the main region` |

Tests for the plan's own hazards, beyond the criteria:

| Where | Test |
| --- | --- |
| C | `saving on a page with a heading and no main region focuses the heading` (§4 step 6) |
| U | `focus moved elsewhere by the user after closing is left alone` |
| `agenda-dialog` | `reopened from another slot while leaving, it shows that slot's time and empty fields, and its preview stays` |
| `form-fields` | `pressing Remover again while the dialog leaves removes only one field` |
| `form-fields` | `after a removal, focus follows the panel's own rule` |

Every AC is mapped; AC-11 and -12 were removed. **Deferred checks**: none.

**Not covered by CI**: CI runs only the unit tests. AC-01, -04, -23, -27, -28 and -33, and the sizes of AC-10, are tested only in stories, so they run locally (`pnpm --filter web test:storybook`) in step 4, step 7 and at closing. Running the stories in CI is a follow-up, outside this plan.

**Regression** (§2): existing tests of these dialogs change only where they name the close control, where they expect the dialog to be gone in the same tick (now they wait for it), or where focus or a failed "Inativar" changed. Each changed assertion is listed in the final report.

**Manual check** with skill `ui-verify`, in the running app with made-up API answers, in both themes and languages, at 1280 and 360 px: each dialog of §2 opened, closed and cancelled with a real mouse and with the keyboard; the appointment dialog against Figma `1267:2596` at its new width, where Data, Início and Fim share 336 px; a delete that changes page; Back with unsaved changes; the cookie dialog over the banner.

### Sequence

1. **Spikes**, before anything else, in a throwaway story: (a) a menu item opens a dialog, which returns focus to the menu button; (b) `propagate` plays the exit when the host removes the dialog; (c) a caller's focus on a field survives the close.
2. Failing tests: U, C and S, then the new cases in the existing files. They are not committed on their own: each goes in the commit that makes it pass. U, S and the client, service and form cases go in step 4, except AC-39 in step 5; the agenda cases in step 6; C in step 7.
3. `Kbd`, `Button` and `ButtonLink`, with stories. Commit: `feat(web): add key hint and icon-only button`.
4. `Dialog` and `dialog-focus`, the hosts and the existing tests. Commit: `feat(web): animate the shared dialog and restore focus`.
5. Failed "Inativar". Commit: `feat(web): keep the inactivate dialog open after a failure`.
6. Appointment dialog. Commit: `feat(web): use the shared dialog for new appointments`.
7. Cookie preferences. Commit: `feat(web): use the shared dialog for cookie preferences`.
8. Amendment notes and `motion.md`. Commit: `docs(specs): record SPEC-0020 amendments`.

Lint, typecheck and all web tests and stories run after steps 4 and 7. Every commit message ends with `[SPEC-0020]`.

### Risks

| Risk | Cheapest early check |
| --- | --- |
| Base UI returns focus in its own order and overrides the caller's field, or the menu closing after the dialog opens takes focus back. | Spikes (a) and (c). If `finalFocus` is not enough, `dialog-focus` sets focus after the close. |
| The focus watcher takes focus from a user who has already moved on. | It stops at the first press or key. A test in U presses another control before the row leaves. |
| The next page shows a skeleton before its heading. | The watcher waits for the heading; AC-37 tests a late one, and the manual check deletes a client from its page. |
| Many tests expect the dialog to be gone at once. | Step 4 runs all web tests before any other dialog moves. |
| `inert` on a leaving nonmodal dialog, or its backdrop, blocks the agenda for 200 ms. | The agenda tests in step 6; both take no pointer events while leaving. |
| The settings panel loses its anchor when the field leaves before it closes. | Step 4, on wide and narrow screens. The panel keeps the card's last position until it closes. |
| The appointment fields are cramped at 384 px. | Screenshot at the start of step 6, against Figma. If it does not fit, stop and ask the owner. |

### New dependencies

None. `motion` and `@base-ui/react` are already used.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-15 | Draft from the owner's request to centralize and animate dialogs. |
| 0.2 | 2026-12-15 | Revised after the readiness review against Figma and the owner's answers (Q2 to Q5): dialog inventory and widths, blanket backdrop everywhere, transition values, sidebar and cookie close rules, focus, busy and exit behavior. AC-01 to -03 and -06 to -09 reworded; AC-10 to -23 added. Q1 waits for the owner's frames; Q6 and Q7 are new. |
| 0.3 | 2026-12-15 | Owner decisions: Q6 confirmed; "Esc" key hint on wide screens and × on narrow ones (R9, Q8, AC-24 to -26); the standard button for every button in a dialog (R10, AC-27). |
| 0.4 | 2026-12-15 | Owner decisions and frames: sidebar preferences become a menu and leave this spec (R6 and AC-12 removed); the wide close control shows "Fechar" with the "Esc" key; Q1 now covers only the cookie redesign. |
| 0.5 | 2026-12-15 | Second readiness review and owner decisions: Q1 (cookie redesign in its own spec), Q7 (main heading), Q9 (a failed "Inativar" stays open, R11) and the proposed details of Q3, Q4 and Q8 confirmed. Close rules (R12), focus targets, closing by page change and widths on small screens specified; AC-11 became a regression requirement; AC-02, -10, -16, -17, -19, -24, -25 and -27 reworded; AC-28 to -40 added. SPEC-0008 removed from `depends_on`. |
| 0.6 | 2026-12-15 | Re-check fixes, approved by the owner: errors that close a dialog listed in §4 step 7, as today; focus when the opening row leaves after the dialog, and on pages with no heading; Escape closes an open list before the dialog (R12); allowed test changes and planned amendment notes completed (§2). AC-17 and -29 reworded; AC-41 to -45 added. |
| 1.0 | 2026-12-15 | Approved by Joao Izidoro, 2026-12-15, with one wording fix: after a delete, focus falls back to the main region on a page with no heading (§4 step 6), as in AC-45. |
| 1.1 | 2026-12-15 | Implementation plan added (§11), waiting for the owner's approval. No behavior changed. |
| 1.2 | 2026-12-15 | Plan revised after its review: heading lookup on pages without a main region, a fresh appointment form at each opening, an inert settings panel after a removal, a guard on saving cookie preferences, forms list tests, the CI gap and which commit carries each test. No behavior changed. |
| 1.3 | 2026-12-15 | Implementation plan approved by Joao Izidoro, 2026-12-15. |
| 1.4 | 2026-12-16 | Implemented per §11; status stays Approved until the owner accepts it on a running system. AC-03: the 100 ms were measured in a browser and have no automated test (waived by Joao Izidoro, 2026-12-16). The appointment dialog has Data on its own row, not three fields sharing 336 px (owner, 2026-12-16; SPEC-0014 §4.2 step 4) |
| 1.5 | 2026-12-16 | Status Implemented: Joao Izidoro accepted the dialogs, 2026-12-16 |
| 1.6 | 2026-12-16 | R7 amended by SPEC-0022: "Aceitar todos" also closes the cookie preferences. |
