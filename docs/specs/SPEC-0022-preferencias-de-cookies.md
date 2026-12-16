---
id: SPEC-0022
title: Preferências de cookies
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.6
owner: Joao Izidoro
satisfies: [] # Owner request, 2026-12-15 (SPEC-0020 §9 Q1); supports RNF-15 (consent) and RNF-18 (WCAG 2.1 AA)
depends_on: [SPEC-0008, SPEC-0013, SPEC-0020, SPEC-0021]
phase: MVP
ticket: -
---

# SPEC-0022 — Preferências de cookies

## 1. Purpose

The cookie preferences show every category and every table at once, which makes a long dialog, hardest to read on a phone. The owner drew a new version in Figma with collapsible categories and an "accept all" button. No RFC requirement names this dialog. It supports RNF-15 (RFC §2, "LGPD e Privacidade"), under which nothing is shared with third parties without consent, and RNF-18 (accessibility).

Figma, file `rWWne0gLS6YsVEuz4c7Amg`: wide `1424:12892` ("Analíticos" open) and `1431:13026` ("Essenciais" open); narrow `1431:18980` and `1431:19193`.

## 2. Scope

**In scope**
- The content of the cookie preferences dialog: texts, collapsible categories, their cookie lists, and the buttons that accept all and confirm.
- A "Marketing" category, shown as not in use yet (§9 Q1).
- The banner's description, which must name marketing too, since its "Aceitar todos" now covers it (§9 Q11).
- Listing every cookie and stored setting the app really uses (§9 Q9).
- Remembering the sidebar choice only with "preferências" allowed, as SPEC-0021 §9 Q4 left to this spec (§9 Q8).

**Out of scope**
- The dialog's frame, width, transition, close control, backdrop and focus: SPEC-0020 (R7, R9, §4).
- The rest of the cookie banner: its title, its three buttons and when it shows.
- Any marketing cookie. Before the first one is used, the Privacy Policy needs a new version and people are asked again (R5).
- The text of the Privacy Policy. A new version is the owner's to write and follows SPEC-0013 (§9 Q9).
- Any analytics tool. None is in use today.
- Keeping a record of the choice on the server.

**Amends** (notes added to those specs when this one is implemented)
- SPEC-0020 R7: "Aceitar todos" also closes the cookie preferences.
- SPEC-0021 R2, AC-0021-08 and AC-0021-09: the sidebar choice is remembered only with "preferências" allowed (R6).

## 3. Domain rules

- **R1.** An optional category is off until the person turns it on. Opening the dialog never turns one on (§9 Q3).
- **R2.** Necessary cookies are always on and cannot be turned off. The dialog says so in text, not only with a disabled switch.
- **R3.** The dialog has no button that refuses everything, by owner decision (§9 Q2). To refuse, the person leaves or turns the switches off and confirms, or uses "Rejeitar todos" in the banner.
- **R4.** Every cookie or stored setting the app uses is listed under its category with its purpose and duration (§9 Q9).
- **R5.** A category with no cookies says so (§9 Q1). Permission given to "Marketing" before it has any cookie does not cover the first real one: people are asked again then (§9 Q11).
- **R6.** Settings under "preferências" are remembered between visits only while that category is allowed. This holds for the theme today (SPEC-0008, AC-0008-26 and -27) and, with this spec, for the sidebar choice (§9 Q8). Someone who has made no cookie choice counts as not having allowed it (§9 Q12).
- **R7.** Nothing changes in how a choice is kept: in the browser, for 12 months. Choices already made stay valid, with "Marketing" refused, and nobody is asked again by this change.

## 4. Behavior

