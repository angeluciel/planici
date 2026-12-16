---
id: SPEC-0021
title: Menu de controle da barra lateral
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.7
owner: Joao Izidoro
satisfies: [] # Owner request, 2026-12-15; supports RNF-18 (WCAG 2.1 AA)
depends_on: [SPEC-0008]
phase: MVP
ticket: -
---

# SPEC-0021 — Menu de controle da barra lateral

## 1. Purpose

Choosing how the sidebar behaves takes a full dialog today, for a choice among three options. The owner asked for a small popover instead (2026-12-15), drawn in Figma as `sidebar-behavior` (`1429:28220`). No RFC requirement names this choice; the request is the source.

## 2. Scope

**In scope**
- A menu opened from the "Barra lateral" row of the wide-screen sidebar, replacing the current dialog.
- New names for the three options, in both languages.

**Out of scope**
- What each option does to the sidebar, its widths and its entries: unchanged. SPEC-0008 §2 keeps the three modes as built; their effects are listed in §4.
- The navigation sheet on narrow screens, which does not hold this choice (SPEC-0008 §4, AC-0008-33).
- Where the choice is stored (§9 Q4).
- The shared dialog (SPEC-0020, which excludes this choice).

## 3. Domain rules

- **R1.** There are exactly three options and one is always chosen. A person who never chose has "Abrir ao passar o mouse", as today.
- **R2.** The choice applies at once, without a confirmation, and is remembered in that browser, as today. A choice made before this change is kept. _(amended by SPEC-0022, 2026-12-16: remembered only with "preferências" cookies allowed; otherwise a stored choice is erased and the mode lasts until the page reloads)_
- **R3.** The choice exists only where the sidebar does: screens 48rem wide or more (SPEC-0008).

## 4. Behavior

1. The "Barra lateral" row at the bottom of the sidebar opens the menu. It works the same whether the sidebar shows names or only icons.
2. The menu opens to the right of the row, with its bottom aligned to the row's, and stays inside the window. The page behind is not dimmed.
3. It shows the title "Controle da barra lateral", a divider, and the options in this order. The chosen one has a check. The options have no icon and no description, unlike today's dialog.

| Option (pt-BR) | Option (en-US) | Replaces | Effect, unchanged |
| --- | --- | --- | --- |
| Sempre aberta | Always open | Manter expandido | Icons and names always show. |
| Sempre fechada | Always closed | Manter recolhido | Only icons show. |
| Abrir ao passar o mouse | Open on hover | Expandir ao passar o mouse | Names show while the pointer or the keyboard focus is in the sidebar. |

4. Choosing an option applies it and closes the menu. Choosing the current option only closes it.
5. Escape, a press outside and a second press on the row close the menu without changing the choice. A press outside only closes the menu; it does not activate what is under it.
6. Arrow keys move between options, and Enter or Space chooses. When the menu closes by keyboard, focus returns to the row. After it closes by pointer or touch, the sidebar is not kept open by focus: in "Abrir ao passar o mouse" it shows only icons once the pointer is outside it.
7. In "Abrir ao passar o mouse", the sidebar keeps showing names while the menu is open, whether it was opened by mouse, touch or keyboard, so the menu does not move away from its row when the pointer leaves the sidebar.
8. If the window becomes narrower than 48rem while the menu is open, the menu closes with the sidebar. Where focus goes is left to the browser, as today.
9. The menu opens and closes with the same transition as the app's other menus, and without movement under reduced motion.

## 5. Permissions and tenant isolation

None. The choice belongs to the browser, holds no tenant data and sends no request. Anyone who sees the sidebar can change it.

## 6. Errors

No error statuses or keys. If the browser refuses to store the choice, it still applies until the page is reloaded or the person leaves the organization's pages, with no message, as today.

## 7. Contract impact

None: no request, response or stored value changes.

## 8. UI states

| State | Behavior | Copy |
| --- | --- | --- |
| Row | Visible text "Barra lateral"; with the sidebar closed, only the icon. Its accessible name is the menu's title, and it says whether the menu is open. On hover it shows that name as a tooltip, as today. | "Barra lateral" / "Sidebar" |
| Open | Title, divider and three options | "Controle da barra lateral" / "Sidebar control"; options in §4 |
| Option chosen | Check at the right, also announced as selected | — |
| Option highlighted or pressed | The app's standard menu item styles | — |
| Loading, empty, error, disabled | — | — |

