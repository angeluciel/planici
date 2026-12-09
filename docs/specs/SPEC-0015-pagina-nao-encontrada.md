---
id: SPEC-0015
title: Página não encontrada no idioma do endereço para endereços desconhecidos
status: Approved # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.3
owner: Joao Izidoro
satisfies: [] # §9 Q1: no RFC requirement covers it; the owner decided to proceed (2026-11-30)
depends_on: [] # SPEC-0013 is related, not a dependency (§2 Dependencies, changelog 1.1)
phase: MVP
ticket: -
---

# SPEC-0015 — Página não encontrada no idioma do endereço para endereços desconhecidos

## 1. Purpose

The web app is offered in Portuguese (pt-BR) and English (en-US), and every page address starts with its language
(`/pt-BR/…`, `/en-US/…`). The app has a "page not found" screen in both languages. As built (verified 2026-11-30 on a
production build), it only appears when a known page says its content does not exist, such as
`/en-US/privacy/archive` (SPEC-0013 AC-0013-08). An address that matches no page at all, such as `/en-US/no-such-page`
or `/pt-BR/pagina-que-nao-existe`, answers 404 with the framework's own bare English page ("This page could not be
found."), in English even under `/pt-BR/`, and with no way back into the app.

This spec makes every unknown address under a language show the app's "page not found" screen in that language, with
status 404. No RFC requirement names this; the owner decided to proceed in the MVP (§9 Q1). No API, contract or stored
data changes.

## 2. Scope

**In scope**
- Unknown addresses under each supported language, at any depth, including addresses below an existing page
  (`/pt-BR/login/extra`), below an organization (`/en-US/orgs/{tenant}/no-such-page`) and below the other areas that
  require sign-in (`/@me`, `/create-tenant`).
- Addresses for files that do not exist and are not in the set below, such as `/report.pdf`: they are addresses like
  any other (R1, R2). So are addresses under a supported language that name a missing image, such as
  `/pt-BR/missing.png`: they already carry a language (R2).
- Addresses without a language, or with an unsupported one (`/fr-FR/inicio`): how they reach a language (as built,
  restated here so the whole path to the screen is specified), and, since 1.3, the end of the pt-BR exception for
  those below an area that requires sign-in (R3, §9 Q6).
- Keeping every existing page, and the existing "page not found" answers of known pages, as they are.

**Out of scope**
- The screen's content: its texts (`not-found.*`, including "A página que você procura foi roubada :O"), its "Voltar"
  and "Ir ao perfil" controls and where they lead. They stay as built (§9 Q4).
- The browser tab title of the screen. It stays "Planici" (§9 Q5).
- Addresses that skip the language rule as built and whose first part is not a supported language. They keep the
  framework's 404 answer when nothing serves them (§9 Q3): every address whose first part starts with `api` (the web
  app's own API at `/api/…`, but also `/apiary`), addresses starting with `_next/static` or `_next/image`,
  `/favicon.ico`, `/robots.txt`, `/sitemap.xml`, and any other address ending in `.svg`, `.png`, `.jpg`, `.jpeg`,
  `.gif`, `.webp`, `.avif` or `.ico` (such as `/missing.png`).
- Any other change to where an address without a language goes (R1).
- Any API endpoint, contract, stored data or new copy.

**Dependencies**
- None. Related: SPEC-0013 (Approved). Its AC-0013-03 states the language rule for an address without a language
  (saved language, then browser, then pt-BR) for the document pages, and its AC-0013-08 shows the "page not found"
  screen below a document page. This spec applies the same rule and the same screen to every other address and
  amends no text of SPEC-0013. It needs nothing SPEC-0013 has yet to deliver: the pages AC-0015-14 checks are already
  built on the branch this spec builds on.
- Built without a spec and used as is: the "page not found" screen and its copy in both languages; the sign-in rule
  that sends a visitor without a session from `/@me`, `/orgs` and `/create-tenant` (and anything below them) to the
  sign-in page with `next`.

## 3. Domain rules

- **R1.** Every page address carries a supported language as its first part. An address without one is redirected to
  the same address under the visitor's language: the saved language, then the browser's preferred language, then
  pt-BR. An unsupported first part (`fr-FR`) is not a language: the address counts as one without a language, and the
  unsupported part stays in it (`/fr-FR/inicio` → `/en-US/fr-FR/inicio`). Exception, as built: the addresses listed
  as out of scope in §2. (as built outside the areas that require sign-in, and for every address since 1.3, §9 Q6;
  same rule as SPEC-0013 AC-0013-03; owner decision for the unsupported part, §9 Q2)