1. The dialog opens from "Personalizar" in the banner and from "Preferências de cookies" in the footer, as today. Every opening starts from the saved choice, or from everything optional off if there is none.
2. From top to bottom it shows: the title and the close control; a subtitle; a paragraph with a link to the Privacy Policy; the heading "Categorias" with the button "Aceitar todos"; the categories; and "Confirmar" at the end. Texts are in §8.
3. The link opens the Privacy Policy in the page's language, in a new tab, so a choice not yet saved is not lost.
4. The categories are, in Figma's order: "Análise", "Necessários", "Preferências", "Marketing". Each is a card with a button that opens and closes it, its name, and its switch. "Necessários" also shows "Sempre ativo", and its switch is on and cannot be changed.
5. All cards start closed (§9 Q5). Pressing a card's name or arrow opens or closes that card only; others stay as they are. Pressing a switch does not open or close the card.
6. An open card shows the category's description and then its cookies. From 640 px wide they are a table with the columns "Cookie", "Finalidade" and "Duração". Below that, each cookie shows its name and duration on one line and its purpose under them. A category with none says "Nenhum cookie desta categoria está em uso no momento."
7. Opening and closing a card takes 200 ms. With reduced motion the card changes at once.
8. "Confirmar" saves the switches as they are and closes the dialog.
9. "Aceitar todos" allows every optional category, "Marketing" included, saves and closes, as in the banner (§9 Q4). The banner's "Rejeitar todos" refuses every one.
10. Closing with the close control or Escape saves nothing (SPEC-0020 R7).
11. After any save the banner, if shown, goes away.
12. If the browser refuses to store the choice, the dialog stays open, keeps the switches, and says "Não foi possível salvar suas preferências. Tente novamente." The choice in effect does not change (§9 Q7). This holds for "Confirmar" and "Aceitar todos"; after a failed "Aceitar todos" the switches are as they were before the press. The banner's own buttons stay as today: if storing fails, the banner stays and no message shows.
13. When the dialog is taller than the screen, it scrolls inside itself.
14. With "preferências" allowed, the sidebar choice is remembered between visits. Without it, the choice holds until the page is reloaded, and then the sidebar returns to "Abrir ao passar o mouse". A remembered sidebar choice is erased when the category is refused, and also on the next visit of someone who refused it earlier or never answered, as already happens with the theme. When the category becomes allowed, the sidebar choice in use at that moment is remembered from then on.

## 5. Permissions and tenant isolation

Not applicable. The dialog is the same for visitors and signed-in people, and the choice belongs to the browser, not to a tenant or an account. No tenant data is read or written.

## 6. Errors

No request is sent and no API error key is added. The only failure the dialog shows is §4 step 12, with `consent.dialog.save-error`.

## 7. Contract impact

No API contract changes. The choice saved in the browser gains "Marketing", allowed or refused. One saved before this change has no value for it and counts as refused. Breaking: no.

## 8. UI states

| State | What shows | Copy key |
| --- | --- | --- |
| Loading | Never: the choice is known when the page loads | — |
| Card closed | Arrow pointing right, name, switch | `consent.categories.*.name` |
| Card open | Arrow pointing down, description, cookies | `consent.categories.*.description`, `consent.cookies.*` |
| Category with no cookies | The empty text | `consent.dialog.cookie-table.none` |
| Always on | "Sempre ativo" and a locked switch | `consent.dialog.always-on` |
| Save failed | The error text above "Confirmar", announced to screen readers | `consent.dialog.save-error` |
| Success | The dialog closes; no message | — |

Texts, pt-BR / en-US (§9 Q6):

| Key | pt-BR | en-US |
| --- | --- | --- |
| `consent.dialog.title` | Escolha como podemos usar as suas informações | Choose how we can use your information |
| `consent.dialog.subtitle` (new) | Privacidade e cookies | Privacy and cookies |
| `consent.dialog.description` | Aqui você decide quais cookies o Planici pode usar. Os necessários ficam sempre ativos, porque sem eles o Planici não funciona. Saiba mais na nossa Política de Privacidade. | Here you decide which cookies Planici can use. Necessary ones are always on, because Planici cannot work without them. Learn more in our Privacy Policy. |
| `consent.dialog.categories` (new) | Categorias | Categories |
| `consent.dialog.save` | Confirmar | Confirm |
| `consent.dialog.save-error` (new) | Não foi possível salvar suas preferências. Tente novamente. | Could not save your preferences. Try again. |
| `consent.banner.accept-all` | Aceitar todos (reused) | Accept all (reused) |
| `consent.categories.marketing.name` (new) | Marketing | Marketing |
| `consent.categories.marketing.description` (new) | Ajudam a divulgar o Planici e a medir o resultado de campanhas. | Help us promote Planici and measure how campaigns perform. |
| `consent.categories.analytics.description` | Ajudam a entender erros e uso do produto para melhorá-lo. | Help us understand errors and product usage so we can improve it. |
| `consent.banner.description` | Usamos cookies necessários para manter o Planici funcionando. Com sua permissão, também usamos cookies de preferências e poderemos usar cookies de análise e de marketing. | We use necessary cookies to keep Planici working. With your permission, we also use preference cookies and may use analytics and marketing cookies. |