The texts used only by the dialog are removed: its description, the three option descriptions, "Concluído", the two close labels and the group label "Modo no computador".

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~The wording differs from Figma: "Controle da Sidebar", "Sempre Aberta", "Sempre Fechada" and "Abrir com o ponteiro do Mouse". Use the wording of §4?~~ | **Decided (owner, 2026-12-15):** yes, the wording of §4, in both languages. | - |
| 2 | ~~Figma shows the menu alone, not its place on the screen. Is §4 step 2 right?~~ | **Decided (owner, 2026-12-15):** yes, to the right of the row, bottoms aligned. | - |
| 3 | ~~The option descriptions go away. One said that "Expandir ao passar o mouse" also reacts to the keyboard. Is losing that acceptable?~~ | **Decided (owner, 2026-12-15, with the approval):** yes. The behavior stays; keyboard users see it as soon as they reach the sidebar. | - |
| 4 | This choice is remembered even when the person refused "preferências" cookies, while the theme is not (SPEC-0008). Should both follow the same rule? | Yes, but in the cookie preferences spec, not here. This spec changes nothing about it. | - |

## 10. Acceptance criteria

```gherkin
AC-0021-01
Given a wide screen with the sidebar shown
When  the user presses the "Barra lateral" row
Then  a menu opens to the right of the row, with its bottom aligned to the row's and entirely inside the window
And   no dialog appears and the page is not dimmed
```

```gherkin
AC-0021-02
Given the app in pt-BR
When  the menu is open
Then  it shows "Controle da barra lateral" and the options "Sempre aberta", "Sempre fechada" and "Abrir ao passar o mouse", in that order
```

```gherkin
AC-0021-03
Given the app in en-US
When  the menu is open
Then  it shows "Sidebar control" and the options "Always open", "Always closed" and "Open on hover", in that order
```

```gherkin
AC-0021-04
Given a browser where no choice was made
When  the user opens the menu
Then  only "Abrir ao passar o mouse" is checked
```

```gherkin
AC-0021-05
Given the menu is open
When  the user chooses "Sempre aberta"
Then  the menu closes and the sidebar shows icons and names, with the pointer and focus anywhere
```

```gherkin
AC-0021-06
Given the menu is open
When  the user chooses "Sempre fechada"
Then  the menu closes and the sidebar shows only icons, even with the pointer over it
```

```gherkin
AC-0021-07
Given the menu is open
When  the user chooses "Abrir ao passar o mouse"
Then  the menu closes, and the sidebar shows names only while the pointer or the keyboard focus is in it
```

```gherkin
AC-0021-08
Given "preferências" cookies are allowed (SPEC-0022) and the user chose "Sempre aberta"
When  the page is reloaded and the menu is opened
Then  the sidebar shows icons and names, and "Sempre aberta" is checked
```

```gherkin
AC-0021-09
Given "preferências" cookies are allowed (SPEC-0022) and a browser that remembered "Manter recolhido" before this change
When  the user opens the app and the menu
Then  the sidebar shows only icons, and "Sempre fechada" is checked
```

```gherkin
AC-0021-10
Given the menu is open with "Sempre aberta" checked
When  the user presses Escape
Then  the menu closes, the choice is unchanged and focus is on the "Barra lateral" row
```

```gherkin
AC-0021-11
Given the menu is open
When  the user presses outside it
Then  the menu closes and the choice is unchanged
```

```gherkin
AC-0021-12
Given focus is on the "Barra lateral" row
When  the user opens the menu, moves with the arrow keys to "Sempre fechada" and presses Enter
Then  "Sempre fechada" is applied, the menu closes and focus is on the row
```

```gherkin
AC-0021-13
Given "Abrir ao passar o mouse" is chosen and the sidebar is showing names because the pointer is over it
When  the user opens the menu and moves the pointer onto it
Then  the sidebar keeps showing names until the menu closes
```

```gherkin
AC-0021-14
Given the menu is open
When  the window becomes narrower than 48rem
Then  the menu closes
```

```gherkin
AC-0021-15
Given the menu is open
When  assistive technology reads it
Then  it announces a menu named "Controle da barra lateral" with three options, one of them selected
```

```gherkin
AC-0021-16
Given the browser refuses to store data
When  the user chooses "Sempre fechada"
Then  the sidebar shows only icons, and no error is shown
```

```gherkin
AC-0021-17
Given the user prefers reduced motion
When  the menu opens or closes
Then  it appears or disappears without changing size or position
```