- **R2.** An address under a supported language that matches no page answers 404 and shows the "page not found"
  screen in that language, the same screen a known page shows when its content does not exist. The language of the
  page is the address's language, whatever the saved or browser language. (owner decision, §9 Q1)
- **R3.** An address without a language first gets one (R1). Then the sign-in rule runs, before R2. An unknown
  address below an area that requires sign-in (`/@me`, `/orgs`, `/create-tenant`) sends a visitor without a session
  to the sign-in page in the address's language, with `next` set to the address without its language, as any address
  there does today. So an address there that had no language reaches the sign-in page in the visitor's language
  (owner decision, §9 Q6, 1.3). With a session, R2 applies.
- **R4.** The screen for an unknown address below an organization is the same whether the signed-in user belongs to
  that organization, does not belong to it, or the organization does not exist, and it shows no data of any
  organization. It does not tell a user whether an organization exists. (RN-02)
- **R5.** Existing pages, and the existing "page not found" answers of known pages, do not change.

## 4. Behavior

1. A person opens an address under a supported language that matches no page, typed, from an old link or from a
   bookmark. With a session or without, outside the areas that require sign-in, the app answers 404 and shows the
   "page not found" screen in the address's language (R2).
2. The address has several parts, sits below an existing page (`/pt-BR/login/extra`), or names a file that does not
   exist (`/pt-BR/report.pdf`): the same as step 1.
3. The address has no language (`/no-such-page`) or an unsupported one (`/fr-FR/inicio`): the person is first
   redirected to the same address under their language (`/en-US/no-such-page`, `/en-US/fr-FR/inicio`), which then
   answers as in step 1 (R1).
4. The address is below an area that requires sign-in and the person has no session: they are sent to sign-in with
   `next` set to the address, as today (R3). If the address had no language, it first gets the person's language
   (step 3), and the sign-in page is in that language.
5. The address is below an area that requires sign-in and the person is signed in: the screen of step 1. Below an
   organization (`/en-US/orgs/{tenant}/no-such-page`) the screen is the same for an organization they belong to, one
   they do not, and one that does not exist (R4).

## 5. Permissions and tenant isolation

| Action | Visitor without a session | Signed-in user | Signed-in user, organization not theirs or nonexistent |
| --- | --- | --- | --- |
| Open an unknown address outside the sign-in areas | 404, "page not found" screen | 404, the same screen; no redirect | n/a |
| Open an unknown address below `/@me`, `/orgs` or `/create-tenant` | Redirect to sign-in with `next` (as built) | 404, "page not found" screen | 404, the same screen; no organization data |
| Open an existing page | Unchanged | Unchanged | Unchanged |

The screen holds no tenant or personal data.

## 6. Errors

No API error. The only answer this spec adds is the page's HTTP status 404.

| Situation | Status | Screen |
| --- | --- | --- |
| Unknown address under a supported language | 404 | "page not found" (`not-found.*`) in that language |

## 7. Contract impact

None. No request or response shape changes.

## 8. UI states

One screen, as built. It has a single state.

| Screen | State | Copy keys |
| --- | --- | --- |
| "Page not found" | Shown | `not-found.h2`, `not-found.content`, `not-found.button`, `not-found.profile` |