The other category names and descriptions stay as they are today.

Cookies and stored settings to list. Those marked * are missing today (§9 Q9); the duration of `NEXT_LOCALE` is corrected (§9 Q13):

| Name | Category | Purpose (pt-BR) | Duration (pt-BR) | Purpose (en-US) | Duration (en-US) |
| --- | --- | --- | --- | --- | --- |
| `token` | Necessários | Mantém você autenticado na sua conta. | Até a sessão expirar | Keeps you signed in to your account. | Until the session expires |
| `refreshToken` * | Necessários | Renova sua sessão sem pedir a senha de novo. | Até você sair ou fechar o navegador; 30 dias se escolher continuar conectado | Renews your session without asking for your password again. | Until you sign out or close the browser; 30 days if you choose to stay signed in |
| `rememberMe` * | Necessários | Guarda se você escolheu continuar conectado. | Até você sair ou fechar o navegador; 30 dias se escolher continuar conectado | Stores whether you chose to stay signed in. | Until you sign out or close the browser; 30 days if you choose to stay signed in |
| `tenantId` * | Necessários | Guarda a organização em que você está trabalhando. | Até você sair ou fechar o navegador; 1 ano se escolher continuar conectado | Stores the organization you are working in. | Until you sign out or close the browser; 1 year if you choose to stay signed in |
| `planici_register_draft` * | Necessários | Guarda o e-mail e os dados de perfil enquanto você faz o cadastro (armazenamento da aba do navegador). | Até você concluir o cadastro ou fechar a aba | Stores your e-mail and profile details while you sign up (browser tab storage). | Until you finish signing up or close the tab |
| `NEXT_LOCALE` | Necessários | Guarda o idioma escolhido. | Até você fechar o navegador | Stores your selected language. | Until you close the browser |
| `planici_consent` | Necessários | Registra sua escolha de cookies. | 12 meses | Records your cookie preferences. | 12 months |
| `g_state` * | Necessários | Guarda que você fechou a janela de login do Google. | 6 meses | Stores that you closed the Google sign-in window. | 6 months |
| `cf_clearance` * | Necessários | Registra que você passou pela verificação de segurança do site, feita pela Cloudflare. | 1 ano | Records that you passed the site's security check, run by Cloudflare. | 1 year |
| `theme` | Preferências | Guarda a preferência de tema claro ou escuro (armazenamento local do navegador). | Até você limpar os dados do site | Stores your light or dark mode preference in your browser's local storage. | Until you clear the site's data |
| `planici:sidebar-mode` * | Preferências | Guarda como a barra lateral se comporta (armazenamento local do navegador). | Até você limpar os dados do site | Stores how the sidebar behaves in your browser's local storage. | Until you clear the site's data |

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~Figma adds a "Marketing" category. The app has no marketing cookie, and the Privacy Policy says it uses none for advertising. Show it?~~ | **Decided (owner, 2026-12-16):** keep it, and say it is not in use yet. The category is off by default and its card says no cookie is in use. | — |
| 2 | ~~Figma has "Aceitar Todos" in the dialog but no way to refuse all. The banner has both. Add "Rejeitar todos"?~~ | **Decided (owner, 2026-12-16):** no, its absence is intentional. Refusing stays possible as in R3. Noted risk: the LGPD expects refusing and withdrawing to be easy, and here withdrawing takes one switch per category plus "Confirmar". | — |
| 3 | ~~Figma shows "Analíticos" already on. Is that only an example?~~ | **Decided (owner, 2026-12-16):** yes, an example. Optional categories start off (R1), as today. | — |
| 4 | ~~Does "Aceitar todos" save and close at once, or only turn the switches on until "Confirmar"?~~ | **Decided (owner, 2026-12-16):** save and close at once, as in the banner. | — |
| 5 | ~~Figma shows one card open per frame. Do all start closed, and can several be open together?~~ | **Decided (owner, 2026-12-16):** all start closed and several can be open. | — |
| 6 | ~~Figma's texts: the paragraph "Ooi! Estou muito feliz de ver você por aqui. Gostaria de te informar sobre nossos termos de privacidade…", the heading "Propósitos" and the names "Essenciais" and "Analíticos". Use them as drawn?~~ | **Decided (owner, 2026-12-16):** keep Figma's title. For the rest use §8: the paragraph says what the person decides here, in the tone of the rest of the app, and the names stay "Necessários" and "Análise", the ones in the banner and the Privacy Policy. | — |
| 7 | ~~Nothing happens today, and nothing is said, if the browser refuses to store the choice. Is §4 step 12 right?~~ | **Decided (owner, 2026-12-16):** yes. | — |
| 8 | ~~SPEC-0021 Q4: the sidebar choice is remembered even when "preferências" was refused, while the theme is not. Follow the same rule?~~ | **Decided (owner, 2026-12-16):** yes (R6). People who refused lose the remembered sidebar choice on their next visit. | — |
| 9 | ~~The app sets `refreshToken`, `rememberMe`, `tenantId` and the sidebar choice, but neither the dialog nor the Privacy Policy lists them. List them?~~ | **Decided (owner, 2026-12-16):** in the dialog, yes, in this spec. The Privacy Policy needs a new version with the same rows, written by the owner under SPEC-0013; release both together so they do not disagree. | — |
| 10 | ~~Figma's dialog is 662 px wide; SPEC-0020 set 640 px.~~ | **Decided (owner, 2026-12-16):** keep 640 px. | — |
| 11 | ~~The banner asks permission for "preferências" and "análise" only, but its "Aceitar todos" would now allow "Marketing" too.~~ | **Decided (owner, 2026-12-16):** yes, name marketing in the banner's description (§8), and ask again before the first real marketing cookie (R5). Otherwise people would allow something nobody told them about. | — |
| 12 | ~~What about someone who never answered the banner, and a sidebar mode chosen before "preferências" is allowed?~~ | **Decided (owner, 2026-12-16):** no answer counts as not allowed, as with the theme, so a sidebar choice already remembered is erased. Once the category is allowed, the mode in use is remembered. | — |
| 13 | ~~The dialog and the Privacy Policy say the language cookie lasts 1 year, but it ends when the browser closes. Correct the text or the cookie?~~ | **Decided (owner, 2026-12-16):** correct the text. The Privacy Policy's new version (Q9) corrects it too and adds the sign-up draft. | — |
| 14 | ~~Production also sets `g_state` (Google sign-in) and `cf_clearance` (Cloudflare). Where do they go?~~ | **Decided (owner, 2026-12-16):** under "Necessários", with the texts in §8. The Privacy Policy's new version lists them too. | — |

