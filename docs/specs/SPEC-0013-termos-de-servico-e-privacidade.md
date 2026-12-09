---
id: SPEC-0013
title: Páginas públicas dos Termos de Serviço e da Política de Privacidade
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.6
owner: Joao Izidoro
satisfies: [RNF-12]
depends_on: []
phase: MVP
ticket: -
---

# SPEC-0013 — Páginas públicas dos Termos de Serviço e da Política de Privacidade

## 1. Purpose

RNF-12 (RFC §2, "LGPD e Privacidade") asks the system to "exigir aceite explícito dos termos de uso e política de
privacidade no cadastro, com registro rastreável", measured by "Aceite registrado com timestamp e versão do documento |
Exibição obrigatória no onboarding". RFC §6.2 ("Aceite Contratual, Consentimento e Transparência") says the user must
accept the Terms of Service and the Privacy Policy during registration, that the acceptance is recorded with the
"versão do documento aceito", and lists what the Privacy Policy must explain. RFC §7 puts the "registro de
consentimento versionado (aceite de Termos/Política)" in M2.

As built (verified 2026-11-27), registration asks the person to accept both documents and links to them, and the
cookie banner links to the Privacy Policy, but neither document has a page: every one of those links ends on the "page
not found" screen. The person accepts documents they cannot read. The acceptance records also miss part of RNF-12: the
web app knows a Terms version and a Privacy Policy version, but sends only the Terms version, and the API stores it on
the Privacy Policy record too. The API accepts any version text the browser states.

This spec gives each document a public page in both languages, and makes the version stored on each acceptance record
the version of that document that its page shows. It does not write the documents' text: that comes from the owner
(§9 Q1).

## 2. Scope

**In scope**
- A public page for the Terms of Service and one for the Privacy Policy, in pt-BR and en-US, readable without signing
  in (R1, R2, R4).
- The version identifier of each document and how the page shows it (R3, R4).
- Keeping every published version's text unchanged, and checking that each current version is complete (R13, R14).
- An address for each section heading of a document, with a link to it (R15).
- The existing links to the documents: the two in the registration acceptance step and the one in the cookie banner
  (R9, R10).
- The relation between a document's current version and the acceptance record stored at registration (R5, R6),
  including the registration request field that carries the Privacy Policy version and the public read of the current
  versions that an already-open registration tab uses (§7).
- Addresses under the documents that do not exist (R4).

**Out of scope**
- The text of either document. The owner supplies it (§9 Q1); agents never draft it.
- A public archive of earlier versions (§9 Q4).
- Asking existing accounts to accept a new version (§9 Q5).
- A separate cookie policy (§9 Q6).
- New links to the documents elsewhere: page footers, the signed-in area, e-mails (§9 Q11).
- The privacy notice on the public booking link (RFC §6.2, "Aviso de Privacidade no Link Público"): it belongs to the
  public booking link spec.
- The client address stored on the acceptance records: SPEC-0009.
- A screen to edit the documents (R8).

## 3. Domain rules

- **R1 — Two public documents.** The platform publishes the Terms of Service at `/{lang}/terms` and the Privacy Policy
  at `/{lang}/privacy`, where `lang` is `pt-BR` or `en-US` (RFC §6.2, "Aceite Contratual, Consentimento e
  Transparência"; RNF-12). RNF-12's "termos de uso" is the Terms of Service (§9 Q10).
- **R2 — Readable by anyone.** Anyone can read both pages, signed in or not. Reading them never asks for a sign-in,
  and a signed-in user is not redirected away from them. The person must be able to read the documents before an
  account exists, because registration requires accepting them (RNF-12). The pages are not tenant resources (§9 Q16).
- **R3 — One current version per document.** Each document has exactly one current version at any time, named by a
  version identifier in the form `YYYY-MM-DD`: a date the owner chooses as the version's label. A version becomes
  current when the release that publishes it goes live (§4.5), not on the date in its label (§9 Q17, decided). The
  two documents are versioned independently. A version covers both languages: its pt-BR and en-US texts are
  published together and share the identifier (§9 Q8). The web app and the API take each document's current
  identifier from one shared source, so they never disagree on which version is current (§9 Q17, decided). A
  registration tab opened before a release does not know the new identifiers; it reads them from the API (R6).
- **R4 — The page shows the current version only.** A document's page shows its title, the identifier of its current
  version and the full text of that version in the page's language. Earlier versions have no address; any address
  below a document's page shows the "page not found" screen (§9 Q4, decided).
- **R5 — The recorded version is the shown version.** When a registration completes, the acceptance record of each
  document stores that document's current version identifier: the one its page shows at that moment (RNF-12:
  "Aceite registrado com timestamp e versão do documento"; RFC §6.2: "versão do documento aceito").
- **R6 — An outdated acceptance does not count.** A registration whose acceptance names a version that is not the
  current one, for either document, is refused and no account is created. The person accepts the current versions
  again before continuing. When the acceptance step is shown again after such a refusal and the person accepts again,
  the new acceptance is stamped with the versions the API reports as current at that moment (§7), not the versions
  the tab was loaded with; if that read fails, the person stays on the acceptance step with an error message and can
  try again (§8). The registration keeps the password, the e-mail verification and the Google sign-in the person
  already gave (each still expires as before), so it completes without repeating earlier steps. A registration in
  progress whose acceptance was given for an earlier version of either document has its acceptance cleared: when the
  person next reaches the acceptance step, its checkbox is unchecked (§9 Q2, Q21, decided).