No loading, empty, error or disabled state: the screen has no data. No new copy.

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | No RF, RN or RNF in the RFC asks for a localized "page not found" screen; the RFC has no language requirement. The closest is RNF-18 ("feedback de erro textual"), which is about the accessibility of the main flows. | **Decided by the owner, 2026-11-30:** proceed in the MVP with `satisfies: []`. RNF-18 is not cited. | — |
| 2 | R1 is the built behavior for every address; SPEC-0013 AC-0013-03 specifies it only for the document pages. For an unsupported language (`/fr-FR/inicio`) it keeps the unsupported part in the address (`/en-US/fr-FR/inicio`), which then shows the "page not found" screen. Replacing the unsupported part (`/en-US/inicio`) would be new behavior. | **Decided by the owner, 2026-11-30:** keep as built (AC-0015-05). | — |
| 3 | The addresses listed as out of scope in §2 skip the language rule, so no language is known for them, and `/api/…` is read by the app's own code, not by people. When nothing serves them they keep the framework's bare English 404. | Out of scope. | No |
| 4 | The screen's content stays as built: "Ir ao perfil" leads a visitor without a session to sign-in, and the pt-BR text "A página que você procura foi roubada :O" stays. | Out of scope; a copy change is an editorial change on its own. | No |
| 5 | The tab title stays "Planici" on the screen. | Out of scope. | No |
| 6 | As built, three redirects ignore the saved and browser language and use pt-BR: an address without a language below `/@me`, `/orgs` or `/create-tenant` visited without a session (to `/pt-BR/login?next=…`), `/` (to `/pt-BR/login` or `/pt-BR/@me`), and `/login` with a session (to `/pt-BR/@me`). Changing them would be new behavior. | ~~Decided by the owner, 2026-11-30: keep as built.~~ **Changed by the owner, 2026-12-03 (1.3):** all three follow R1. An address without a language is first redirected to the visitor's language; the sign-in redirect and the redirects of `/` and `/login` then use the address's language (`/` → `/en-US` → `/en-US/login`). R3 and AC-0015-15 state the first one, which is the one an unknown address can reach; AC-0015-12 is withdrawn. | — |

## 10. Acceptance criteria

```gherkin
AC-0015-01
Given a visitor without a session
When  they open /pt-BR/pagina-que-nao-existe
Then  the response status is 404
And   the page shows the "page not found" screen in Portuguese: "Página não encontrada" (`not-found.h2`),
      `not-found.content`, the "Voltar" button (`not-found.button`) and the "Ir ao perfil" link (`not-found.profile`)
And   the page's language is pt-BR
```

```gherkin
AC-0015-02
Given a visitor without a session
When  they open /en-US/no-such-page
Then  the response status is 404
And   the page shows the "page not found" screen in English: "Page not found" (`not-found.h2`),
      `not-found.content`, the "Back" button (`not-found.button`) and the "Go to profile" link (`not-found.profile`)
And   the page's language is en-US
```

```gherkin
AC-0015-03
Given a visitor without a session
When  they open <address>
Then  the response status is 404
And   the page shows the "page not found" screen in <language> (`not-found.h2`)

Examples:
  | address               | language   |
  | /en-US/a/b/c          | English    |
  | /pt-BR/login/extra    | Portuguese |
  | /en-US/fr-FR/inicio   | English    |
  | /pt-BR/report.pdf     | Portuguese |
  | /pt-BR/missing.png    | Portuguese |
```

```gherkin
AC-0015-04
Given a visitor with saved language <saved> and a browser that prefers <browser>
When  they open /no-such-page
Then  they are redirected to <destination>

Examples:
  | saved | browser | destination          |
  | none  | en-US   | /en-US/no-such-page  |
  | pt-BR | en-US   | /pt-BR/no-such-page  |
  | none  | fr-FR   | /pt-BR/no-such-page  |
```

```gherkin
AC-0015-05
Given a visitor with no saved language and a browser that prefers en-US
When  they open /fr-FR/inicio
Then  they are redirected to /en-US/fr-FR/inicio
```

```gherkin
AC-0015-06
Given a signed-in user
When  they open /pt-BR/pagina-que-nao-existe
Then  they are not redirected
And   the response status is 404
And   the page shows the "page not found" screen in Portuguese (`not-found.h2`)
```

```gherkin
AC-0015-07
Given a visitor without a session
When  they open /pt-BR/orgs/studio-ana-4f9k2m7x1q/nao-existe
Then  they are redirected to /pt-BR/login with next=/orgs/studio-ana-4f9k2m7x1q/nao-existe
```

```gherkin
AC-0015-08
Given a signed-in user and the organization <organization>, which <membership>
When  they open /en-US/orgs/<organization>/no-such-page
Then  the response status is 404
And   the page shows the "page not found" screen in English (`not-found.h2`)
And   the page shows no name or data of any organization

Examples:
  | organization           | membership                  |
  | studio-ana-4f9k2m7x1q  | the user belongs to         |
  | studio-bia-7h2k9m4x3p  | the user does not belong to |
  | studio-zzz-0000000000  | does not exist              |
```