## 10. Acceptance criteria

"The dialog" is the cookie preferences dialog. Unless stated, the page is in pt-BR, 1280 px wide, and no choice was saved.

```gherkin
AC-0022-01
When  the dialog opens
Then  it shows the title, subtitle, paragraph and "Categorias" heading of §8
And   the categories "Análise", "Necessários", "Preferências" and "Marketing", in this order
And   the button "Aceitar todos", and no button "Rejeitar todos"
```

```gherkin
AC-0022-02
Given the page is in en-US
When  the dialog opens
Then  its texts are the en-US texts of §8
```

```gherkin
AC-0022-03
When  the dialog opens
Then  every card is closed
And   the switches of "Análise", "Preferências" and "Marketing" are off
```

```gherkin
AC-0022-04
Given a saved choice that allows "Preferências" and refuses "Análise"
When  the dialog opens
Then  the switch of "Preferências" is on and the switch of "Análise" is off
```

```gherkin
AC-0022-05
Given the dialog is open
Then  "Necessários" shows "Sempre ativo" and its switch is on
```

```gherkin
AC-0022-06
Given the dialog is open
When  the user presses the switch of "Necessários"
Then  it stays on
```

```gherkin
AC-0022-07
Given every card is closed
When  the user presses the name "Necessários"
Then  that card opens with its description and cookies
And   the other cards stay closed
```

```gherkin
AC-0022-08
Given the card "Necessários" is open
When  the user presses its name again
Then  the card closes
```

```gherkin
AC-0022-09
Given the card "Necessários" is open
When  the user opens the card "Preferências"
Then  both are open
```

```gherkin
AC-0022-10
Given the card "Análise" is closed
When  the user presses its switch
Then  the switch is on and the card stays closed
```