- **R7 — The text comes from the owner.** Each version's text, in each language, is supplied by the owner, who is
  responsible for its legal review. No version is published without its text, and no placeholder text is shown in
  production (§9 Q1, decided). The RFC requires the owner's text to include:
  - in the Privacy Policy, which data is collected, why, where it is stored, for how long, with whom it may be shared,
    and how to request access, correction, export or deletion (RFC §6.2, "Aceite Contratual, Consentimento e
    Transparência");
  - in the Terms of Service, the data processing clause of art. 39 of the LGPD (RFC §6.2, "Papéis: Controlador e
    Operador");
  - a public contact for the Data Protection Officer (RFC §6.2, "Encarregado pelo Tratamento (DPO) e Resposta a
    Incidentes").

  The owner's review of the text checks this list; automated tests do not.
- **R8 — Published by a release.** A new version of a document reaches the pages only through a release of the
  product. There is no screen to edit the documents (§9 Q17, decided: a version becomes current when its release goes
  live).
- **R9 — Links keep the language.** Every link to a document leads to its page in the language of the page that holds
  the link. An address without a language (`/terms`, `/privacy`) follows the platform's existing language rule: the
  visitor's saved language, else the browser's preferred language when it is supported, else pt-BR.
- **R10 — Reading a document does not cost the registration.** Following a document link from the registration
  acceptance step opens the document in a new browser tab. The registration tab stays on its step with everything the
  person entered. On a document page, the header's back control is hidden when the tab has no earlier page to return
  to, as in a tab opened this way (§9 Q7, decided).
- **R11 — Nothing personal.** The pages show the same content to every visitor, show no personal or tenant data and
  collect nothing (RNF-15).
- **R12 — Readable on a phone.** The pages work on smartphones and desktops (RNF-16).
- **R13 — A published version never changes.** Once a version has been published, its text in each language stays
  exactly as published and stays kept in the product, also after a newer version becomes current. Any change to the
  text, however small, is a new version with a new identifier. The automated checks fail, naming the document, the
  version and the language, when the text of a published version changes or is removed. This keeps the exact text of
  every recorded version available to the owner (RNF-12: "registro rastreável"; §9 Q4, Q17, decided).
- **R14 — Every current version is complete.** The automated checks fail, naming the document, the version and the
  language, when a document's current version lacks its text in pt-BR or en-US. There is no fallback to the other
  language (R3; §9 Q8, decided).
- **R15 — Every section has its own address.** Each section and subsection heading in a document's text has an
  identifier, and the heading's address is the page's address followed by `#` and that identifier, for example
  `/pt-BR/privacy#cookies`. The identifier is derived from the heading's text the way GitHub derives heading anchors:
  letters are lower-cased, letters with accents are kept, punctuation and symbols are removed, spaces become hyphens,
  and when the same identifier appears again in one page the repeats get `-1`, `-2`, and so on, in page order. Each
  such heading shows a link to its own address, whose accessible name names the section (§8). Opening a heading's
  address shows the page with that heading at the top of the view. The document's title has no such link. Because the
  identifier follows the heading's text, it differs between languages when the headings differ, and it changes when
  a later version changes the heading (§9 Q18, decided; §9 Q19).

## 4. Behavior

### 4.1 Reading a document

1. A visitor, signed in or not, opens `/pt-BR/terms`.
2. The page shows the heading "Termos de Serviço", the line "Versão {version}" with the current Terms identifier, and
   the Terms text of that version in Portuguese.
3. `/en-US/terms` shows the same version in English. `/pt-BR/privacy` and `/en-US/privacy` do the same for the Privacy
   Policy.
4. Each section and subsection heading of the text shows a link to its own address (R15). Following it, or opening a
   shared address such as `/pt-BR/privacy#cookies`, brings that heading to the top of the view. An address whose
   `#` part names no heading shows the page from the top.
5. The page keeps the public layout used by the documents today: the shared public header and the footer with the
   cookie preferences link and the copyright line. The cookie banner shows on these pages as on any other until the
   visitor makes a choice. The header's back control is hidden when the tab has no earlier page (R10).

### 4.2 Address without a language

A visitor who opens `/terms` or `/privacy` is redirected to the same document under the language chosen by R9.

### 4.3 From the registration acceptance step

1. The step's acceptance sentence links "Termos de Serviço" and "Política de Privacidade" (pt-BR) or "Terms of
   Service" and "Privacy Policy" (en-US).
2. Following either link opens that document's page, in the registration's language, in a new tab (R10).
3. The person reads it, returns to the registration tab and accepts. The registration stamps the current version of
   each document on the acceptance.
4. On completion, the API checks that both stated versions are the current ones and stores one acceptance record per
   document with that document's version (R5). If either is not current, it refuses the registration (R6) and the
   web app shows the acceptance step again, unchecked, with a message saying which document changed (§8). If both
   changed, the message names the Terms of Service (§6, check order).
5. The person checks the acceptance again and continues. The web app reads the current version of both documents
   from the API (§7) and stamps them on this acceptance, so a tab opened before the release sends the new versions.
   The registration completes with the password, e-mail verification or Google sign-in already given, without
   repeating earlier steps (R6). If the read fails, the step stays with the error message of §8 and nothing is sent.

### 4.4 From the cookie banner

The banner's "Política de Privacidade" / "Privacy Policy" link opens `/{lang}/privacy` in the same tab, in the
language of the current page. The banner stays until the visitor makes a choice.

### 4.5 Publishing a new version

1. The owner supplies the new text in both languages and its identifier (R3, R7). The earlier version's text stays
   as it was (R13).
2. A release publishes it. From then on, both pages show the new version, and every registration that completes stores
   the new identifier.
3. A registration in progress whose acceptance was given for the earlier version has its acceptance cleared: when
   the person next reaches the acceptance step, its checkbox is unchecked (R6).
4. Existing accounts keep their records as they are and are not asked to accept again (§9 Q5).

### 4.6 Unknown addresses

Any address below a document's page, such as `/pt-BR/terms/2026-08-26`, shows the "page not found" screen with status
404 (R4).

## 5. Permissions and tenant isolation

| Action | Unauthenticated | Signed-in user (any tenant, or none) | Other tenant |
| --- | --- | --- | --- |
| Read a document's page | 200, the page | 200, the same page; no redirect | n/a: the pages hold no tenant data |
| Open an unknown address below a document | 404, "page not found" screen | 404, "page not found" screen | n/a |
| Complete registration with current versions | 201 (registration rules unchanged) | n/a (registration is for visitors) | n/a |
| Read the current version of each document (§7) | 200, both identifiers | 200, the same identifiers | n/a: no tenant data |

The pages hold no tenant or personal data, so tenant isolation does not apply to them (R11). Acceptance records belong
to a user, not to a tenant: they are created at registration, before any tenant exists, and as built each record
names its user and no tenant. RN-02 places the system's operational data in a tenant; account data such as these
records is not among it.

## 6. Errors

The pages themselves have no API and no error of their own. New registration errors (§9 Q2, decided):

| Situation | Status | `error` key | `field` |
| --- | --- | --- | --- |
| The registration states a Terms version that is not the current one | 409 | `terms.outdated` | `consent.termsVersion` |
| The registration states a Privacy Policy version that is not the current one | 409 | `privacy.outdated` | `consent.privacyVersion` |
| The registration has no Privacy Policy version, or an empty one | 422 | `privacyVersion.required` | `consent.privacyVersion` |
| The registration has no Terms version, or an empty one (today this answers a non-key message) | 422 | `termsVersion.required` | `consent.termsVersion` |

**Check order for registration** (§9 Q2, decided). The checks run in this order, and the first failure is the
response:
1. Request shape (422), as built. The two version checks are part of it. Within `consent`: `terms.required`, then
   `termsVersion.required`, then `privacyVersion.required`.
2. `terms.outdated`, then `privacy.outdated` (409).
3. The e-mail verification proof or the Google credential, as built (`token.invalid`, `token.expired`,
   `google.invalid`, `google.unavailable`).
4. `email.taken`, then `slug.taken` (409), as built.

The version checks come before the proof, e-mail and slug checks because they need neither Google nor the database,
and the person resolves them on the acceptance step without losing what they entered (R6). So:
- a consent with neither version returns `termsVersion.required` (AC-0013-28);
- a consent with `acceptedTerms` false and an empty Terms version returns `terms.required` (AC-0013-29);
- a registration with both versions outdated returns `terms.outdated` (AC-0013-10); the person accepts again, which
  stamps the current version of both documents (R6), so `privacy.outdated` does not follow;
- a registration with an outdated Terms version and an e-mail that is already registered returns `terms.outdated`
  (AC-0013-30); `email.taken`, which the web app sends to the account step, comes only on the next attempt.

Keys and statuses follow `docs/architecture/api-convention.md`; all four follow §9 Q2 (decided). Each needs pt-BR and
en-US copy (§8).

## 7. Contract impact

- `POST /auth/register`, request: `consent` gains `privacyVersion` (string, required, non-empty). `termsVersion` keeps
  its type and now names the Terms version only. Both `termsVersion` and `privacyVersion` get the error keys of §6.
- `POST /auth/register`, response: unchanged.
- Breaking: yes, for the registration request. Its only consumer is the web app; the release order goes in §11.
- `GET /legal/versions` (new, public; path proposed, `/plan` confirms it against `api-convention.md`): no parameters,
  no sign-in. Response 200 `{ "termsVersion": "2026-12-01", "privacyVersion": "2026-12-15" }`: each document's current
  identifier, the same ones the registration checks against (R3). It holds no personal or tenant data (R11). No error
  of its own; an unexpected failure is the convention's 500 `unexpected`. Consumer: the web app's registration
  acceptance step, when the person accepts again after a `terms.outdated` or `privacy.outdated` refusal (R6, §9 Q21).
  Not breaking: new endpoint.
- The document pages add no API endpoint. Within the web app and the API, the current identifier of each document is
  one shared value (R3, §9 Q17); a tab opened before a release reads it from `GET /legal/versions` instead.

## 8. UI states

**Terms page and Privacy Policy page** (`{doc}` is `terms` or `privacy`)

| State | What shows | Copy key |
| --- | --- | --- |
| Loading | None: the page arrives with its text | — |
| Empty | Not shipped: no version is published without its text (R7). The existing placeholder keys are removed (§9 Q1, decided) | `legal.{doc}.placeholder` (removed) |
| Success | Heading, version line, text of the current version | `legal.{doc}.title`, `legal.{doc}.updated` (`{version}`); the text itself is owner content |
| Section heading link (R15) | A link beside each section and subsection heading, pointing to the heading's own address; its accessible name names the section | `legal.heading-link` (`{section}`, proposed) |
| Error | No error state of its own | — |
| Unknown address below the page | "Page not found" screen | `not-found.h2`, `not-found.content`, `not-found.button`, `not-found.profile` |
| Back control in the header (shown only at phone widths, as built) | Shown when the tab has an earlier page; hidden when it has none, as in a tab opened from the registration acceptance step (R10, §9 Q7) | `common.back` |

**Registration acceptance step** (changes only)

| State | What shows | Copy key |
| --- | --- | --- |
| Links | Both documents linked inside the acceptance sentence, each opening in a new tab with a hint for screen readers (§9 Q7, AC-0013-19) | `auth.register.steps.third.accept-label`; `common.new-tab` (proposed) |
| Acceptance outdated (saved progress from an earlier version) | When the person next reaches the step: checkbox unchecked, no message | — |
| Terms changed during registration (API answered `terms.outdated`, also when both documents changed, §6) | Step shown again, checkbox unchecked, message; accepting again sends the current versions (R6) | `validation.terms.outdated` (proposed) |
| Privacy Policy changed during registration (API answered `privacy.outdated`) | Step shown again, checkbox unchecked, message; accepting again sends the current versions (R6) | `validation.privacy.outdated` (proposed) |
| Version missing (API answered `termsVersion.required` or `privacyVersion.required`; a defect, since the web app always sends both) | Step shown again, checkbox unchecked, message | `validation.termsVersion.required`, `validation.privacyVersion.required` (proposed) |
| Reading the current versions (accepting again after a refusal, §7) | "Eu li e concordo" shows as busy and cannot be pressed again until the read ends | — |
| Reading the current versions failed | Step stays, checkbox still checked, message; nothing is sent; pressing "Eu li e concordo" again retries the read | `validation.unexpected` (as built) |

Proposed copy (UI copy only, not legal text):

| Key | pt-BR | en-US |
| --- | --- | --- |
| `validation.terms.outdated` | Os Termos de Serviço foram atualizados. Leia a nova versão e aceite novamente para continuar. | The Terms of Service have been updated. Read the new version and accept again to continue. |
| `validation.privacy.outdated` | A Política de Privacidade foi atualizada. Leia a nova versão e aceite novamente para continuar. | The Privacy Policy has been updated. Read the new version and accept again to continue. |
| `validation.termsVersion.required` | Não foi possível registrar seu aceite. Aceite os termos novamente para continuar. | We could not record your acceptance. Accept the terms again to continue. |
| `validation.privacyVersion.required` | Não foi possível registrar seu aceite. Aceite os termos novamente para continuar. | We could not record your acceptance. Accept the terms again to continue. |
| `common.new-tab` | (abre em nova aba) | (opens in a new tab) |
| `legal.heading-link` | Link para a seção {section} | Link to the {section} section |

**Cookie banner**: unchanged; its link now reaches the Privacy Policy page (`consent.banner.policy-link`).

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | No text exists for either document. `docs/` and the copy catalog hold only the placeholders "O conteúdo … ainda será publicado" (`legal.*.placeholder`); the RFC lists required content (R7) but no text. ~~Who supplies it, in which languages, and does it ship before the pages?~~ Note for the text: RFC §6.2 names the operators "AWS (Amplify, Lambda, S3, SES), Google, Neon, Sentry", while SPEC-0009 §2 records the production entry chain as Cloudflare → load balancer → web app; the policy must name the operators actually in use. RFC §6.2 gives `dpo@planici.com.br` only as an example ("ex.:"). | **Decided (owner, 2026-11-27):** the owner supplies both documents in pt-BR and en-US, covering R7, with the real DPO address and the operators in use. Agents never draft or edit the text. Amended (owner, 2026-12-03): no lawyer reviews the texts, because the owner has no access to one; the owner publishes them as supplied and keeps the responsibility for their legal review (R7). The pages are not released before the text exists; the placeholder keys are removed. The text is a precondition of the release, not of this spec's approval. | The release (the owner's text, both languages) |
| 2 | ~~How do versions reach the acceptance records?~~ As built: the web app holds a Terms version and a Privacy Policy version (both "2026-08-26") but sends only the Terms one; the API stores it on the Terms, Privacy Policy and marketing records; it accepts any non-empty text; a missing version answers a message that is not an error key. Options: (a) the request states each document's version and the API refuses one that is not current; (b) the API ignores stated versions and records the current ones. | **Decided (owner, 2026-11-27): (a).** The request states each document's version and the API refuses one that is not current, as R5 and R6, with the keys and check order of §6 and the `privacyVersion` field of §7. (b) was not chosen because it would record a version the person may not have seen if a release lands mid-registration. The identifier format and the shared source are decided in Q17. | — |
| 3 | Accounts registered so far have acceptance records with version "2026-08-26", a version whose text was never published. Does production hold real accounts? What happens to those records? | The first published version gets its own identifier (a new date label, R3), never "2026-08-26", so no record claims acceptance of a text that did not exist. The owner says whether production holds real accounts; if it does, how they accept is Q5. | No, but answer before release |
| 4 | ~~Should earlier versions be readable publicly, so a person can see what they accepted?~~ The RFC asks for the version to be recorded, not published. | **Decided (owner, 2026-11-27): no, in the MVP.** Each published version's text stays kept and unchanged in the product (R13, decided with Q17), so the owner can produce the text of any recorded version through the DPO channel, and a public archive later needs only pages, not new storage. If the owner wants a public archive, add pages per version and an AC for an unknown version; until then AC-0013-08 applies. | — |
| 5 | When a document changes, must existing accounts accept the new version? The RFC is silent. | Out of scope here. A separate spec if the owner wants re-acceptance (for example, on the next sign-in). | No |
| 6 | Is a separate cookie policy needed? The RFC asks for none. The banner links to the Privacy Policy, and the cookie preferences dialog lists every cookie with purpose and duration. | No separate page. The owner's Privacy Policy includes a cookies section consistent with the preferences dialog. | No |
| 7 | ~~Should the registration links open in a new tab?~~ As built they navigate in the same tab, and the progress kept for the tab omits the password, the e-mail verification proof and the Google credential. Coming back sends the person to the e-mail code step (e-mail sign-up) or to the first step (Google sign-up). The public header's back control has nothing to return to in a new tab. | **Decided (owner, 2026-11-27): yes,** a new tab, with the hint `common.new-tab` for screen readers (R10, AC-0013-05, AC-0013-18, AC-0013-19). On the document pages, the back control is hidden when the tab has no earlier page (R10, AC-0013-20). | — |
| 8 | ~~Which language prevails, and what does the en-US page show if no English text exists at launch?~~ | **Decided (owner, 2026-11-27): (a).** The owner supplies both languages; which one prevails is stated in the owner's text. No fallback: a version without its en-US text is not published (R14, AC-0013-27). Option (b), the Portuguese text under a `legal.untranslated` notice, was not chosen, and that key is dropped. The en-US text is part of Q1. | — |
| 9 | Does "Exibição obrigatória no onboarding" (RNF-12) require the person to open or scroll the documents before accepting? | No. The mockup (RFC §4.2, "Registro — Passo 5") shows a link and the acceptance is mandatory. Linking both documents in the step meets it. | No |
| 10 | Wording conflicts: RNF-12 says "termos de uso"; the mockup's step 5 shows only the Terms of Service; RFC §6.2 and the built step name both documents and say "Termos de Serviço"; the built step's title is "Termos de uso". | Follow RFC §6.2: two documents, "Termos de Serviço". Align RNF-12 and the mockup in an editorial change. The step title is left as is in this spec. | No |
| 11 | Should the documents be linked from more places: the footers of login, registration and the document pages, the signed-in area, e-mails? The RFC asks for none. | Not in this spec. A follow-up if the owner wants it. | No |
| 12 | The acceptance time stored on a record is the time the browser stamped at the acceptance step. Is that acceptable? The server also stores when it created the record. | Yes, no change. | No |
| 13 | The marketing consent record stores the Terms version, although the marketing consent sentence has no version of its own. | Out of scope; unchanged until a spec for marketing communications. | No |
| 14 | `docs/schema.dbml` does not list the acceptance records table. | Editorial amendment of `docs/schema.dbml`, no behavior. | No |
| 15 | R5 and R6 change registration, which has no spec of its own. Keep them here or split? | Keep them here: RNF-12 ties the version shown to the version recorded. The owner may split them into a registration spec. | No |
| 16 | RN-01 read literally allows unauthenticated access only to public resources "vinculados a um tenant válido". The document pages belong to no tenant. | RN-01 governs tenant resources. Platform pages needed before an account exists (login, registration, the documents) are outside it, as login and registration already are. Editorial clarification of RN-01. | No |
| 17 | ~~How are versions identified and kept?~~ | **Decided (owner, 2026-11-27):** a date label `YYYY-MM-DD` per document, chosen by the owner; the version becomes current when its release goes live (R3). Every published version's text, in each language, is kept and never changes; any change is a new version (R13). The web app and the API read each document's current identifier from one shared source (R3). The owner also chose MDX files as the authoring format; that is recorded for `/plan` in §11. | — |
| 18 | ~~How is a section heading's identifier formed?~~ | **Decided (owner, 2026-11-27):** derived from the heading's text with GitHub's heading-anchor rule (R15). The tool is recorded for `/plan` in §11. | — |
| 19 | With identifiers derived from the heading text, a heading's address differs between pt-BR and en-US and changes when a later version rewords the heading, so a shared link such as `/pt-BR/privacy#cookies` may stop pointing at its section. Should headings that other pages link to get a fixed identifier written in the text, the same in both languages? | Not now: no page links to a section yet (§4.4 links the whole Privacy Policy). Revisit when one does, for example a cookie banner link to the cookies section. | No |
| 20 | Step order conflicts with the RFC. RFC §4.2 puts "Registro — Passo 4: Informações Pessoais", whose actions end with "Criar a conta", before "Registro — Passo 5: Termos de Serviço", and RFC §4.3 steps 6-7 do the same: acceptance comes after the display name. As built, the acceptance step comes first and the profile step ("Criar conta") completes the registration; §4.3, AC-0013-15, AC-0013-17 and AC-0013-18 assume the as-built order. | Follow the as-built order: acceptance, then the profile step that creates the account. Align RFC §4.2 and §4.3 in an editorial change, as Q10. | No |
| 21 | ~~Where does a registration tab opened before a release read the current versions from?~~ The tab stamps the version it was loaded with, so after `terms.outdated` or `privacy.outdated` it would stamp the old version again and be refused again, and reloading would lose the password, the e-mail proof and the Google credential (Q7). The error body cannot carry the versions: `api-convention.md` allows only `error` and `field`. Options: (a) the tab reads the current versions from a public API read when the person accepts again; (b) the web app reloads and the person repeats the e-mail code and password steps, or the Google sign-in. | **Decided (owner, 2026-11-30): (a).** `GET /legal/versions` (§7), read when the person accepts again after a refusal (R6, §4.3 step 5, §8, AC-0013-17, AC-0013-31, AC-0013-32). The API decides what is current, so the tab and the check agree even if the web app and the API are released apart. | — |

## 10. Acceptance criteria

"Current Terms version" and "current Privacy Policy version" are the identifiers of R3. Where a criterion needs
concrete identifiers it uses "2026-12-01" for the Terms and "2026-12-15" for the Privacy Policy; they are examples, not
the real identifiers (§9 Q3).

```gherkin
AC-0013-01
Given a visitor who is not signed in
And   the current <document> version is <version>
When  they open <address>
Then  the page shows the heading <heading>
And   it shows the line "<version line>"
And   it shows the <language> text of <document> version <version>
And   they were not asked to sign in

Examples:
  | address        | document         | version    | heading              | version line       | language   |
  | /pt-BR/terms   | Terms            | 2026-12-01 | Termos de Serviço    | Versão 2026-12-01  | Portuguese |
  | /en-US/terms   | Terms            | 2026-12-01 | Terms of Service     | Version 2026-12-01 | English    |
  | /pt-BR/privacy | Privacy Policy   | 2026-12-15 | Política de Privacidade | Versão 2026-12-15 | Portuguese |
  | /en-US/privacy | Privacy Policy   | 2026-12-15 | Privacy Policy       | Version 2026-12-15 | English    |
```

```gherkin
AC-0013-02
Given a signed-in user who is a member of tenant "studio-ana"
When  they open <address>
Then  they stay on <address>
And   the page shows the same heading, version line and text a visitor who is not signed in sees

Examples:
  | address        |
  | /pt-BR/terms   |
  | /en-US/privacy |
```

```gherkin
AC-0013-03
Given a visitor with saved language <saved> and a browser that prefers <browser>
When  they open <address>
Then  they are redirected to <destination>

Examples:
  | saved | browser | address  | destination    |
  | none  | en-US   | /terms   | /en-US/terms   |
  | none  | fr-FR   | /terms   | /pt-BR/terms   |
  | en-US | pt-BR   | /privacy | /en-US/privacy |
  | none  | pt-BR   | /privacy | /pt-BR/privacy |
```

```gherkin
AC-0013-04
Given a visitor on the acceptance step of registration at <registration>
When  they follow the link <link>
Then  the page <destination> opens and shows that document

Examples:
  | registration    | link                    | destination    |
  | /pt-BR/register | Termos de Serviço       | /pt-BR/terms   |
  | /pt-BR/register | Política de Privacidade | /pt-BR/privacy |
  | /en-US/register | Terms of Service        | /en-US/terms   |
  | /en-US/register | Privacy Policy          | /en-US/privacy |
```

```gherkin
AC-0013-05
Given a visitor signing up with e-mail who has verified their e-mail, set a password and reached the acceptance step
When  they follow the link "Termos de Serviço"
Then  the Terms page opens in a new tab
And   the registration tab still shows the acceptance step
# Follows §9 Q7. The registration tab's next action is AC-0013-18.
```

```gherkin
AC-0013-06
Given a visitor who has not made a cookie choice, on <page>
When  they follow the cookie banner's link <link>
Then  they are on <destination>
And   the cookie banner is still shown

Examples:
  | page         | link                    | destination    |
  | /pt-BR/login | Política de Privacidade | /pt-BR/privacy |
  | /en-US/login | Privacy Policy          | /en-US/privacy |
```

```gherkin
AC-0013-07
Given the current Terms version is "2026-12-01"
When  a visitor opens /pt-BR/terms and then /en-US/terms
Then  both pages show the version identifier "2026-12-01"
```

```gherkin
AC-0013-08
Given a visitor who is not signed in
When  they open <address>
Then  the response status is 404
And   the page shows the "page not found" screen (`not-found.h2`)

Examples:
  | address                  |
  | /pt-BR/terms/2026-08-26  |
  | /en-US/privacy/archive   |
```

```gherkin
AC-0013-09
Given the current Terms version is "2026-12-01" and the current Privacy Policy version is "2026-12-15"
When  a visitor completes registration with <provider>, having accepted on the acceptance step
Then  the new account has a Terms of Service acceptance record with version "2026-12-01"
And   it has a Privacy Policy acceptance record with version "2026-12-15"

Examples:
  | provider |
  | e-mail   |
  | Google   |
```

```gherkin
AC-0013-10
Given the current Terms version is "2026-12-01" and the current Privacy Policy version is "2026-12-15"
When  a registration request states Terms version "2026-08-26" and Privacy Policy version <privacy>
Then  the response is 409 with { "error": "terms.outdated", "field": "consent.termsVersion" }
And   no account exists for that e-mail

Examples:
  | privacy    |
  | 2026-12-15 |
  | 2026-08-26 |
# Second row: both versions outdated; the Terms check comes first (§6, check order).
```

```gherkin
AC-0013-11
Given the current Privacy Policy version is "2026-12-15"
When  a registration request states the current Terms version and Privacy Policy version "2026-08-26"
Then  the response is 409 with { "error": "privacy.outdated", "field": "consent.privacyVersion" }
And   no account exists for that e-mail
```

```gherkin
AC-0013-12
Given a registration request that is valid except that its consent <privacy version>
When  it is sent
Then  the response is 422 with { "error": "privacyVersion.required", "field": "consent.privacyVersion" }
And   no account exists for that e-mail

Examples:
  | privacy version                              |
  | has no Privacy Policy version                |
  | has an empty Privacy Policy version ("")     |
```

```gherkin
AC-0013-13
Given a registration request that is valid except that its consent <terms version>
When  it is sent
Then  the response is 422 with { "error": "termsVersion.required", "field": "consent.termsVersion" }
And   no account exists for that e-mail

Examples:
  | terms version                                |
  | has an empty Terms version ("")              |
  | has no Terms version                         |
```

```gherkin
AC-0013-14
Given a registration in progress whose acceptance was given when the current <document> version was <old>
And   the current <document> version is now <new>
When  the person returns to the registration page
Then  when they next reach the acceptance step, its acceptance checkbox is unchecked
And   no message shows on that step

Examples:
  | document       | old        | new        |
  | Terms          | 2026-12-01 | 2027-01-10 |
  | Privacy Policy | 2026-12-15 | 2027-01-10 |
```

```gherkin
AC-0013-15
Given a visitor on the profile step ("Criar conta") of registration
When  they complete it and the API answers <error>
Then  the acceptance step is shown with the message <copy key>
And   its acceptance checkbox is unchecked
And   no account exists for that e-mail

Examples:
  | error                   | copy key                           |
  | terms.outdated          | validation.terms.outdated          |
  | privacy.outdated        | validation.privacy.outdated        |
  | termsVersion.required   | validation.termsVersion.required   |
  | privacyVersion.required | validation.privacyVersion.required |
```

```gherkin
AC-0013-16
Given a browser window 360 px wide
When  a visitor opens /pt-BR/privacy
Then  the heading, the version line and the whole text fit the window width with no horizontal scrolling
```

```gherkin
AC-0013-17
Given a visitor signing up with <provider> in a registration tab loaded while <document> version "2026-08-26" was current
And   a release has since made the current Terms version "2026-12-01" and the current Privacy Policy version "2026-12-15"
And   the API refused their registration with <error>, and the acceptance step is shown again, unchecked
When  they check the acceptance, press "Eu li e concordo" and then "Criar conta", entering nothing else
Then  the registration request is answered 201
And   the new account has a Terms of Service acceptance record with version "2026-12-01"
And   it has a Privacy Policy acceptance record with version "2026-12-15"

Examples:
  | provider | error            | document       |
  | e-mail   | terms.outdated   | Terms          |
  | Google   | privacy.outdated | Privacy Policy |
# Follows R6 and §9 Q21: the tab stamps the versions the API reports as current, not the ones it was loaded with;
# the password, e-mail verification and Google sign-in already given are kept.
```

```gherkin
AC-0013-18
Given a visitor signing up with e-mail who has verified their e-mail, set a password, reached the acceptance step and opened the Terms page in a new tab from it
When  they return to the registration tab, check the acceptance and press "Eu li e concordo"
Then  the profile step ("Criar conta") is shown, not the e-mail code step or the password step
# Follows §9 Q7.
```

```gherkin
AC-0013-19
Given a visitor on the acceptance step at <registration>
When  a screen reader reads the link <link>
Then  the link's accessible name is <link> followed by <hint> (`common.new-tab`)

Examples:
  | registration    | link              | hint                 |
  | /pt-BR/register | Termos de Serviço | (abre em nova aba)   |
  | /en-US/register | Privacy Policy    | (opens in a new tab) |
# Follows §9 Q7.
```

```gherkin
AC-0013-20
Given a browser window 360 px wide
When  a visitor opens <address> <how>
Then  the header's back control (`common.back`) is <back control>

Examples:
  | address        | how                                                                                | back control |
  | /pt-BR/terms   | in a new tab, by following "Termos de Serviço" on the registration acceptance step | not shown    |
  | /pt-BR/privacy | in the same tab, by following the cookie banner's link on /pt-BR/login             | shown        |
# Follows R10 and §9 Q7.
```

```gherkin
AC-0013-21
Given the current Privacy Policy version has a section heading <heading> in <lang>
When  a visitor opens /<lang>/privacy
Then  that heading shows a link to /<lang>/privacy#<identifier>
And   the link's accessible name is <name>

Examples:
  | lang  | heading | identifier | name                           |
  | pt-BR | Cookies | cookies    | Link para a seção Cookies      |
  | en-US | Cookies | cookies    | Link to the Cookies section    |
```

```gherkin
AC-0013-22
Given the current Privacy Policy version has, below its first screen of text, a section heading "Cookies" in pt-BR
When  a visitor opens /pt-BR/privacy#cookies
Then  the page shows with the "Cookies" heading at the top of the view
```

```gherkin
AC-0013-23
Given the current Terms version in pt-BR has the section headings <headings>, in this order
When  a visitor opens /pt-BR/terms
Then  the headings' links point to /pt-BR/terms#<identifiers>, in the same order

Examples:
  | headings                         | identifiers                 |
  | "1. Quem somos?"                 | 1-quem-somos                |
  | "Retenção de dados"              | retenção-de-dados           |
  | "Exemplos", "Exemplos"           | exemplos, exemplos-1        |
# Follows R15 and §9 Q18 (GitHub's heading-anchor rule).
```

```gherkin
AC-0013-24
Given the current Terms version has no heading whose identifier is "nao-existe"
When  a visitor opens /pt-BR/terms#nao-existe
Then  the response status is 200
And   the page shows the Terms from the top
```

```gherkin
AC-0013-25
Given version "2026-12-01" of the Terms of Service has been published
When  its pt-BR text is changed in any way and the automated checks run
Then  the checks fail
And   the failure names the Terms of Service, version "2026-12-01" and pt-BR
```

```gherkin
AC-0013-26
Given version "2026-12-01" of the Privacy Policy has been published and version "2027-03-01" is now current
When  the en-US text of version "2026-12-01" is removed and the automated checks run
Then  the checks fail
And   the failure names the Privacy Policy, version "2026-12-01" and en-US
```

```gherkin
AC-0013-27
Given the current Terms version is "2026-12-01" and it has a pt-BR text but no en-US text
When  the automated checks run
Then  the checks fail
And   the failure names the Terms of Service, version "2026-12-01" and en-US
# Follows R14 and §9 Q8 (a).
```

```gherkin
AC-0013-28
Given a registration request that is valid except that its consent has neither a Terms version nor a Privacy Policy version
When  it is sent
Then  the response is 422 with { "error": "termsVersion.required", "field": "consent.termsVersion" }
And   no account exists for that e-mail
# Follows §6, check order 1: termsVersion.required comes before privacyVersion.required.
```

```gherkin
AC-0013-29
Given a registration request that is valid except that its consent has "acceptedTerms" false and an empty Terms version
When  it is sent
Then  the response is 422 with { "error": "terms.required", "field": "consent.acceptedTerms" }
And   no account exists for that e-mail
# Follows §6, check order 1: terms.required comes before termsVersion.required.
```

```gherkin
AC-0013-30
Given the current Terms version is "2026-12-01"
And   an account already exists for the e-mail "ana@example.com"
When  a registration request for "ana@example.com" states Terms version "2026-08-26" and the current Privacy Policy version
Then  the response is 409 with { "error": "terms.outdated", "field": "consent.termsVersion" }
And   the existing account for "ana@example.com" is unchanged
# Follows §6, check order: the version checks (2) come before email.taken (4).
```

```gherkin
AC-0013-31
Given the current Terms version is "2026-12-01" and the current Privacy Policy version is "2026-12-15"
When  a client that is not signed in sends GET /legal/versions
Then  the response is 200 with { "termsVersion": "2026-12-01", "privacyVersion": "2026-12-15" }
# Follows §7 and §9 Q21.
```

```gherkin
AC-0013-32
Given a visitor whose registration the API refused with "terms.outdated", on the acceptance step shown again
And   reading the current versions from the API fails
When  they check the acceptance and press "Eu li e concordo"
Then  the acceptance step stays shown with the message `validation.unexpected`
And   its acceptance checkbox is still checked
And   no registration request is sent
# Follows R6 and §8.
```

## 11. Implementation plan

Written by `/plan` on 2026-11-30 for spec v1.0. `plan_status` stays Draft until the owner approves it.

### Scope

```scope
packages/schemas/src/legal/*
packages/schemas/src/auth/requests.ts
packages/schemas/src/auth/errors.ts
packages/schemas/src/index.ts
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
apps/api/src/config/app.routes.ts
apps/api/src/app.module.ts
apps/api/src/modules/legal/*
apps/api/src/modules/auth/auth.module.ts
apps/api/src/modules/auth/domain/errors/auth.errors.ts
apps/api/src/modules/auth/commands/register-user/*
apps/api/test/setup/test-app.ts
apps/api/test/utils/forms-fixtures.ts
apps/api/test/e2e/legal*
apps/api/test/e2e/auth.e2e-spec.ts
apps/api/test/e2e/tenants.e2e-spec.ts
apps/api/test/e2e/client-address.e2e-spec.ts
apps/web/next.config.ts
apps/web/vitest.config.mts
apps/web/tsconfig.json
apps/web/src/mdx-components.tsx
apps/web/src/content/legal/registry.ts
apps/web/src/content/legal/published.json
apps/web/src/lib/legal.ts
apps/web/src/lib/api/legal.ts
apps/web/src/lib/api/register.ts
apps/web/src/types/register.ts
apps/web/src/app/api/_lib/http.ts
apps/web/src/app/api/legal/*
apps/web/src/app/?lang?/?legal?/*
apps/web/src/app/?lang?/?auth?/_components/auth-header.tsx
apps/web/src/app/?lang?/?auth?/register/_lib/register-flow.ts
apps/web/src/app/?lang?/?auth?/register/_lib/register-draft.ts
apps/web/src/app/?lang?/?auth?/register/_components/register-flow.tsx
apps/web/src/app/?lang?/?auth?/register/_components/steps/steps.tsx
apps/web/tests/legal-*
apps/web/tests/fixtures/legal/*
apps/web/tests/register-terms-step.test.tsx
apps/web/tests/register-consent.test.tsx
apps/web/tests/register-legal-versions.test.ts
apps/web/tests/cookie-banner.test.tsx
apps/web/tests/auth-header.test.tsx
apps/web/tests/bff-legal-routes.test.ts
apps/web/tests/bff-auth-routes.test.ts
.github/workflows/ci.yaml
apps/web/src/content/legal/terms/*
apps/web/src/content/legal/privacy/*
apps/web/package.json
pnpm-lock.yaml
```

`?lang?`, `?legal?` and `?auth?` match the folders `[lang]`, `(legal)` and `(auth)`: in the lock's glob match, `[…]`
would be a character class. Since 1.4 the text folders are in the lock only so an agent can transcribe the owner's final
texts (P-13); agents still never write or change their wording (§9 Q1). `apps/web/package.json` and `pnpm-lock.yaml`
are in the lock only for the owner's `pnpm add` of P-14; agents never edit them.

### What exists today (evidence, 2026-11-30)

- **No document page.** `apps/web/src/app/[lang]/(legal)/layout.tsx` exists (auth header, `<main>`, footer with
  `CookieSettingsLink` and `common.footer`) but holds no page. `proxy.ts` already lists `/terms` and `/privacy` as
  public with `whenAuthenticated: "allow"` (exact match, so `/terms/x` is not public but not protected either).
- **Unknown addresses.** No catch-all route and no root `not-found`. An unknown path under `[lang]` falls to Next's
  built-in `/_not-found` (404, English "This page could not be found."), not the localized `[lang]/not-found.tsx`
  screen, which renders only when a route inside `[lang]` calls `notFound()`.
- **Versions.** `apps/web/src/lib/legal.ts` holds `TERMS_VERSION` and `PRIVACY_VERSION` (both `"2026-08-26"`);
  `PRIVACY_VERSION` has no consumer. `stampStep` (`register/_lib/register-flow.ts`) stamps `TERMS_VERSION`; the terms
  step's `isComplete` requires `termsVersion === TERMS_VERSION`; `restoreRegisterDraft` (`register-draft.ts`) clears the
  acceptance when the stored `termsVersion` differs. The draft lives in `sessionStorage` and drops the password, the
  e-mail proof and the Google credential.
- **Request.** `ConsentSchema` (`packages/schemas/src/auth/requests.ts`) has `termsVersion: z.string().min(1)`, which
  answers a Zod sentence, not a key (422 `"Too small: expected string…"`, field `consent.termsVersion`). An extra
  `privacyVersion` is stripped today. `ZodBody` returns the first issue, `field` = `path.join('.')`.
- **Handler order** (`register-user.handler.ts`): `Email`/`Slug` value objects (422) → e-mail proof or Google
  credential → `email.taken` → `slug.taken` → create. `consentRows` writes `terms_of_service`, `privacy_policy` and
  `marketing` with `version: consent.termsVersion`.
- **Storage.** `user_consents` has one `version text` per row and a `document` enum; a separate Privacy Policy version
  needs no migration.
- **Precedent for a shared version.** `CLIENT_CONSENT_TEXT_VERSION` (`packages/schemas/src/clients/consent.ts`) is read
  by the API through the DI token `CLIENT_CONSENT_VERSION`, overridden in e2e by `createTestApp({ consentTextVersion })`,
  and compared in the handler (`consentText.outdated`, 409). This plan copies that shape.
- **Error routing in the web app** (`register-flow.tsx`): proof errors → verify/account; `email.taken` → account;
  password fields → password; `terms.required` or `field` `consent`/`acceptedTerms` → terms. The new keys
  (field `consent.termsVersion`/`consent.privacyVersion`) match none of these today.
- **Links.** The terms step's links (`steps.tsx`) and the cookie banner's link use the locale-aware `Link` from
  `@/i18n/navigation`, same tab, no `target`. The auth header's back control calls `router.back()` with no history
  check and is hidden by CSS from `lg` up.
- **Tooling.** No MDX package, no `.mdx` file, no `mdx-components`, no slug helper. `next.config.ts` has no `turbopack`
  key; the build uses Turbopack. Web tests: Vitest + jsdom, flat `apps/web/tests/*.test.ts(x)`, no browser e2e. API:
  co-located `*.spec.ts`, e2e in `apps/api/test/e2e` (Testcontainers). The e2e app does not fake the Google verifier,
  so Google registration is proven in the handler's unit test. Existing tests register with `termsVersion:
  "2026-01-01"` (API) and `"2026-09"` (web BFF test).
- **Release unit.** The web app and the API run in the same ECS task and reach each other on `127.0.0.1`; one deploy
  swaps both images.

### Decisions (owner to confirm with the plan)

- **P-1 One shared value.** `LEGAL_VERSIONS = { terms, privacy }` in `packages/schemas/src/legal/versions.ts`, read by
  the web app directly and by the API through the DI token `LEGAL_VERSIONS` (provided by a new `LegalModule` with
  `useValue: LEGAL_VERSIONS`, exported to `AuthModule`). `createTestApp` gains `legalVersions` to override it. The value
  stays `"2026-08-26"` until the owner's step 8 sets the first real identifiers (§9 Q3).
- **P-2 `GET /api/v1/legal/versions`.** New route root `legal`; `queries/get-legal-versions/` with query, handler and
  `*.http.ts` controller, public (no guard), global throttle, `@Header('Cache-Control', 'no-store')` so a cached answer
  cannot bring back the refusal loop (re-check suggestion 6, settled here without a spec change). The BFF route
  `GET /api/legal/versions` forwards it with `api()` and `parseUpstream`; `route()` already sends `no-store`.
- **P-3 Registration checks.** In `RegisterUserHandler`, right after the `Email`/`Slug` value objects and before the
  proof or Google check: `termsVersion !== versions.terms` → `TermsOutdatedError` (409, `consent.termsVersion`), then
  `privacyVersion !== versions.privacy` → `PrivacyOutdatedError` (409, `consent.privacyVersion`). No format check: any
  other value is outdated (§6). The `privacy_policy` row stores `privacyVersion`; `marketing` keeps `termsVersion`
  (§9 Q13).
- **P-4 Request keys.** `termsVersion` and `privacyVersion` become `z.string({ error: "<k>" }).min(1, { error: "<k>" })`
  with `termsVersion.required` / `privacyVersion.required`, declared after `acceptedTerms` and `termsVersion` in that
  order, so the first issue follows §6 step 1.
- **P-5 Registration flow.** `register-flow.tsx` keeps `currentVersions` in state, starting from `LEGAL_VERSIONS`;
  `stampStep` and the terms step's `isComplete` take it as a parameter, so a tab that read new versions is not sent
  back to the step. The draft gains `privacyVersion`; restore clears the acceptance when either stored version differs
  from `LEGAL_VERSIONS` (AC-0013-14). Any of `terms.required`, `termsVersion.required`, `privacyVersion.required`,
  `terms.outdated`, `privacy.outdated` clears the acceptance and shows the terms step with its message. After
  `*.outdated`, the next "Eu li e concordo" first calls `GET /api/legal/versions` (`lib/api/legal.ts`): while it runs
  the button is busy and disabled; on success the versions are stored and stamped and the flow continues; on failure
  the step shows `validation.unexpected`, keeps the checkbox checked and sends nothing.
- **P-6 Pages.** Server components `(legal)/terms/page.tsx` and `(legal)/privacy/page.tsx` render a shared
  `(legal)/_components/legal-document.tsx`: `<h1>` from `legal.{doc}.title`, the line `legal.{doc}.updated`, then the
  MDX of the current version in the page's language. `(legal)/terms/[...rest]/page.tsx` and
  `(legal)/privacy/[...rest]/page.tsx` call `notFound()`, which renders the localized `[lang]/not-found.tsx` with 404
  (AC-0013-08). The pages read no session, so every visitor gets the same page.
- **P-7 MDX and heading addresses (owner choices of 2026-11-27, §9 Q17, Q18).** `@next/mdx` with
  `rehypePlugins: [["rehype-slug"]]`: Turbopack only accepts plugins named by string. `rehype-slug` sets each heading's
  `id` with `github-slugger`, GitHub's rule, at compile time, so duplicates get `-1`, `-2` in page order without
  render-time state. This replaces adding `github-slugger` directly; the owner confirms. `src/mdx-components.tsx` maps
  `h2`–`h6` to `(legal)/_components/legal-section-heading.tsx`, which renders the heading with its `id` and a link to
  `#id` whose accessible name is `legal.heading-link` with the heading's text. The texts start their sections at `##`;
  the page's `<h1>` is the title and has no link (R15). If the header covers a heading opened by address, the heading
  gets a `scroll-margin-top` (checked in M-1).
- **P-8 Where texts live.** `apps/web/src/content/legal/<terms|privacy>/<version>.<pt-BR|en-US>.mdx`, written only by
  the owner. `content/legal/registry.ts` maps document → version → language → `() => import(…)`, and
  `content/legal/published.json` lists `{ document, version, locale, sha256 }` for every published text. For the
  checks, a text is "published" once its entry is in `published.json` on `main`, the branch releases come from
  (v0.6 suggestion 1, settled here for the checks only). `published.json` is append-only: an entry that is on `main`
  never changes and is never removed (P-9).
- **P-9 Text checks (R13, R14).** `apps/web/tests/legal-content-check.ts` is a pure function. In: the text files,
  this branch's `published.json`, `main`'s `published.json` and the current versions. Out: failures, each naming
  document, version and language:
  1. an entry on `main` that is missing or different in this branch's `published.json` (append-only, P-8);
  2. a listed text whose file is missing or whose hash differs from its entry (R13);
  3. a current version without its pt-BR or en-US text (R14);
  4. a text file with no entry. Only this failure prints the file's hash, so a new version can be listed; a changed
     or removed text never gets a hash to copy.

  Fixture cases prove AC-0013-25 to -27, including a text changed together with its entry and a text removed
  together with its entry: both fail on rule 1. One more test runs the check on the real `content/legal` folder,
  `LEGAL_VERSIONS` and `main`'s manifest, read with `git show origin/main:apps/web/src/content/legal/published.json`.
  No such file on `main` means no entries yet; a missing `origin/main` ref fails the test with a message naming the
  ref, so the guard is never skipped silently. The CI unit-test job runs `git fetch --no-tags --depth=1 origin main`
  before `pnpm test`, because its checkout is shallow.
- **P-10 Back control.** The auth header gets a prop `hideWithoutHistory`, passed only by the `(legal)` layout, so the
  login and registration pages do not change. With it, the control stays hidden until mount and shows when
  `window.history.length > 1`.
- **P-11 Links.** The terms step's two links get `target="_blank"`, `rel="noopener noreferrer"` and a visually hidden
  `common.new-tab` text inside the link (AC-0013-19). The cookie banner's link does not change.
- **P-12 The owner's text gates `/done`.** Step 8 is the owner's commit on this branch: the texts, `published.json`
  and the real identifiers in `LEGAL_VERSIONS`. Before it, the real-content test of P-9 fails by design, and only that
  test. `/done` and the merge wait for it; §9 Q3 is answered before release. The `.mdx` files are outside the scope
  block, so `task-lock.sh check` lists them; `/done` reports them as the owner's expected step-8 files, and any other
  file outside scope is still a finding. Amended in 1.4: the text folders are in the scope block for P-13.
- **P-13 Owner's text, transcribed (owner decision of 2026-11-30).** Once the owner supplies the final text of a
  version in both languages, with no placeholder left and declared final by the owner (§9 Q1; no lawyer review, owner decision of 2026-12-03), an agent may convert it
  into the `.mdx` files of P-8. The wording is copied exactly; only the markup is produced: sections start at `##`,
  lists, bold, links and tables keep their structure. The document's title, its version or effective-date line and
  any drafting note are not copied, because the page shows the title and the version line (R4). An agent never
  drafts, translates, shortens or corrects the wording; a wording problem it notices is reported to the owner, who
  changes the source. §9 Q1 stands.
- **P-14 Tables (owner decision of 2026-11-30).** The Privacy Policy's source has tables. MDX reads Markdown tables
  only with `remark-gfm`, so `next.config.ts` names it by string next to `rehype-slug` (`remarkPlugins:
  [["remark-gfm"]]`, Turbopack), and `vitest.config.mts` adds it to the `.mdx` fixture compile. The legal document
  view styles `table`, `th` and `td` with the design tokens and lets a wide table scroll sideways on a phone (R12).
  Test: a fixture with a table renders a table whose first row is header cells (`legal-pages.test.tsx`).

### Contracts

- `packages/schemas/src/legal/versions.ts` (new): `LEGAL_VERSIONS` constant and its type.
- `packages/schemas/src/legal/responses.ts` (new): `LegalVersionsResponseSchema` = `{ termsVersion: string,
  privacyVersion: string }`, `LegalVersionsResponse` type.
- `packages/schemas/src/auth/requests.ts`: `ConsentSchema` gains `privacyVersion` (required, non-empty) and keyed
  errors on `termsVersion` (P-4). `RegisterRequestInput` and `ConsentInput` follow.
- `packages/schemas/src/auth/errors.ts`: append `terms.outdated`, `privacy.outdated`, `termsVersion.required`,
  `privacyVersion.required` to `AUTH_ERROR_CODES`.
- `packages/schemas/src/index.ts`: re-export `legal/versions` and `legal/responses`.
- `packages/i18n` (both locales): add `validation.terms.outdated`, `validation.privacy.outdated`,
  `validation.termsVersion.required`, `validation.privacyVersion.required`, `common.new-tab`, `legal.heading-link`
  with the §8 copy; remove `legal.terms.placeholder` and `legal.privacy.placeholder` (unused).
- Breaking: the registration request (`privacyVersion` required). Consumers: the API controller, the web BFF route
  (`readBody`) and `lib/api/register.ts`, all in this plan; one deploy swaps both apps (R-4 covers open tabs). The new
  endpoint is additive.

### Persistence

None. `user_consents.version` is per row, so the `privacy_policy` row stores its own version with no migration. A
rollback loses nothing; rows written after the deploy keep correct versions under the old code's reading.

### API

| Method and path | Status codes | Guards | ACs |
| --- | --- | --- | --- |
| `GET /api/v1/legal/versions` (new) | 200 `{ termsVersion, privacyVersion }`; 500 `unexpected` | none (public), global throttle; `Cache-Control: no-store` | AC-0013-31 |
| `POST /api/v1/auth/register` (changed) | 201 as built; 409 `terms.outdated` / `privacy.outdated`; 422 `terms.required`, `termsVersion.required`, `privacyVersion.required`; the rest as built | none (public), `@Throttle` 5/60 s as built | AC-0013-09 to -13, -17, -28 to -30 |

Files: `modules/legal/legal.module.ts`, `modules/legal/ports/legal-versions.ts` (token and type),
`modules/legal/queries/get-legal-versions/get-legal-versions.{query,handler,http}.ts` and its `handler.spec.ts`;
`TermsOutdatedError` and `PrivacyOutdatedError` in `auth.errors.ts`; `register-user.handler.ts` (P-3);
`auth.module.ts` imports `LegalModule`; `app.module.ts` registers it; `app.routes.ts` gains `legal`. The new controller
carries `@ApiTags`, `@ApiOperation` and `@ApiResponse` with the response schema.

### Web

- **Routes:** `/[lang]/terms`, `/[lang]/privacy`, and their `[...rest]` catch-alls (P-6). BFF `GET /api/legal/versions`
  (`app/api/legal/versions/route.ts`; `http.ts` `resource` union gains `"legal"`).
- **Components:** `legal-document.tsx`, `legal-section-heading.tsx`, `src/mdx-components.tsx`; the `(legal)` layout
  passes `hideWithoutHistory` to the auth header (P-10); the terms step's links (P-11) and busy state (P-5).
- **Register flow:** `register-flow.ts`, `register-draft.ts`, `register-flow.tsx`, `steps.tsx`,
  `types/register.ts` (`privacyVersion`), `lib/api/register.ts` (sends `privacyVersion`), new `lib/api/legal.ts`;
  `lib/legal.ts` is deleted, its consumers import `LEGAL_VERSIONS`.
- **Config:** `next.config.ts` wraps the config with `createMDX` (P-7); `vitest.config.mts` adds `@mdx-js/rollup` with
  the same `rehype-slug` so tests compile `.mdx` fixtures; `tsconfig.json` `types` gains `mdx`, because the pinned
  list (`node`, `react`, `react-dom`) would otherwise keep `@types/mdx`'s `declare module "*.mdx"` out and the `.mdx`
  imports would fail `pnpm typecheck`.
- **CI:** `.github/workflows/ci.yaml`, unit-test job: `git fetch --no-tags --depth=1 origin main` before `pnpm test`
  (P-9).
- **States and keys:** page success (`legal.{doc}.title`, `legal.{doc}.updated`), heading link
  (`legal.heading-link`), unknown address (`not-found.*`), back control (`common.back`); registration: links
  (`auth.register.steps.third.accept-label`, `common.new-tab`), outdated and missing-version messages (`validation.*`
  of §8), reading (busy button), read failed (`validation.unexpected`).

### Tests

| AC | Test file | Test name |
| --- | --- | --- |
| AC-0013-01 | `apps/web/tests/legal-pages.test.tsx` | `AC-0013-01 shows the heading, version line and text of the current version` (it.each, four rows) |
| | `apps/web/tests/legal-proxy.test.ts` | `AC-0013-01 lets a visitor without a session open both document pages` |
| AC-0013-02 | `apps/web/tests/legal-proxy.test.ts` | `AC-0013-02 does not redirect a signed-in user away from the document pages` |
| AC-0013-03 | `apps/web/tests/legal-proxy.test.ts` | `AC-0013-03 redirects an address without a language by saved language, then browser, then pt-BR` (it.each, four rows; real next-intl middleware) |
| AC-0013-04 | `apps/web/tests/register-terms-step.test.tsx` | `AC-0013-04 links each document in the registration's language` |
| AC-0013-05 | `apps/web/tests/register-terms-step.test.tsx` | `AC-0013-05 opens the Terms page in a new tab and stays on the step` |
| AC-0013-06 | `apps/web/tests/cookie-banner.test.tsx` | `AC-0013-06 links the Privacy Policy in the page's language and stays shown` |
| AC-0013-07 | `apps/web/tests/legal-pages.test.tsx` | `AC-0013-07 shows the same identifier in both languages` |
| AC-0013-08 | `apps/web/tests/legal-pages.test.tsx` | `AC-0013-08 an address below a document page calls notFound` |
| | manual | M-3 (status 404 and the localized screen) |
| AC-0013-09 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-09 e-mail registration stores each document's current version on its record` |
| | `register-user.handler.spec.ts` | `AC-0013-09 Google registration stores each document's current version on its record` |
| | `apps/web/tests/register-consent.test.tsx` | `AC-0013-09 a first acceptance sends LEGAL_VERSIONS.terms and LEGAL_VERSIONS.privacy` (it.each: e-mail, Google) |
| AC-0013-10 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-10 refuses an outdated Terms version, also when both are outdated` |
| AC-0013-11 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-11 refuses an outdated Privacy Policy version` |
| AC-0013-12 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-12 refuses a missing or empty Privacy Policy version` |
| AC-0013-13 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-13 refuses an empty or missing Terms version` |
| AC-0013-14 | `apps/web/tests/register-legal-versions.test.ts` | `AC-0013-14 restoring progress accepted for an earlier <document> version clears the acceptance` |
| AC-0013-15 | `apps/web/tests/register-consent.test.tsx` | `AC-0013-15 after <error> shows the acceptance step unchecked with <copy key>` (it.each) |
| AC-0013-16 | manual | M-2 |
| AC-0013-17 | `apps/web/tests/register-consent.test.tsx` | `AC-0013-17 accepting again stamps the versions the API reports, not the loaded ones` |
| | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-17 a registration refused as outdated succeeds when sent again with the current versions` |
| AC-0013-18 | `apps/web/tests/register-consent.test.tsx` | `AC-0013-18 accepting after opening the Terms tab shows the profile step` |
| AC-0013-19 | `apps/web/tests/register-terms-step.test.tsx` | `AC-0013-19 names each link with the new-tab hint` |
| AC-0013-20 | `apps/web/tests/auth-header.test.tsx` | `AC-0013-20 hides the back control in a tab with no earlier page and shows it otherwise` |
| | manual | M-4 |
| AC-0013-21 | `apps/web/tests/legal-pages.test.tsx` | `AC-0013-21 links each section heading to its own address with a named link` |
| AC-0013-22 | manual | M-1 |
| AC-0013-23 | `apps/web/tests/legal-pages.test.tsx` | `AC-0013-23 derives heading identifiers with GitHub's rule` (fixture with the three rows) |
| AC-0013-24 | manual | M-1 (the `#` part never reaches the server; the page has no script that reads it) |
| AC-0013-25 | `apps/web/tests/legal-content.test.ts` | `AC-0013-25 fails naming document, version and language when a published text changes, also together with its entry` (it.each) |
| AC-0013-26 | `apps/web/tests/legal-content.test.ts` | `AC-0013-26 fails naming document, version and language when a published text is removed, also together with its entry` (it.each) |
| AC-0013-27 | `apps/web/tests/legal-content.test.ts` | `AC-0013-27 fails naming document, version and language when the current version lacks a language` |
| R13, R14 | `apps/web/tests/legal-content.test.ts` | `the shipped texts match published.json, published.json keeps every entry on main, and the current versions are complete` (P-9, P-12) |
| | `apps/web/tests/legal-content.test.ts` | `fails naming the ref when origin/main is not available` |
| AC-0013-28 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-28 a consent with neither version answers termsVersion.required` |
| AC-0013-29 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-29 terms.required comes before termsVersion.required` |
| AC-0013-30 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-30 an outdated Terms version is refused before email.taken` |
| | `register-user.handler.spec.ts` | `AC-0013-30 checks the versions before the proof, the e-mail and the slug` |
| AC-0013-31 | `apps/api/test/e2e/legal.e2e-spec.ts` | `AC-0013-31 GET /legal/versions answers the current versions without a session, not cached` |
| | `get-legal-versions.handler.spec.ts` | `AC-0013-31 returns the provided versions` |
| | `apps/web/tests/bff-legal-routes.test.ts` | `AC-0013-31 GET /api/legal/versions forwards the API's versions` |
| AC-0013-32 | `apps/web/tests/register-consent.test.tsx` | `AC-0013-32 a failed read keeps the step and the checkbox and sends nothing` |

Existing tests changed to send `privacyVersion` and the current versions (`LEGAL_VERSIONS`, or the test app's
`legalVersions`): `register-user.handler.spec.ts`, `auth.e2e-spec.ts`, `tenants.e2e-spec.ts`,
`client-address.e2e-spec.ts`, `test/utils/forms-fixtures.ts`, `apps/web/tests/bff-auth-routes.test.ts`.

**Manual checks** (no browser e2e exists), on a production build (`pnpm --filter web build` then start), after step 8:
- **M-1** (AC-0013-22, -24): `/pt-BR/privacy#cookies` shows the "Cookies" heading at the top of the view, not under
  the header; `/pt-BR/terms#nao-existe` answers 200 and shows the page from the top.
- **M-2** (AC-0013-16): at 360 px, `/pt-BR/privacy` has no horizontal scrolling.
- **M-3** (AC-0013-08): `curl -s -o /dev/null -w '%{http_code}'` on `/pt-BR/terms/2026-08-26` and
  `/en-US/privacy/archive` prints `404`, and the body is the localized "page not found" screen.
- **M-4** (AC-0013-05, -20): on a phone-width window, following "Termos de Serviço" opens a new tab without the back
  control; the registration tab keeps its step.

**Deferred checks:** none. No criterion depends on another spec, and this plan verifies none deferred from one.

### Sequence

1. **Owner: dependencies.** Run the commands under New dependencies and commit the result (`apps/web/package.json`,
   `pnpm-lock.yaml`) before `/implement` locks the task, so `task-lock.sh check` does not report them as outside
   scope. Neither file is in the scope block.
2. **Spike (not committed).** With `@next/mdx`, `rehype-slug` and `mdx` in `tsconfig.json` `types`,
   `pnpm --filter web build` (Turbopack) compiles one `.mdx` import with heading ids, `pnpm --filter web typecheck`
   accepts the import, and a `[...rest]` page calling `notFound()` answers 404 with the localized screen. If any
   fails, stop and revise P-6 or P-7 with the owner.
3. **Contracts.** Schemas (`legal/*`, `requests.ts`, `errors.ts`, `index.ts`) and the i18n keys;
   `pnpm --filter @planici/schemas build && pnpm typecheck`.
4. **Failing tests.** The API unit and e2e tests and the web tests of the table, with fixtures; existing tests updated
   to send `privacyVersion`. Confirm each new test fails for the missing behavior, not for setup.
5. **API.** Errors, `LegalModule`, route root, handler checks and stored versions, `createTestApp({ legalVersions })`.
6. **Web registration.** BFF route, `lib/api/legal.ts`, register flow, draft, terms step (P-5, P-11).
7. **Web pages.** MDX config, registry (empty until step 8), components, catch-alls, header prop, content check and
   the CI fetch step (P-6 to P-10). All tests pass except the real-content test of P-9.
8. **Owner: texts.** The MDX files in both languages, `published.json`, the registry entries and the real identifiers
   in `LEGAL_VERSIONS` (never `2026-08-26`, §9 Q3). Then `pnpm lint && pnpm typecheck && pnpm test`,
   `pnpm --filter api test:e2e`, and M-1 to M-4. Amended in 1.4: the owner runs the P-14 `pnpm add`; an agent adds
   table support (P-14), then, once the owner supplies the final texts in both languages, transcribes them (P-13) and
   fills the registry, `published.json` and `LEGAL_VERSIONS`; the owner commits.

### Risks

- **R-1 MDX under Turbopack.** If `@next/mdx` with a string-named `rehype-slug` fails in the production build, P-7
  changes (for example compiling with `@mdx-js/mdx` at build time). Cheapest check: step 2.
- **R-2 Status of `notFound()`.** If the catch-all's `notFound()` streams a 200 or skips the localized screen,
  AC-0013-08 fails. Cheapest check: step 2, with `curl`.
- **R-3 Two MDX compilers.** Tests compile with `@mdx-js/rollup`, the build with `@mdx-js/loader`. Both use
  `@mdx-js/mdx` and the same `rehype-slug`, so ids match; M-1 confirms on the real build.
- **R-4 Tabs open during the first release.** A tab loaded before this release does not send `privacyVersion`, gets
  422 `privacyVersion.required`, and its old code does not route that key: it shows the raw key on the profile step
  until the person reloads. After reload the draft is restored with the acceptance cleared. One-time; the owner
  accepts it or schedules the release at a quiet time.
- **R-5 `history.length` in a new tab.** If a browser reports more than 1 in a tab opened with `noopener`, the back
  control shows there. Cheapest check: M-4.
- **R-6 Owner text.** Until step 8, the branch cannot pass all checks (P-12). If the text is late, steps 3 to 7 can
  still be reviewed.
- **R-7 Pushes straight to `main`.** The append-only guard compares a branch with `main`; on a push to `main`, CI
  compares `main` with itself. The guard holds only if changes reach `main` through pull requests. Cheapest check:
  the owner confirms that `main` is protected.

### New dependencies

Owner choices of 2026-11-27 (MDX, §9 Q17; GitHub's heading rule, §9 Q18). The owner runs:

```bash
pnpm --filter web add @next/mdx @mdx-js/loader @mdx-js/react rehype-slug
```

```bash
pnpm --filter web add -D @types/mdx @mdx-js/rollup
```

- `@next/mdx`, `@mdx-js/loader`, `@mdx-js/react`: Next's MDX integration and its peer packages.
- `rehype-slug`: heading ids with `github-slugger` at compile time, named by string for Turbopack (P-7). It replaces
  adding `github-slugger` directly, which then comes as its dependency.
- `@types/mdx` (dev): types for `.mdx` imports.
- `@mdx-js/rollup` (dev): Vitest compiles `.mdx` fixtures with the same plugin (R-3).

Added in 1.4 (P-14). The owner runs:

```bash
pnpm --filter web add remark-gfm
```

- `remark-gfm`: Markdown tables (and GitHub's other extensions) in the `.mdx` texts, named by string for Turbopack.
  Without it the Privacy Policy's tables would show as plain text.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-11-27 | Draft. As-built state verified the same day: no page exists for either document, so the registration step's two links and the cookie banner's link end on the "page not found" screen, although the platform already treats both addresses as public; the links already keep the page's language; the copy catalog holds only titles, a version line and placeholders; the web app holds a Terms version and a Privacy Policy version (both "2026-08-26") but sends only the Terms one, which the API stores on all three acceptance records; the API accepts any non-empty version text. |
| 0.2 | 2026-11-27 | Spec review fixes. §9: the Blocks cells name what is written to each proposed answer (Q1, Q2, Q4, Q7, Q8). AC-0013-14 follows the as-built resume: the saved progress drops the e-mail proof and the Google credential, so the cleared acceptance shows when the person next reaches the step, with no message (R6, §4.5 and §8 aligned). R6, §4.3 and new AC-0013-17: accepting again after `terms.outdated` or `privacy.outdated` stamps the current versions and keeps the password, e-mail proof and Google credential. §6: check order for registration (both versions missing, both outdated, version checks before the proof, `email.taken` and `slug.taken`), with a both-outdated row in AC-0013-10. R10, §4.1, §8 and new AC-0013-20: the back control is hidden when the tab has no earlier page. AC-0013-05 split: its second action is now AC-0013-18; new AC-0013-19 for the `common.new-tab` hint. AC-0013-15 adds the `termsVersion.required` and `privacyVersion.required` rows and names the profile step. §5 cites RN-02 and the as-built records instead of SPEC-0010 §2. Still pending on the owner: Q1 (the documents' text) and Q2 (how versions reach the records, including the new §6 check order). Should-fix items not applied. |
| 0.3 | 2026-11-27 | Owner decisions, 2026-11-27. §9 Q17 decided: versions are date labels `YYYY-MM-DD` chosen by the owner, current when their release goes live; every published text is kept and never changes; the web app and the API share each current identifier (R3 rewritten, which also settles the review's should-fix on R3 vs §4.5; new R13, R14; §2, §4.5, §7 and Q2, Q3, Q4 aligned). §9 Q18 decided: each section heading has an address whose identifier follows GitHub's heading-anchor rule, with a link beside the heading (new R15, §4.1 step 4, §8 row and `legal.heading-link`). New §9 Q19 (fixed identifiers for headings other pages link to), not blocking. New AC-0013-21 to -27. §11 records the tooling choices for `/plan`: MDX files and `github-slugger`. Still pending on the owner: Q1 (the documents' text) and Q2 (a) or (b). |
| 0.4 | 2026-11-27 | Owner decision, 2026-11-27: §9 Q2 decided as (a). The registration request states each document's version and the API refuses one that is not current (R5, R6), with the keys and check order of §6 and the `privacyVersion` field of §7; R6 is no longer an assumption, and §6 no longer marks its keys and check order as proposed. Still pending on the owner before Approved: Q1 (the documents' text). Q4, Q7 and Q8 keep their proposed answers, with the criteria written to them listed in their Blocks cells. |
| 0.5 | 2026-11-27 | Owner decisions, 2026-11-27: §9 Q4, Q7 and Q8 decided as proposed. Q4: only the current version is public in the MVP (R4, AC-0013-08). Q7: the registration links open in a new tab, and the back control is hidden when the tab has no earlier page (R10, AC-0013-05, -18 to -20). Q8 (a): the owner supplies both languages, with no fallback (R14, AC-0013-27); the `legal.untranslated` key and its §8 rows are dropped. R4, R10 and R14 are no longer assumptions. Still pending on the owner before Approved: Q1 (the documents' text, both languages). Q3 to answer before release. |
| 0.6 | 2026-11-27 | Owner decision, 2026-11-27: §9 Q1 decided as proposed. The owner supplies both documents in pt-BR and en-US, reviewed by a lawyer, covering R7, with the real DPO address and the operators in use; agents never draft or edit the text; the pages are not released before the text exists, and the placeholder keys are removed (R7, §8). The text is a precondition of the release, not of approval. No §9 question blocks approval now; Q3 is to be answered before release. R8 stays an assumption. |
| 0.7 | 2026-11-30 | Spec review fixes (review of v0.6) and owner decision, 2026-11-30. The review found that a tab loaded before a release stamps the version built into it, so after `terms.outdated` or `privacy.outdated` it would be refused again, and AC-0013-17 could not pass. New §9 Q21, decided as (a): the tab reads the current versions from a new public `GET /legal/versions` when the person accepts again (R3, R6, §2, §4.3 step 5, §5, §7; §8 adds the reading and read-failed states with `validation.unexpected`; AC-0013-17 now starts from a tab loaded before the release; new AC-0013-31 and -32). §6 check order now has criteria: new AC-0013-28 (neither version), -29 (`terms.required` before `termsVersion.required`), -30 (`terms.outdated` before `email.taken`); AC-0013-12 adds the empty `privacyVersion` row and AC-0013-13 the absent `termsVersion` row. New §9 Q20, not blocking: the RFC puts acceptance after the profile step, the as-built order and this spec put it before. R8 cites Q17 and is no longer an assumption. Should-fix items not applied. |
| 1.0 | 2026-11-30 | Approved by Joao Izidoro, 2026-11-30, after the re-check of v0.7 (verdict APPROVE, no required changes). The non-blocking suggestions of both reviews are not applied; they stay follow-ups for the owner to pick. Q3 is still to be answered before release. |
| 1.1 | 2026-11-30 | Implementation plan written by `/plan` (§11): contracts, API (new `GET /legal/versions`, registration checks), web (pages, MDX, registration flow), no migration, 43 scope paths, every criterion mapped to a test or a manual check (M-1 to M-4), decisions P-1 to P-12. P-7 proposes `rehype-slug` (which uses `github-slugger`) in place of adding `github-slugger` directly; P-12 makes the owner's text a precondition of `/done`. `plan_status` stays Draft. |
| 1.2 | 2026-11-30 | Plan review fixes (§11), the five blocking items. `apps/web/tsconfig.json` joins the scope: its pinned `types` would keep `@types/mdx` out, so `mdx` is added (Web › Config, step 2). The scope lists `content/legal/registry.ts` and `published.json` instead of the whole folder, so the lock refuses agent-written `.mdx` texts; P-12 says `/done` reports the owner's texts as expected. `published.json` becomes append-only against `main` (P-8, P-9): a text changed or removed together with its entry now fails, only an unlisted text prints a hash, a missing `origin/main` ref fails the test, and the CI unit-test job fetches `main` (`.github/workflows/ci.yaml` joins the scope; new R-7). New web test for AC-0013-09: a first acceptance sends both versions. Step 1: the owner commits the dependency change before `/implement` locks the task. Owner picks for items 1 to 3: `tsconfig.json`, the narrow scope, the `main` comparison. Suggestions a to h not applied. |
| 1.3 | 2026-11-30 | Plan approved by Joao Izidoro, 2026-11-30: §11 as revised in 1.2, after the plan review and its re-check (both 2026-11-30, re-check verdict APPROVE with no required changes), with P-1 to P-12 decided as written. The non-blocking suggestions of both plan reviews (a to h, i to iv) are not applied and stay follow-ups. Before `/implement`, the owner commits the dependency change (step 1); R-7 (`main` protected) is to be confirmed before relying on the append-only guard. |
| 1.4 | 2026-11-30 | Plan amended, approved by Joao Izidoro, 2026-11-30. The owner's draft texts showed two gaps: the Privacy Policy uses tables, which MDX does not read without `remark-gfm`, and the owner asked for the texts to be transcribed by an agent. New P-13: an agent may convert the owner's final text (both languages, no placeholders, after the lawyer's review) into `.mdx`, copying the wording exactly; §9 Q1 stands. New P-14: `remark-gfm` (new dependency, the owner runs `pnpm add`) and table styling in the document view. The scope adds the two text folders, `apps/web/package.json` and `pnpm-lock.yaml` (the last two for the owner's `pnpm add` only). P-12 and step 8 amended. No acceptance criterion changes. |
| 1.5 | 2026-12-03 | Owner decision, 2026-12-03: §9 Q1 and P-13 amended. No lawyer reviews the texts (the owner has no access to one); the owner publishes them as supplied and keeps the responsibility for their legal review (R7, unchanged). P-13's precondition is now the owner declaring the text final, in both languages with no placeholder left. Everything else in Q1 stands. No acceptance criterion changes. |
| 1.6 | 2026-12-03 | Implemented; the owner accepted the behavior on a running build, 2026-12-03. Built: the public Terms and Privacy Policy pages in pt-BR and en-US (current version only, heading anchors, localized not-found for other addresses), `GET /legal/versions`, the registration checks on both document versions, the consent step and its links, Markdown tables in the texts (P-14), and the first published texts, version `2026-11-30` in both languages, transcribed word for word from the owner's final text (P-13). Verified: AC-0013-01 to -15, -17 to -21, -23 and -25 to -32 by automated tests (web unit, API e2e), all passing; AC-0013-16, -22 and -24 by the owner's manual checks M-1 and M-2, with M-3 and M-4 also passed. Deferred ACs: none. Still open: §9 Q3 is to be answered before release. |