```gherkin
AC-0015-09
Given a visitor without a session
When  they open <address>
Then  the response status is 200
And   the page is <page>, not the "page not found" screen

Examples:
  | address          | page                    |
  | /pt-BR/login     | the sign-in page        |
  | /en-US/register  | the registration page   |
```

```gherkin
AC-0015-10
Given a signed-in user who belongs to the organization "studio-ana-4f9k2m7x1q"
When  they open /pt-BR/orgs/studio-ana-4f9k2m7x1q/clients
Then  the page is the organization's client list, not the "page not found" screen
```

```gherkin
AC-0015-11
Given a signed-in user
When  they open <address>
Then  they are not redirected
And   the response status is 404
And   the page shows the "page not found" screen in <language> (`not-found.h2`)

Examples:
  | address                     | language   |
  | /pt-BR/@me/nao-existe       | Portuguese |
  | /en-US/create-tenant/extra  | English    |
```

_AC-0015-12 is withdrawn (v1.3): an address without a language no longer goes to the pt-BR sign-in page (owner,
2026-12-03; §9 Q6). AC-0015-15 replaces it. Its ID is not reused._

```gherkin
AC-0015-13
Given a visitor without a session whose saved language is en-US
When  they open /pt-BR/pagina-que-nao-existe
Then  they are not redirected
And   the response status is 404
And   the page shows the "page not found" screen in Portuguese (`not-found.h2`)
```

```gherkin
AC-0015-14
Given a visitor without a session
When  they open /en-US/privacy/archive
Then  the response status is 404
And   the page shows the "page not found" screen in English (`not-found.h2`), as before this spec (SPEC-0013 AC-0013-08)
```

```gherkin
AC-0015-15
Given a visitor without a session, with no saved language and a browser that prefers en-US
When  they open /orgs/studio-ana-4f9k2m7x1q/no-such-page
Then  they are redirected to /en-US/orgs/studio-ana-4f9k2m7x1q/no-such-page
And   from there to /en-US/login with next=/orgs/studio-ana-4f9k2m7x1q/no-such-page
```

## 11. Implementation plan

### Scope

```scope
apps/web/src/app/?lang?/?...rest?/page.tsx
apps/web/src/proxy.ts
apps/web/tests/not-found-page.test.tsx
apps/web/tests/not-found-proxy.test.ts
```

`?lang?` and `?...rest?` match the folders `[lang]` and `[...rest]`: in the lock's glob match, `[…]` would be a
character class. The spec file itself is always editable under the lock.

### What exists today (evidence, 2026-11-30)

- **Root layout is `apps/web/src/app/[lang]/layout.tsx`.** There is no `app/layout.tsx` and no `app/not-found.tsx`.
  `src/i18n/request.ts` reads the language with `next/root-params` (`rootParams.lang()`), which works because `[lang]`
  is the root layout's segment. The layout calls `notFound()` when `lang` is not a supported locale.
- **The screen** is `apps/web/src/app/[lang]/not-found.tsx` (client component, `useTranslations("not-found")`,
  "Voltar" with `router.back()` or `/@me`, link to `/@me`). It renders only when a route inside `[lang]` calls
  `notFound()`.
- **Unknown addresses.** A path under `[lang]` that matches no route falls to the framework's `/_not-found` (production
  build route table: `○ /_not-found`), which is the bare English page. The SPEC-0013 catch-alls
  `(legal)/terms/[...rest]` and `(legal)/privacy/[...rest]` call `notFound()` and give the localized screen with 404
  (SPEC-0013 M-3, checked by the session that ran SPEC-0013).
- **Proxy** (`apps/web/src/proxy.ts`). Splits the locale off the path; `/` and the sign-in redirects use
  `pathLocale ?? routing.defaultLocale` (the pt-BR exception, §9 Q6); everything else goes to the next-intl middleware,
  which redirects an unprefixed path to `/{saved | browser | pt-BR}{path}` and passes a prefixed one through. The
  matcher skips `api…`, `_next/static`, `_next/image`, `favicon.ico`, `sitemap.xml`, `robots.txt` and image
  extensions (§2 Out of scope). AC-0015-04, -05 and -07 are its behavior as built; the pt-BR exception changes in 1.3
  (Web, Proxy).