```gherkin
AC-0022-11
Given the dialog is open
When  the user reaches a card's name with the keyboard and presses Enter or Space
Then  the card opens
And   assistive technology reads the name with its state, open or closed
```

```gherkin
AC-0022-12
Given the dialog is open
When  the user opens the card <category>
Then  it shows "Nenhum cookie desta categoria está em uso no momento."

Examples:
  | category  |
  | Análise   |
  | Marketing |
```

```gherkin
AC-0022-13
Given the dialog is open
When  the user opens the card "Necessários"
Then  it lists exactly the cookies §8 gives for that category, each with its purpose and duration
```

```gherkin
AC-0022-14
Given the dialog is open
When  the user opens the card "Preferências"
Then  it lists exactly the settings §8 gives for that category, each with its purpose and duration
```

```gherkin
AC-0022-15
Given a page 360 px wide and the card "Necessários" open
Then  each cookie shows its name and duration on one line and its purpose below
And   nothing in the dialog scrolls sideways
```

```gherkin
AC-0022-16
Given the switch of "Preferências" was turned on
When  the user presses "Confirmar"
Then  the saved choice allows "Preferências" and refuses "Análise" and "Marketing"
And   the dialog closes and the banner is gone
```

```gherkin
AC-0022-17
Given the dialog is open with every optional switch off
When  the user presses "Aceitar todos"
Then  the saved choice allows "Análise", "Preferências" and "Marketing"
And   the dialog closes
```

AC-0022-18 and AC-0022-19 were removed in version 0.2 (§9 Q2). Their numbers are not reused.

```gherkin
AC-0022-20
Given the switch of "Análise" was turned on and not confirmed
When  the user closes the dialog and opens it again
Then  the switch of "Análise" is off
And   no choice was saved
```

```gherkin
AC-0022-21
Given the dialog is open and the browser refuses to store the choice
When  the user presses <button>
Then  the dialog stays open with the switches as they were before the press
And   "Não foi possível salvar suas preferências. Tente novamente." shows and is announced
And   the choice in effect is unchanged

Examples:
  | button         |
  | Confirmar      |
  | Aceitar todos  |
```

```gherkin
AC-0022-22
Given the dialog is open
When  the user follows "Política de Privacidade"
Then  the Privacy Policy in the page's language opens in a new tab
And   the dialog stays open with its switches unchanged
```

```gherkin
AC-0022-23
Given the device asks for reduced motion
When  the user opens a card
Then  its content shows at once, with no transition
```

```gherkin
AC-0022-24
Given "Preferências" is allowed and the user chose "Sempre aberta" for the sidebar
When  the page reloads
Then  the sidebar is always open
```

```gherkin
AC-0022-25
Given "Preferências" is refused and the user chose "Sempre aberta" for the sidebar
When  the page reloads
Then  the sidebar follows "Abrir ao passar o mouse"
```

```gherkin
AC-0022-26
Given "Preferências" is allowed and a sidebar choice is remembered
When  the user refuses "Preferências"
Then  the browser no longer holds the sidebar choice
```

```gherkin
AC-0022-27
Given a choice saved before this change
When  the user visits any page
Then  the banner does not show and the choice still holds
And   the switch of "Marketing" is off in the dialog
```

```gherkin
AC-0022-28
Given a saved choice that allows every optional category, and the dialog open
When  the user turns the three switches off and presses "Confirmar"
Then  the saved choice refuses every optional category
```

```gherkin
AC-0022-29
Given the banner shows
Then  its description is the one in §8, which names preference, analytics and marketing cookies
```

```gherkin
AC-0022-30
Given the banner shows
When  the user presses <button>
Then  the saved choice <result> "Análise", "Preferências" and "Marketing"

Examples:
  | button         | result  |
  | Aceitar todos  | allows  |
  | Rejeitar todos | refuses |
```

```gherkin
AC-0022-31
Given a page 1280 px wide and the card "Necessários" open
Then  its cookies are in a table with the columns "Cookie", "Finalidade" and "Duração"
```

```gherkin
AC-0022-32
Given a remembered sidebar choice "Sempre aberta" and no cookie choice made
When  the page loads
Then  the sidebar follows "Abrir ao passar o mouse"
And   the browser no longer holds the sidebar choice
```