```gherkin
AC-0021-18
Given "Abrir ao passar o mouse" is chosen and the menu was opened with the mouse
When  the user chooses an option that keeps that mode, or presses outside the menu, with the pointer outside the sidebar
Then  the menu closes and the sidebar shows only icons
```

```gherkin
AC-0021-19
Given "Sempre fechada" is chosen, so the sidebar shows only icons
When  the user presses the row's icon
Then  the menu opens with "Sempre fechada" checked, and the sidebar still shows only icons
```

```gherkin
AC-0021-20
Given the menu is open
When  the user presses the "Barra lateral" row again
Then  the menu closes and the choice is unchanged
```

```gherkin
AC-0021-21
Given the menu is open with "Sempre aberta" checked
When  the user chooses "Sempre aberta"
Then  the menu closes and the sidebar still shows icons and names
```

```gherkin
AC-0021-22
Given the sidebar is shown
When  assistive technology reads the "Barra lateral" row
Then  it announces a button named "Controle da barra lateral" that opens a menu, and whether that menu is open
```

```gherkin
AC-0021-23
Given the menu is open and a navigation entry is outside it
When  the user presses that entry
Then  the menu closes and the page does not change
```

## 11. Implementation plan

Web only. The app's shared dropdown menu replaces the dialog; in the shared menu only the source of its timing changes (item 7).

```scope
apps/web/src/app/*/orgs/_components/shell.tsx
apps/web/src/app/*/orgs/_components/sidebar/sidebar.tsx
apps/web/src/app/*/orgs/_components/sidebar/sidebar-mode-dialog.tsx
apps/web/src/app/*/orgs/_components/sidebar/sidebar-mode-menu.tsx
apps/web/src/app/*/orgs/_components/sidebar/sidebar.stories.tsx
apps/web/src/utils/motion.ts
apps/web/src/components/ui/overlays/dropdown.tsx
apps/web/tests/sidebar-mode-menu.test.tsx
apps/web/tests/nav-sheet.test.tsx
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
docs/specs/SPEC-0021-menu-da-barra-lateral.md
```

### Contracts, persistence, API

None. No schema, table, migration or endpoint changes. The stored key `planici:sidebar-mode` and its values `expanded`, `collapsed` and `hover` stay, so `use-sidebar-mode.ts` is not touched (R1, R2, AC-0021-09).

### Web

1. **`sidebar-mode-menu.tsx`** (new), built on `components/ui/overlays/dropdown.tsx`. Three parts, so the options are not React children of the `aside`:
   - `SidebarModeMenu`: the menu root, controlled by `open` and `onOpenChange`. It wraps only the wide-screen `div` and the options, not the navigation `Sheet`, which stays outside the menu's context.
   - `SidebarModeTrigger`: the row, inside the `aside`. A bare `DropdownMenuTrigger` with the current row's classes and icon, `aria-label` and `title` set to `shell.sidebar.title`, and the visible `shell.sidebar.label` (screen-reader only when the sidebar shows icons).
   - `SidebarModeOptions`: `DropdownMenuContent` with `side="right"`, `align="end"`, `w-64` (256 px, Figma `1429:28220`), holding a group with the label, a separator and a radio group in the order `expanded`, `collapsed`, `hover`. Items use `closeOnClick` and are 36 px tall, as in Figma.
2. **`sidebar.tsx`**:
   - New `menuOpen` state. `expanded` becomes `mode === "expanded" || (mode === "hover" && (hovered || focused || menuOpen))` (§4 step 7).
   - `SidebarModeOptions` is rendered beside the `aside`, not inside it. React events bubble through portals, so options inside the `aside` would set `hovered` and `focused` from the menu and leave them set after it closes.
   - Focus after closing (§4 step 6). Base UI reports an empty close type for any press on an option, so `finalFocus` cannot tell Enter from a mouse by itself. `onOpenChange` therefore stores in a ref whether the close came from the keyboard: reason `escape-key`, or an item or trigger press whose event has `detail === 0`. `finalFocus` reads that ref and returns focus to the row only then.
   - On any other close, the row is also blurred if it is the active element: a mouse press on the row focuses it, and that alone would hold the sidebar open.
   - The menu closes when the screen stops being wide: `open={menuOpen && wide}`, and an effect runs `if (!wide) setMenuOpen(false)`. Resetting on widening instead would reopen the menu for one render.