- **Routes** (production build, 2026-11-30): static `login`, `register`, `terms`, `privacy`, `orgs`, `%40me`,
  `create-tenant` and dynamic `orgs/[tenant]/…` under `[lang]`, plus the two legal catch-alls. No route under `[lang]`
  is a catch-all at its first level, and there is no `loading.tsx` at the `[lang]` level.

### Approach

**P-1. One catch-all page `apps/web/src/app/[lang]/[...rest]/page.tsx` that calls `notFound()`**, the same pattern as
the SPEC-0013 legal catch-alls. It sits directly under `[lang]`, outside every route group, so it renders inside the
root layout only (no auth header, no organization shell, no `TenantGate`: no request about any organization, R4).
`notFound()` bubbles to `[lang]/not-found.tsx`, which renders in the address's language (R2, AC-0015-13).

Why it does not shadow existing pages (R5): the framework orders routes by specificity per segment, static before
dynamic before catch-all, so every existing page and both legal catch-alls (`terms/…`, `privacy/…` have a static
first segment) win over `[lang]/[...rest]`. A required catch-all needs at least one segment, so `[lang]/page.tsx`
keeps `/pt-BR`. A conflicting route definition fails `next build`, which is part of the manual checks.

Out-of-scope addresses (§2) keep a framework 404: `/api/no-such-route`, `/apiary` or `/missing.png` now match
`[lang]/[...rest]` (or `[lang]/page`) with an unsupported `lang`, and the root layout's existing `notFound()` gives
the framework page with 404, as before. M-5 confirms it.

Image addresses under a language (`/pt-BR/missing.png`, `/en-US/x.svg`) are skipped by the proxy matcher, as before,
but they now match `[lang]/[...rest]` with a supported `lang` and get the localized screen with 404 (§2 In scope,
AC-0015-03, spec 1.1). Before this spec they got the framework page. M-1 confirms it.

**Rejected:**
- *`app/global-not-found.tsx`* (Next 16, experimental `experimental.globalNotFound`). It takes no props, so the
  language would come from headers or cookies, not from the address (breaks R2 and AC-0015-13); it bypasses the
  layout, so fonts, global CSS, theme, consent banner and `NextIntlClientProvider` would be duplicated; it needs an
  experimental flag in `next.config.ts`; and it would also answer the out-of-scope addresses, changing them.
- *`app/not-found.tsx` with a new `app/layout.tsx`.* `[lang]` would stop being the root layout segment, so
  `rootParams.lang()` in `src/i18n/request.ts` would break; the root not-found has no `lang` either.

### Contracts