```gherkin
AC-0022-33
Given no cookie choice made and the user chose "Sempre aberta" for the sidebar
When  the user allows "Preferências" and reloads the page
Then  the sidebar is always open
```

```gherkin
AC-0022-34
Given the dialog is open
When  the user opens the card "Análise"
Then  its description is the one in §8, which says nothing about advertising cookies
```

## 11. Implementation plan

Web and message files only.

```scope
apps/web/src/lib/consent.ts
apps/web/src/components/consent/preferences-dialog.tsx
apps/web/src/components/consent/preferences-dialog.stories.tsx
apps/web/src/components/consent/cookie-category.tsx
apps/web/src/components/consent/theme-consent-sync.tsx
apps/web/src/app/*/orgs/_components/shell.tsx
apps/web/src/app/*/orgs/_components/sidebar/use-sidebar-mode.ts
apps/web/tests/consent.test.ts
apps/web/tests/consent-preferences.test.tsx
apps/web/tests/cookie-banner.test.tsx
apps/web/tests/sidebar-mode-menu.test.tsx
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
docs/specs/SPEC-0020-dialogos-reutilizaveis-animados.md
docs/specs/SPEC-0021-menu-da-barra-lateral.md
docs/specs/SPEC-0022-preferencias-de-cookies.md
```

### Contracts, persistence, API

None. The choice is a browser cookie, `planici_consent`. Its `categories` gain `marketing`; the version stays 1, so nobody is asked again (R7), and a record without the field reads as refused (§7). A rollback ignores the new field and loses nothing else.

### Web

1. **`lib/consent.ts`**: `marketing` in `OPTIONAL_CATEGORIES`, `ALLOW_ALL`, `DENY_ALL` and `parseConsent`. `COOKIE_INVENTORY` holds the eleven rows of §8, in that order. New constants: the display order (§4 step 4) and `SIDEBAR_STORAGE_KEY`, next to `THEME_STORAGE_KEY`.
2. **`cookie-category.tsx`** (new): one card, moved out of the dialog file.
   - An `h4` holds a `button` with `aria-expanded` and `aria-controls`. The switch is beside the button, not inside it, so pressing one never triggers the other.
   - The shared `Switch` replaces the hand-made checkbox, named by the category. For "Necessários" it is checked, `readOnly` and `aria-disabled`, the shared component's locked form.
   - The content opens with Motion (`AnimatePresence`, height and opacity, `durations.normal`). With reduced motion its duration is 0.
   - Cookies are one `<table>` for both widths. Below 640 px CSS places name and duration on one line and the purpose under them, and the header row is kept for screen readers only. Changing `display` drops a table's meaning in some browsers, so the table, rows and cells carry explicit roles.
   - Looks, from Figma: `surface-sunken`, radius 4 px, padding 8 px, 8 px between cards; `body/S` bold for the name, `body/XS` for the content, monospace for cookie names.
3. **`preferences-dialog.tsx`**: the layout of §4 step 2 on the shared `Dialog`, still `width="lg"` and `dismissOnBackdrop={false}`. `dialog.tsx` does not change.
   - The shared `Dialog` puts `description` right under the title, with no place for a subtitle. So `description` is not passed: the subtitle (a `p`, not a heading) and the paragraph open the `children`. The paragraph is Base UI's `Dialog.Description`, so it still describes the dialog to assistive technology.
   - In both message files, `consent.dialog.description` gets a `<policy>` tag around "Política de Privacidade" / "Privacy Policy", rendered with `t.rich`. The text people read is the one in §8.
   - "Aceitar todos" and "Confirmar" are primary `Button`s and share today's `saving` guard.
   - Both catch a failed save and show the error in the shared `Alert` with `role="alert"` above "Confirmar". The message is cleared by the next attempt and by closing. "Aceitar todos" does not touch the draft, so a failure leaves the switches as they were.
   - The policy link uses the locale-aware `Link` with `target="_blank"`, `rel="noopener"` and the screen-reader text `common.new-tab`, as in the registration step.
4. **`theme-consent-sync.tsx`**: it runs on every page and already erases the theme without "preferências". It now erases the sidebar choice too. This covers a refusal made on a page without a sidebar, such as `/login`.
5. **`use-sidebar-mode.ts`** takes whether the choice may be remembered; **`shell.tsx`** passes `grants.preferences`.
   - Allowed: it reads the stored choice when it mounts and stores each change, as today.
   - Not allowed: it reads and stores nothing; the mode lives only in memory.
   - Allowed while mounted: it stores the mode in use (§4 step 14). This runs only when the permission really goes from refused to allowed, never on mount: React's Strict Mode runs mount effects twice in development, and a "first run" flag would store the default mode over the saved one.