3. **`shell.tsx`**: `isolate` on the root `div`. The menu's click blocker has no z-index, and the sidebar is `z-40` in the same stacking context, so today its links would still receive a press outside the menu (AC-0021-23). With `isolate`, whatever is portaled out of the shell sits above all of it. No other layout effect is expected.
4. **`sidebar-mode-dialog.tsx`**: deleted.
5. **i18n**, `shell.sidebar` in both languages:

| Key | pt-BR | en-US |
| --- | --- | --- |
| `label` (unchanged) | Barra lateral | Sidebar |
| `title` (new) | Controle da barra lateral | Sidebar control |
| `modes.expanded` (now a text) | Sempre aberta | Always open |
| `modes.collapsed` (now a text) | Sempre fechada | Always closed |
| `modes.hover` (now a text) | Abrir ao passar o mouse | Open on hover |

   Removed: `behavior`, `description`, `legend`, `close`, `closeBackdrop`, `done`, and each mode's `label` and `description`. Only the deleted dialog and one test in `nav-sheet.test.tsx` read them.

6. **`utils/motion.ts`** (owner, 2026-12-15): the single source of animation timings, brought in line with `docs/architecture/motion.md`. Nothing used it before. `normal` goes from 250 to 200 ms, `slow` and `reveal` are removed, and the springs are set by visual duration with a bounce of at most 0.15. The sidebar's width transition takes `durations.normal` from it, so it goes from 150 to 200 ms.
7. **`components/ui/overlays/dropdown.tsx`** (owner, 2026-12-15): its transition becomes `springs.smooth` instead of its own stiffness and damping. This applies to every dropdown in the app; nothing else in the file changes.

The menu keeps the shared menu's default modal behavior: with the `isolate` of item 3, a press outside is absorbed and closes it (§4 step 5). Its transition and reduced-motion version also come from the shared menu (§4 step 9).

### Tests

- **Unit**: `apps/web/tests/sidebar-mode-menu.test.tsx`, jsdom, with `shell-harness.tsx` unchanged.
- **Story**: `sidebar.stories.tsx`, `play` functions in Chromium (`test:storybook`), for what jsdom cannot show: geometry, what is under a point, and focus moved by a press. It renders `AppShell` if its header runs in Storybook. Otherwise it renders `Sidebar` in an `isolate` container, which does not prove the real shell; the real-app check of AC-0021-23 is mandatory either way. It sets `parameters.nextjs.navigation.segments` and an explicit window of 1280 × 800.
- **Presses in the unit tests**: `press()` of `shell-harness.tsx` sends `detail: 0` and no pointer type, which reads as the keyboard. Tests of a mouse press use a local helper: `pointerDown` with `pointerType: "mouse"`, `mouseDown`, then `click` with `detail: 1`.

Each test name starts with its AC ID.

| AC | Where | Test name |
| --- | --- | --- |
| AC-0021-01 | unit; story `Open` | unit: `the row opens a menu and no dialog`; story: `right of the row, bottoms aligned, inside the window` |
| AC-0021-02 | unit | `pt-BR title and options in order` |
| AC-0021-03 | unit | `en-US title and options in order` |
| AC-0021-04 | unit | `without a stored choice only Abrir ao passar o mouse is checked` |
| AC-0021-05 | unit | `Sempre aberta closes the menu and shows names without pointer or focus` |
| AC-0021-06 | unit | `Sempre fechada closes the menu and shows only icons under the pointer` |
| AC-0021-07 | unit | `Abrir ao passar o mouse shows names only with the pointer or focus inside` |
| AC-0021-08 | unit | `Sempre aberta survives a remount` |
| AC-0021-09 | unit | `a stored "collapsed" shows only icons and checks Sempre fechada` |
| AC-0021-10 | unit | `Escape keeps the choice and returns focus to the row` |
| AC-0021-11 | unit | `an outside press keeps the choice` |
| AC-0021-12 | unit | `arrow keys and Enter choose Sempre fechada and focus returns to the row` |
| AC-0021-13 | unit | `names stay while the pointer is on the menu` |
| AC-0021-14 | unit | `narrowing closes the menu, and widening does not reopen it` |
| AC-0021-15 | unit | `a menu named Controle da barra lateral with three radio options, one checked` |
| AC-0021-16 | unit | `a storage failure still applies Sempre fechada and shows no alert` |
| AC-0021-17 | unit | `with reduced motion the menu has no scale` (`useReducedMotion` mocked, switchable per test). Read right after opening and while closing; a control case without reduced motion shows `scale(0.96)` |
| AC-0021-18 | unit | `after a pointer choice or outside press only icons show` (mouse helper; the pointer enters an option first) |
| AC-0021-19 | unit | `opens from the icon with Sempre fechada, still only icons` |
| AC-0021-20 | unit; story `SecondPress` | unit: `a second press on the row closes it and keeps the choice`; story: `with the pointer moved away afterwards, the sidebar shows only icons` |
| AC-0021-21 | unit | `choosing the current option only closes it` |
| AC-0021-22 | unit | `the row's name, aria-haspopup and aria-expanded` |
| AC-0021-23 | story `Open` | `a press at a navigation entry closes the menu and does not activate the entry`: the element under that point is not the entry; pressing it closes the menu and the link gets no click |