None. No schema, error key or i18n key changes (the screen's keys `not-found.*` exist in both languages).

### Persistence

None.

### API

None.

### Web

- **Route:** `/[lang]/[...rest]`, a server component with no params read and no data: `notFound()`.
- **Screen:** unchanged `[lang]/not-found.tsx`; copy `not-found.h2`, `not-found.content`, `not-found.button`,
  `not-found.profile`. No new state, no new key.
- **Proxy (1.3):** a path without a supported language goes straight to the next-intl middleware, which redirects it
  to `/{saved | browser | pt-BR}{path}`. `/`, the sign-in rule and the signed-in redirects run only on a path with a
  language and use that language, replacing `pathLocale ?? routing.defaultLocale` (§9 Q6). The matcher is unchanged.

### Tests

Two new files. `not-found-proxy.test.ts` runs the real next-intl middleware in node, like `legal-proxy.test.ts`
(signed test JWT with a test secret set through `vi.stubEnv`). `not-found-page.test.tsx` renders the real screen with
the real messages (`renderInLocale` and `localeNavigationMock` from `legal-harness.tsx`, imported, not changed) and
imports the real catch-all page.

| AC | Test file | Test name |
| --- | --- | --- |
| AC-0015-01 | `apps/web/tests/not-found-page.test.tsx` | `AC-0015-01 shows the page-not-found screen in Portuguese` |
| | `apps/web/tests/not-found-page.test.tsx` | `AC-0015-01 AC-0015-02 AC-0015-03 the page for an unknown address under a language calls notFound` |
| | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-01 AC-0015-02 AC-0015-03 lets an unknown address under a language through without a redirect (%s)` (it.each: the addresses of AC-0015-01, -02 and -03 except `/pt-BR/missing.png`, which the proxy matcher skips in production, so a direct `proxy()` call would prove nothing) |
| | manual | M-1 (status 404, copy, `<html lang>`) |
| AC-0015-02 | `apps/web/tests/not-found-page.test.tsx` | `AC-0015-02 shows the page-not-found screen in English` |
| | (shared rows above) | |
| | manual | M-1 |
| AC-0015-03 | (shared rows above) | |
| | manual | M-1 |
| AC-0015-04 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-04 redirects /no-such-page by saved language, then browser, then pt-BR (saved $saved, browser $browser)` (it.each, three rows) |
| AC-0015-05 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-05 keeps an unsupported language in the address and adds the visitor's language` |
| AC-0015-06 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-06 does not redirect a signed-in user away from an unknown address` |
| | manual | M-2 (status 404 and screen, signed in) |
| AC-0015-07 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-07 sends a visitor without a session to sign-in with next from an unknown address below an organization` (asserts the pathname and `searchParams.get("next")`) |
| AC-0015-08 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-08 lets a signed-in user through to an unknown address below any organization ($organization)` (it.each, three rows) |
| | `apps/web/tests/not-found-page.test.tsx` | `AC-0015-08 the page for an unknown address makes no request and reads no organization` |
| | manual | M-2 |
| AC-0015-09 | manual | M-3 (status 200, the page, not the screen) |
| AC-0015-10 | manual | M-4 (signed-in member, client list) |
| AC-0015-11 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-11 lets a signed-in user through to an unknown address below /@me and /create-tenant (%s)` (it.each, two rows) |
| | manual | M-2 |
| AC-0015-12 | — | withdrawn (v1.3) |
| AC-0015-13 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-13 does not redirect an address in pt-BR when the saved language is en-US` |
| | manual | M-1 (body in Portuguese with the `NEXT_LOCALE=en-US` cookie) |
| AC-0015-14 | `apps/web/tests/legal-pages.test.tsx` (existing, unchanged) | `AC-0013-08 an address below a document page calls notFound` |
| | manual | M-5 |
| AC-0015-15 | `apps/web/tests/not-found-proxy.test.ts` | `AC-0015-15 sends an address without a language below an organization to the visitor's language, then to sign-in in that language with next` (follows both redirects; asserts each pathname and `searchParams.get("next")`) |

Status codes, the rendered screen inside the real layout and route precedence are framework behavior that vitest
cannot run; the manual checks cover them on a production build.

**Manual checks** (no browser e2e exists), run by the owner (this session may not send requests to a local server),
on a production build (`pnpm --filter web build`, then `JWT_SECRET=<secret> pnpm --filter web start`):
- **M-1** (AC-0015-01, -02, -03, -13): `curl -s -o /dev/null -w '%{http_code}'` on `/pt-BR/pagina-que-nao-existe`,
  `/en-US/no-such-page`, `/en-US/a/b/c`, `/pt-BR/login/extra`, `/en-US/fr-FR/inicio`, `/pt-BR/report.pdf`,
  `/pt-BR/missing.png` prints `404`; each body holds the screen's heading in the address's language and
  `<html lang="…">` of the address, and none holds "This page could not be found". `/pt-BR/pagina-que-nao-existe` with
  `-H 'cookie: NEXT_LOCALE=en-US'` still answers the Portuguese screen.
- **M-2** (AC-0015-06, -08, -11): against the same production build, with `-H 'cookie: token=<JWT signed with the
  <secret> the server was started with>'`, `curl` on `/pt-BR/pagina-que-nao-existe`, `/en-US/orgs/<own>/no-such-page`,
  `/en-US/orgs/<other tenant>/no-such-page`, `/en-US/orgs/studio-zzz-0000000000/no-such-page`,
  `/pt-BR/@me/nao-existe`, `/en-US/create-tenant/extra` prints `404` for each, with no `location` header. The three
  organization addresses give identical bodies (R4) with no organization name. The catch-all reads no session and
  calls no API, so the API need not run. A browser pass, signed in, is only for the look.
- **M-3** (AC-0015-09): on the production build, `/pt-BR/login` and `/en-US/register` answer `200` and hold the
  sign-in and registration pages, not the screen.
- **M-4** (AC-0015-10): on the dev stack (web + API + database), signed in as a member, `/pt-BR/orgs/<own>/clients`
  shows the client list.
- **M-5** (AC-0015-14, out of scope unchanged): on the production build, `/en-US/privacy/archive` answers `404` with
  the English screen; `/api/no-such-route` and `/missing.png` still answer `404` with the framework page; the build's
  route table lists `ƒ /[lang]/[...rest]` next to every existing route and `next build` reports no route conflict.

**Deferred checks:** none.

### Sequence

1. **Failing tests.** `not-found-page.test.tsx` and `not-found-proxy.test.ts`. The catch-all tests fail (module not
   found); the proxy tests describe behavior as built and pass at once, which is expected (they pin R1 and R3, which
   this spec restates and does not change).
2. **Web.** The catch-all page. All tests pass; `pnpm --filter web lint && pnpm --filter web typecheck &&
   pnpm --filter web test`.
3. **Manual.** M-1 to M-5 on a production build.

One commit: the page, the two tests and this spec.

4. **Proxy (1.3).** AC-0015-15 replaces the AC-0015-12 test and fails against the as-built proxy (`/pt-BR/login`);
   the proxy change makes it pass. Its own commit: `proxy.ts`, `not-found-proxy.test.ts` and this spec.

### Risks

- **R-1 Status 404.** The framework returns 200 for a streamed `notFound()`. The catch-all throws before rendering
  anything and no `loading.tsx` wraps it, so the answer is not streamed, as with the legal catch-alls (SPEC-0013 M-3).
  Cheapest check: M-1 right after step 2.
- **R-2 Edit lock in worktrees.** The scope hook reads `$CLAUDE_PROJECT_DIR/.claude/state/task.json`, which is the
  main checkout's lock, not this worktree's. The owner added `.claude/worktrees/nice-boyd-4bd240/*` to the main
  checkout's SPEC-0013 lock (2026-11-30), so this worktree's own lock is not enforced by the hook. Scope is checked
  with `task-lock.sh check` at `/done`.
- **R-3 Base branch.** AC-0015-14 needs SPEC-0013's legal catch-alls, committed on `feat/spec-spam`, which this branch
  builds on. Branching from `dev` or `main` before SPEC-0013 merges would fail M-5's first check. `depends_on` was
  cleared in spec 1.1 because SPEC-0015 needs nothing SPEC-0013 has yet to deliver (owner texts and acceptance).

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-11-30 | Draft |
| 0.2 | 2026-11-30 | Spec review applied: R1 and R3 state the as-built pt-BR exception (AC-0015-12), AC-0015-08 adds a nonexistent organization, AC-0015-09 drops `/pt-BR/terms` (404 until SPEC-0013's texts are published), out-of-scope addresses named exactly, missing files such as `/report.pdf` in scope, theme claim dropped, AC-0015-11 (`/@me`, `/create-tenant`), AC-0015-13 (saved language differs from the address) and AC-0015-14 (existing "not found" answer unchanged) added. Owner decisions recorded: Q1 proceed in the MVP with `satisfies: []`, Q2 and Q6 keep as built. Status Review. |
| 1.0 | 2026-11-30 | Approved by Joao Izidoro, 2026-11-30 |
| 1.1 | 2026-11-30 | Owner-approved amendments from the plan review: `depends_on: []`, SPEC-0013 kept as a related spec (`/implement` refuses while a dependency is not Implemented, and SPEC-0015 needs nothing SPEC-0013 has yet to deliver); §2 limits the image-extension exception to addresses whose first part is not a supported language, so `/pt-BR/missing.png` gets the screen (row added to AC-0015-03). |
| 1.2 | 2026-11-30 | Implementation plan written, plan review applied (image addresses under a language, M-2 by `curl` with a session on the production build, M-4 environment, `next` asserted for AC-0015-07 and -12, exact test files in scope). Plan approved by Joao Izidoro, 2026-11-30 |
| 1.3 | 2026-12-03 | Owner-approved amendment (Joao Izidoro, 2026-12-03): §9 Q6 reversed. Keeping pt-BR for an address without a language below the sign-in areas ignored the visitor's saved and browser language, unlike every other address. Every address without a language now gets the visitor's language first (R1, R3, §4 step 4); `/` and `/login` follow. AC-0015-12 withdrawn (ID not reused), AC-0015-15 added. §11: `proxy.ts` added to the scope, Web and Tests updated, sequence step 4. |