6. **Messages**: the texts of §8 in both files. `consent.cookies` gains `refresh`, `remember`, `tenant`, `register-draft`, `google`, `cloudflare` and `sidebar`. `consent.settings-link` stays, so the footer still says "Preferências de cookies". The banner component does not change, only its text.

The Figma switch has a check or an × inside; the shared `Switch` does not. It stays as it is, because it also serves the forms.

### Tests

U = `tests/consent-preferences.test.tsx`; B = `tests/cookie-banner.test.tsx`; L = `tests/consent.test.ts` (new); M = `tests/sidebar-mode-menu.test.tsx`; S = `preferences-dialog.stories.tsx` (new, Chromium). Every name starts with its AC.

| AC | File | Test |
| --- | --- | --- |
| 01 | U | texts, four categories in order, "Aceitar todos" and no "Rejeitar todos" |
| 02 | U | en-US texts, every category's cookies included |
| 03 | U | every card closed and every optional switch off; a card opened before closing the dialog is closed when it reopens |
| 04 | U | switches follow the saved choice |
| 05 | U | Necessários shows Sempre ativo, switch on |
| 06 | U | pressing the locked switch changes nothing |
| 07 | U | pressing a name opens only that card |
| 08 | U | pressing it again closes the card |
| 09 | U | two cards open together |
| 10 | U | the switch does not open the card |
| 11 | S | Enter and Space open the card, and `aria-expanded` follows |
| 12 | U | Análise and Marketing say no cookie is in use |
| 13 | U | Necessários lists exactly its nine cookies with purpose and duration |
| 14 | U | Preferências lists exactly its two settings |
| 15 | S | at 360 px, name and duration share a line, purpose below, no sideways scroll |
| 16 | U | Confirmar saves the switches, closes, banner gone |
| 17 | U | Aceitar todos saves all three and closes |
| 20 | U | closing discards the change |
| 21 | U | a failed save by each button keeps dialog, switches and choice, and shows the alert |
| 22 | U | the policy link opens a new tab in the page's language; the dialog stays |
| 23 | U | with reduced motion the content shows at once |
| 24 | M | allowed: Sempre aberta survives a remount, also under `StrictMode` |
| 25 | M | refused: a remount returns to Abrir ao passar o mouse |
| 26 | U, M | refusing erases the stored choice, on a page without a sidebar (U) and with one (M) |
| 27 | L, B | an old record reads with marketing refused (L); no banner and Marketing off (B) |
| 28 | U | three switches off and Confirmar refuse everything |
| 29 | B | the banner's description, in both languages |
| 30 | B | each banner button saves all three categories |
| 31 | S | at 1280 px, a table with three columns |
| 32 | M | no choice made: the stored mode is erased and not applied |
| 33 | M | allowing Preferências remembers the mode in use |
| 34 | U | Análise's description has no advertising sentence |

AC-18 and -19 were removed. No deferred checks.

**Existing tests that change**, because the behavior they describe does:
- U (SPEC-0020 tests): the dialog's title, "Salvar preferências" → "Confirmar", and checkbox → switch.
- M (SPEC-0021 tests): those that read or write the stored choice mount with "preferências" allowed. No assertion changes.

`renderShell` already has an option for that consent, but fixes it at mount. For AC-26, -32 and -33, M mounts its own tree instead: `ConsentProvider` with the record the case needs, `ThemeConsentSync`, the organization gate and the shell, a test button that calls `save`, and a stubbed `cookieStore`. `shell-harness.tsx` does not change.

**Manual check** with skill `ui-verify`: both themes and languages, 1280 and 360 px, against the four Figma frames; mouse and keyboard; the dialog taller than the screen with all cards open; reduced motion.

CI does not run Storybook, so AC-11, -15 and -31 are only checked by a local run.

### Sequence