Manual check with skill `ui-verify`, in both themes and both languages, against Figma `1429:28220`: in the running app, a real mouse for AC-0021-07, -13, -18, -20 and -23, and touch emulation for AC-0021-23 and §4 step 7. Because of `isolate`, also open the organization and account menus, a dialog, the agenda popover, a toast and the cookie banner, and compare with today. Screenshots are the evidence.

Deferred checks: none. Regression: in `nav-sheet.test.tsx` only the en-US test changes. It expects the button "Sidebar control" instead of "Sidebar behavior", and loses its two checks of the closed dialog ("Keep expanded", "Done"), which AC-0021-03 replaces. Every other test there passes unchanged.

### Sequence

1. Failing tests: `sidebar-mode-menu.test.tsx`, starting with AC-0021-12 and -18, and the en-US test of `nav-sheet.test.tsx`.
2. Texts in both languages, the new menu, `sidebar.tsx`, `shell.tsx`, and removal of the dialog. One commit: the removed texts and the dialog that reads them cannot be split.
3. Story with its checks, then `ui-verify`.
4. `pnpm --filter @planici/i18n build`, then web lint, typecheck, `test` and `test:storybook`.

### Risks

| Risk | Cheapest early check |
| --- | --- |
| The `detail === 0` signal may not separate keyboard from pointer in every browser or with a screen reader. | AC-0021-12 and -18 first, then a real keyboard and mouse in step 3. |
| `isolate` changes how something else stacks over the shell. | The overlay comparison of the manual check. If something breaks, stop and report it. |
| After a pointer close, focus or hover state stays set and the sidebar does not shrink. | AC-0021-18 and the story `SecondPress`, then a real mouse in step 3. |
| The row widens as the menu opens by touch, and the menu jumps. | Touch emulation in step 3. The menu follows its row while it is open. |
| `sidebar.stories.tsx` is the first story to set route segments, and the shell's header may not run in Storybook. | Build the story first in step 3. If it cannot run, AC-0021-01 and -23 and the story part of -20 fall back to the manual check, reported as such. |

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-15 | Draft from the owner's request and the Figma frame `1429:28220`. |
| 0.2 | 2026-12-15 | Readiness review and owner decisions Q1 (wording) and Q2 (position): focus after a pointer close, sidebar width while the menu is open, how long an unstored choice lasts, removed texts; AC-01 and -07 reworded, AC-18 to -23 added. |
| 1.0 | 2026-12-15 | Approved by Joao Izidoro, 2026-12-15, including the removal of the option descriptions (Q3). Q4 is left to the cookie preferences spec. |
| 1.1 | 2026-12-15 | Implementation plan added (§11), waiting for the owner's approval. No behavior changed. |
| 1.2 | 2026-12-15 | Plan revised after its review: `shell.tsx` and `nav-sheet.test.tsx` in scope, focus after closing decided by the plan, press helper, stronger checks for AC-17, -18, -20 and -23. No behavior changed. |
| 1.3 | 2026-12-15 | Plan approved by Joao Izidoro, 2026-12-15. |
| 1.4 | 2026-12-15 | Owner instruction during implementation: animation timings come from `utils/motion.ts`, adjusted to the motion guidelines. Then the shared dropdown takes its timing from there too. Both files added to the scope; plan items 6 and 7. |
| 1.5 | 2026-12-15 | Implemented and reviewed: AC-0021-01 to -23 pass in unit tests and stories, and the manual check of §11 was done in the running app with made-up API answers. `status` stays Approved until the owner accepts the behavior on a running system. |
| 1.6 | 2026-12-15 | Behavior accepted by Joao Izidoro, 2026-12-15. Status: Implemented. No deferred criteria. |
| 1.7 | 2026-12-16 | R2, AC-08 and AC-09 amended by SPEC-0022: the choice is remembered only with "preferências" cookies allowed. |