1. **Check the cookie list in a browser, before the plan is approved if possible, and always before any code.**
   - The owner lists the cookies and storage of the production domain, names and expiry only, after signing in with Google and closing its prompt once. Production sits behind Cloudflare, which can set cookies of its own, such as `__cf_bm`, that a local run never shows.
   - Locally, the same list after signing up and signing in by e-mail.
   - Anything missing from §8 changes §8 and AC-0022-13 or -14: the spec is amended and approved by the owner before step 2.
2. Failing tests (`test-author`). Each is committed with the code that makes it pass, as listed below.
3. Consent data and messages, with L and the banner tests B. Commit: `feat(web): add the marketing category and list every stored cookie [SPEC-0022]`.
4. Cards and dialog, with U and S. Commit: `feat(web): redesign the cookie preferences dialog [SPEC-0022]`.
5. Sidebar choice and `theme-consent-sync.tsx`, with M and the AC-26 test of U. Commit: `feat(web): remember the sidebar choice only with consent [SPEC-0022]`.
6. Notes in SPEC-0020 and SPEC-0021 (§2). Commit: `docs(specs): record SPEC-0022 amendments [SPEC-0022]`.

Steps 3 and 4 may become one commit if the old dialog does not work with the new messages. U is one file used by steps 4 and 5; if splitting it is awkward, its AC-26 test goes with step 4 and passes from step 5 on.

### Risks

| Risk | How to find out early |
| --- | --- |
| Google's sign-in prompt is known to set a `g_state` cookie on the site's domain when it is closed. The app uses that prompt, so §8 probably lacks a row. | Step 1, in production, by the owner. |
| Cloudflare adds cookies in production. | Step 1, same list. |
| "30 dias" is the web app's default for staying signed in. Terraform sets `JWT_REFRESH_TTL` to `30d` for the API only. | Before step 3 the owner confirms that neither the web service's extra variables nor its secrets set another value. The expiry of `refreshToken` in step 1 shows it too. |
| The Privacy Policy still has the old list when this ships. | Release gate: the owner's new version (SPEC-0013) is published in the same release. The code can be merged before. |
| An explicit-role table still reads badly in a screen reader when stacked. | The accessibility check of the AC-15 story, then one manual pass. |
| The cookie API used to save is missing in older browsers. Today saving fails in silence there. | Now the dialog says so (§4 step 12). The banner still does not, by decision; reported as a follow-up. |

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-16 | Draft, from the owner's Figma frames, the current dialog and the Privacy Policy version of 2026-11-30. |
| 0.2 | 2026-12-16 | Owner decisions on Q1 to Q10: "Marketing" stays, shown as not in use; no "Rejeitar todos" in the dialog, on purpose (AC-18 and -19 removed). The saved choice gains "Marketing" and the banner's description names it (Q11, open). AC-28 to -30 added. |
| 0.3 | 2026-12-16 | Q11 decided: the banner's description names marketing. No question is open. |
| 0.4 | 2026-12-16 | Readiness review applied with the owner's answers (Q12, Q13): analytics description without the advertising sentence, real duration of the language cookie, sign-up draft listed, en-US cookie texts, the case with no cookie choice, failed saves, and the notes for SPEC-0020 and SPEC-0021. AC-31 to -34 added, AC-21 extended. |
| 1.0 | 2026-12-16 | 1.0 — approved by Joao Izidoro, 2026-12-16 |
| 1.1 | 2026-12-16 | Implementation plan added (§11), waiting for the owner's approval. No behavior changed. |
| 1.2 | 2026-12-16 | Plan revised after its review: where the subtitle and the policy link go, a test tree whose consent can change, the cookie check in production, the sidebar story out of the scope, Strict Mode and reopening covered, tests assigned to commits. |
| 1.3 | 2026-12-16 | 1.3 — plan approved by Joao Izidoro, 2026-12-16 |
| 1.4 | 2026-12-16 | Amended with the owner's approval after the production check (§11, step 1): `g_state` and `cf_clearance` are set on the production domain and join "Necessários" (Q14). AC-13 covers nine cookies. |
| 1.5 | 2026-12-16 | Implemented per §11 and reviewed (PASS); the 32 criteria pass in unit tests and stories. Added while building: the policy link is underlined (accessibility), and the dialog scrolls to the save error. Status stays Approved until the owner accepts it on a running system. |
| 1.6 | 2026-12-16 | Status Implemented: Joao Izidoro accepted the dialog, 2026-12-16. No deferred criteria. |
