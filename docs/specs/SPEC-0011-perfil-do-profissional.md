---
id: SPEC-0011
title: Perfil do profissional
status: Approved # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.5
owner: Joao Izidoro
satisfies: [RF-04, RN-01, RNF-15, RNF-16]
depends_on: [SPEC-0008, SPEC-0009, SPEC-0012, SPEC-0014]
phase: MVP
ticket: TCC-154
---

# SPEC-0011 — Perfil do profissional

## 1. Purpose

RF-04 (RFC §2.3, "Gerenciamento de perfil") says "O profissional pode editar nome, foto, dados de contato e informações
do negócio", and UC-04 (RFC §2.2.1, "Gerenciar perfil e dados do negócio") puts it in the MVP. RFC §4.1 adds that "O
perfil do usuário é independente do tenant, o mesmo usuário pode gerenciar múltiplos negócios", so the profile lives
outside any organization, at the address the account menu already links to (SPEC-0008, "Perfil" leads to `/@me`).

As built (verified 2026-11-27), there is no profile to edit. The API can only read the signed-in user. The web app's
profile page is a placeholder ("Hello this is your own profile, it's still under construction"), and no link reaches
it. Choosing "Perfil" in the account menu, following the not-found page's "Ir ao perfil", or opening `/` or the sign-in
page while signed in all go to `/{lang}/@me`, and that address matches no page, so each one ends on the not-found page.
The page is registered only under the percent-encoded address `/{lang}/%40me`, which only a hand-typed address uses
(§9 Q10; evidence in §11, "Notes for /plan").

This spec makes the profile reachable and gives it the settings layout of the Figma frames "perfil · estrutura" and
"perfil · TCC-154" (2026-12-18, desktop and phone; Jira TCC-154). The profile has its own side navigation with three
categories: "Conta", "Segurança e acesso" and "Preferências". Under "Conta" the professional reads and changes their
name, surname and apelido, changes their e-mail after proving the new address, adds, changes or removes an optional
phone number, chooses the account's language and sees when and from which country the account was created. Under
"Preferências" they choose the theme and the time format, which the account keeps on every device. The photo, the
business information and the items of "Segurança e acesso" (password, two-factor authentication, sessions) are left
to other specs (§2, §9).

## 2. Scope

**In scope**
- The profile at `/{lang}/@me` and its sub-pages (R14): reachable from the account menu (SPEC-0008), from the
  not-found page, and by direct address. It sends signed-out visitors to sign-in and brings them back afterwards.
- The profile's own navigation: "Voltar ao app", the title "Perfil" and the categories "Conta" and "Preferências"
  (a side bar on desktop, a list page on phones). The category "Segurança e acesso" is drawn in Figma but appears only
  with the first spec that gives it an item (§9 Q26).
- Reading the signed-in user's own profile: name, surname, apelido, e-mail, whether the account has a password, the
  preferred language, the theme, the time format and when the account was created.
- Changing the name, surname and apelido in the dialog "Editar dados pessoais".
- Changing the e-mail in the dialogs "Trocar e-mail" and "Confirme o novo e-mail": proving the new address with a
  code, confirming the current password, and what changes for sign-in afterwards.
- The text and language of the e-mail that carries that code, and the notice sent to the old address after the change
  (R19).
- An optional phone number, any country, in its own dialog "Telefone" (R18).
- The preferred language ("Língua preferida"), the theme ("Aparência") and the time format ("Formato de hora"),
  stored in the account (R15). The preferred language also chooses the language after sign-in (R20) and of the
  account's e-mails, which changes the password reset e-mail of SPEC-0012 (Implemented; R11 there needs a version bump
  when this spec is approved).
- The country the account was created from, stored at registration from the CDN and shown under "Conta criada em"
  (R16).
- Where signed-in visits to `/{lang}`, the sign-in pages and the registration pages land, and where a completed sign-in
  lands (R20).
- Aligning the database documentation's `users` table with this spec (§9 Q13) and amending the API convention to
  allow the documented extra error fields of §7 (§9 Q30).
- The Agenda shows its times in the chosen time format (R15, AC-0011-96). This changes SPEC-0014 (Implemented), which
  needs a version bump when this spec is approved, as SPEC-0008 does for the theme (§9 Q24).
- Maximum lengths for the name, surname and apelido (R4). Registration also starts refusing values over them,
  because both use one rule (§9 Q9).

**Out of scope**
- The profile photo: uploading, showing (profile page, account button), removing. A later spec (§9 Q1).
- Business information (the organization's name, its área de atuação): organization settings, a separate spec (§9 Q2;
  Jira TCC-69).
- Using the phone anywhere but the profile (public page, team, notifications), and proving it with an SMS code (§9 Q3).
- The items of "Segurança e acesso": changing the password while signed in (Jira TCC-181), two-factor authentication
  (TCC-178) and sessions (TCC-180). Each has its own spec, which adds its item to this profile. Figma already draws them.
- A sign-in or sensitive-action code (Jira TCC-177), including whether the e-mail change asks for one (§9 Q28).
- Linking or unlinking a Google account (RF-02) from the profile.
- Changing the e-mail of an account that has no password (Google-only) in the MVP (§9 Q4).
- Account deletion and data export: RNF-13 and RNF-14 are Pós-MVP; in the MVP they go through the DPO channel (RFC
  §6.2, "Direitos do Titular").
- Showing the client address (IP) anywhere: SPEC-0009 R9 stays as it is (§9 Q23).
- An audit log of profile changes (RNF-11): the future audit spec (§9 Q12).
- Seeing another user's profile, which never exists (RFC §2.6.1: no "visualização de perfil entre usuários
  distintos").

## 3. Domain rules

- **R1 — The profile belongs to the account, not to an organization.** It is the same in every organization the user
  belongs to, and a user with no organization yet has one (RFC §4.1). Reading or changing it needs no active
  organization and ignores any organization the request names. RN-02 lists the data that belong to a tenant
  ("clientes, procedimentos, planos, agendamentos, pagamentos, formulários, configurações e colaboradores"), and
  account data is not among them.
- **R2 — Only one's own profile.** A request reads or changes the profile of the account its session identifies,
  and no other. Any account identifier the request carries is ignored. Without a valid session nothing is read or
  changed (RN-01). A suspended or deleted account cannot read or change its profile (as built for reading).
- **R3 — What the profile edits.** Name, surname and apelido are edited directly (RF-04 "nome"; RFC §4.2, Registro
  passo 4, links the apelido to RF-04). The e-mail changes only through R7 to R12, and the phone through R18 (RF-04
  "dados de contato", §9 Q3).
  The preferred language, the theme and the time format change through R15 (RFC §6 "preferências de interface";
  §9 Q19, Q22, Q24). No other account datum changes through the profile in this spec: not its status, verification
  state, creation date, creation country, password or sign-in methods. The phone is optional, so the profile asks for
  no datum the user must fill beyond those registration already asks (RNF-15, "nenhum campo obrigatório além do
  mínimo funcional"; §9 Q3).
- **R4 — Registration's rules.** The name and surname are required, with surrounding spaces removed. The apelido is
  required and is made of lowercase letters and digits, in groups joined by single hyphens (for example `ana-souza`),
  exactly as in registration. Maximum lengths: 80 characters for the name and the surname, 48 for the apelido.
  (§9 Q9)
- **R5 — The apelido is unique.** No two accounts have the same apelido, as in registration. Saving an account's own
  current apelido is not a conflict. (§9 Q8)
- **R6 — One save, all or nothing.** A save carries the name, surname and apelido together and stores all three or
  none. If two saves overlap, the last one wins. (§9 Q16)
- **R7 — A new e-mail counts only once it is proven.** The user asks for the change, a 6-digit code is sent to the new
  address, and the e-mail changes only when the user enters that code. Until then, sign-in, password recovery and
  every e-mail keep using the current address. (§9 Q4)
- **R8 — The code follows registration's rules.** It has the same length, lifetime (today 15 minutes) and number of
  wrong entries allowed (today 5) as the registration code. The wait between two codes (today 60 seconds) counts
  per address, as registration's does: once an e-mail change code goes to an address, no account can have another
  one sent there until the wait has passed, while a request for a different address needs no wait. The wait is
  separate from registration's: registration codes and e-mail change codes for the same address do not hold each
  other back. The request stores the client address (SPEC-0009 R7). (§9 Q18)
- **R9 — The current password confirms the request.** An account with a password confirms it when asking for the
  change. A wrong one counts as a failed sign-in for the per-account lockout (RFC §6.1, "lockout progressivo por
  conta"), and while the account is locked the request is refused. This extends the sign-in lockout to a new kind
  of attempt: SPEC-0012 keeps the lockout rules unchanged, so this spec is the one that changes them. An account
  without a password cannot change its e-mail in the MVP. (§9 Q4, Q7)
- **R10 — The new address is free and different.** Addresses are compared after removing surrounding spaces and
  lowercasing (`docs/architecture/api-convention.md`, Validation). The new address must differ from the current one
  and belong to no other account. This is checked when the code is requested and again when it is entered.
  (§9 Q4)
- **R11 — A code proves one address for one account.** A code changes only the account that requested it, only to
  the address it was sent to, only once, and only while it is that account's latest request. A new request replaces
  the previous one. (§9 Q4)
- **R12 — After the change.** The account signs in with the new e-mail and password, and the old e-mail no longer
  signs in. The e-mail counts as verified. No session ends. The old address receives the notice of R19 (§9 Q6). A
  Google account already linked keeps signing in (§9 Q5).
- **R13 — The change has its own e-mail.** The code for an e-mail change goes out in an e-mail that says it confirms a
  new address for an existing account. It does not reuse registration's text ("continuar criando sua conta"). It is
  an e-mail verification message in the sense of RFC §2.7 ("verificação de e-mail"), because it verifies the new
  address. It is written in the account's preferred language, or, when that is unset, in the language of the page
  the change was requested from (R15, §9 Q15).
- **R14 — Where the profile is.** The profile is at `/{lang}/@me` for both languages, with the sub-pages
  `/{lang}/@me/account`, `/{lang}/@me/preferences`, `/{lang}/@me/preferences/appearance` and
  `/{lang}/@me/preferences/time-format`. A signed-out visitor to any of them is sent to sign-in and returns to the
  same address after signing in. No address shows profile data without a valid session. (§9 Q10, Q20)
- **R15 — Preferences belong to the account.** The account stores three choices:
  - the preferred language, "pt-BR" or "en-US". Unset, the profile shows the language of the page. Choosing one
    stores it and switches the interface to it at once. After sign-in the app opens in it (R20). The account's
    e-mails are written in it: the e-mail change code (R13), the notice of R19 and the password reset e-mail (this
    amends SPEC-0012 R11, where the page's language decided). Unset, all of these use the page's language, as today.
    (§9 Q22)
  - the theme: "Sistema" (follows the device), "Claro" or "Escuro". Unset, it is "Sistema". It applies to every
    page of the signed-in account on every device. The "Tema" choice of the account menu (SPEC-0008 R5) changes
    this same setting while signed in. Signed out, the browser's choice applies as SPEC-0008 decided (§9 Q24).
  - the time format: "Automático", "24 horas" or "12 horas". Unset, it is "Automático", which follows the interface
    language (24-hour in pt-BR, 12-hour in en-US). The Agenda (SPEC-0014) shows its times in it, which this spec
    adds to SPEC-0014 (AC-0011-96; SPEC-0014 §9 Q21 already reads the setting once it exists; SPEC-0014 needs a
    version bump when this spec is approved). Owner requirement (§9 Q19).

  Each choice is stored on its own, as soon as it is chosen. Storing one leaves the others unchanged.
- **R16 — Creation date and country.** The profile shows, under "Conta criada em", the date and time the account was
  created, in the interface language, and below it the name of the country the account was created from. The country
  is the one the CDN (Cloudflare) reports for the registration request, believed only from the platform's own hop, as
  SPEC-0009 R2 does for the client address, and stored at registration as a two-letter country code. When the CDN
  reports no usable country, and for accounts created before this spec, nothing is stored and only the date shows. The
  client address itself is never shown (SPEC-0009 R9). Both are read-only. The country is personal data, so the
  privacy policy (SPEC-0013) must list it before release (§9 Q23).
- **R17 — Remaining code attempts.** A wrong e-mail change code tells the user how many attempts are left before the
  code stops working (Figma "Código incorreto. Você tem mais 4 tentativas."). (§9 Q25)
- **R18 — Phone.** The account may have one phone number, or none. It is made of a country, chosen by its name and
  dialing code (default: Brasil, +55), and the number. It is stored in international form: "+", the dialing code and
  the number's digits, 15 digits at most (E.164). It must be a valid number for the chosen country; spaces, hyphens
  and brackets typed by the user are ignored. Saving it empty, or "Remover telefone", removes it. It is not proven by
  a code. It is shown only to the account itself, on its profile. It need not be unique. (§9 Q3)
- **R19 — Notice to the old address.** When an e-mail change is confirmed, the old address receives one e-mail saying
  that the account's e-mail was changed, when, and to which address, with the new address partly hidden (first
  letter, then "***", then "@" and the domain; for example `a***@novo.com.br`). It tells the person to contact
  support if it was not them. It is written in the account's preferred language, or pt-BR when that is unset. It is
  a third kind of account e-mail besides verification and recovery, which RFC §2.7 must be aligned to (§9 Q6).
- **R20 — Where a signed-in user lands.** A signed-in visit to `/{lang}`, to the sign-in pages or to the registration
  pages goes to `/{L}/orgs`, the page a completed sign-in already opens, as Supabase's dashboard does. A completed
  sign-in opens its "next" address, or `/{L}/orgs` without one. L is the account's preferred language, or the
  language of the address when that is unset. (§9 Q11, Q22)

## 4. Behavior

### 4.1 Opening the profile

1. The user chooses "Perfil" in the account menu, follows "Ir ao perfil" on the not-found page, or opens one of the
   addresses of R14 directly.
2. If there is no session, the web app sends the browser to sign-in and remembers the address as the place to return
   to (R14). After signing in, the user lands on it.
3. Otherwise the page loads the profile. While it loads, the list of "Dados pessoais" shows placeholders in place of
   the values, and screen readers hear "Carregando seu perfil…". If loading fails, the page shows an error with a
   retry. If the session turns out to be gone (after the web app's usual single renewal attempt), it sends the
   browser to sign-in as in step 2.
4. On desktop, every profile page has the app header (logo, organization switcher showing the last organization
   opened, account button; §9 Q21). On phones the profile pages have no app header, as the Figma Mobile frames draw
   them. Every profile page has the profile navigation:
   - on desktop, a side bar with "Voltar ao app", the title "Perfil" and the categories "Conta" and "Preferências",
     with the current one marked. `/{lang}/@me` opens "Conta", which has one item, so it shows "Dados pessoais"
     directly;
   - on phones, `/{lang}/@me` is a list page: "Voltar ao app", the title "Perfil", the line "Seus dados de conta,
     segurança e preferências." and one row per category with its icon, title and description ("Conta": "Dados
     pessoais e e-mail."; "Preferências": "Aparência e formato de hora."). Each row opens its category, and each
     category page has a back link "Perfil".
   "Voltar ao app" leads to the last organization opened (the one the desktop header shows), or to `/{lang}/orgs`
   when the user has none (§9 Q21).
5. "Dados pessoais" shows the title, the line "Como você aparece para a sua equipe e nos e-mails do Planici." and one
   row per datum, each with its label and value:
   - "Nome", "Sobrenome" and "Apelido" (shown as `@apelido`), each with an arrow. Choosing any of them opens
     "Editar dados pessoais" (4.2);
   - "E-mail", with the current address. For an account with a password it has an arrow and opens "Trocar e-mail"
     (4.3). For an account without one it has no arrow and adds "Sua conta é gerenciada pela Google. Para trocar o
     e-mail, saia da conta e crie uma senha em “Esqueci minha senha”." (§9 Q4);
   - "Telefone", with the number in international form (for example "+55 11 91234-5678") or "Não informado", and an
     arrow. Choosing it opens "Telefone" (4.6);
   - "Língua preferida", with the language name ("Português (Brasil)" or "English (US)") and an arrow (4.5);
   - a divider, then "Conta criada em" with the date and time and, below them, the country name when known (R16).
     No client address is shown.
6. The page shows no photo (§9 Q1). It works at phone and desktop widths (RNF-16). Every field in a dialog has a
   visible label, and every error is text with an icon tied to its field. On phones the dialogs open as bottom sheets
   with the main button above "Cancelar".

There is no empty state: every account has a name, surname, apelido, e-mail and creation date. The phone and the
country may be missing: the phone row then shows "Não informado", and the country line is left out.

### 4.2 Changing name, surname or apelido

1. The dialog "Editar dados pessoais" shows "Nome" and "Sobrenome" side by side, then "Apelido" with the hint "Aparece
   para a sua equipe. Use letras minúsculas, números e hífens.", all filled with the stored values, and the buttons
   "Cancelar" and "Salvar". "Fechar" (or Esc) and "Cancelar" close it without saving.
2. The user changes one or more fields and chooses "Salvar". Before sending, the dialog checks what it can check
   itself (required, format, length) and shows each problem under its field. Nothing is sent while a problem remains.
3. "Salvar" shows "Salvando" with a spinner and is disabled while the save runs.
4. The system validates (R4), checks the apelido (R5) and stores all three values (R6). It answers with the updated
   profile. The displayed name is the name followed by the surname.
5. The dialog closes, the toast "Dados atualizados." appears, and the rows show the stored values (spaces removed).
6. If the apelido belongs to another account, the dialog stays open with "Esse apelido já está em uso." under
   "Apelido" and keeps what the user typed. Any other failure shows a toast and keeps the dialog and what the user
   typed.

### 4.3 Changing the e-mail

1. The user chooses the "E-mail" row. The dialog "Trocar e-mail" shows "Seu e-mail atual ({email}) continua valendo até
   você confirmar o código que vamos mandar para o novo endereço.", "Novo e-mail" with the hint "Vamos mandar um
   código de 6 dígitos para esse endereço.", "Senha atual" with the hint "Para confirmar que é você." and a control
   to show the password, and the buttons "Cancelar" and "Enviar código".
2. The user fills them and chooses "Enviar código". The system checks, in this order, and stops at the first failure:
   1. both fields are filled and the new e-mail is well formed;
   2. the account has a password (R9);
   3. the current password is right (R9). A wrong one counts toward the lockout, and while the account is locked the
      request is refused;
   4. the new address differs from the current one (R10);
   5. no other account uses it (R10);
   6. the wait since the last e-mail change code sent to this address, for any account, has passed (R8).
   It then sends a code to the new address, in the page's language (R13), and accepts the request without a payload.
   The account's e-mail is unchanged (R7).
3. The dialog becomes "Confirme o novo e-mail": "Mandamos um código de 6 dígitos para {email}. Ele vale por 15
   minutos.", a 6-box code input, and the buttons "Voltar" and "Confirmar". Below the code, while the wait of R8
   runs, "Não recebeu? Você pode pedir outro código em {m:ss}" counts down. Once it has passed, the line reads "Não
   recebeu? Enviar outro código", and "Enviar outro código" repeats step 2 with the values the user typed and shows
   the toast "Mandamos um novo código para {email}." The new code replaces the previous one (R11). "Voltar" returns to
   "Trocar e-mail" with the typed values. The dialog keeps the values only until it closes.
4. The user enters the code and chooses "Confirmar". The system checks that the code belongs to this account's latest
   request for this address and is right, unexpired and not over the attempt limit (R8, R11). It then checks that no
   other account took the address in the meantime (R10), changes the e-mail and answers with the updated profile
   (R12).
5. The dialog closes, the toast "E-mail trocado. Use o novo e-mail para entrar." appears, and the "E-mail" row shows
   the new address. The old address receives the notice of R19.

Alternative flows:
- "Fechar", Esc or "Cancelar" closes the dialog at any step. The e-mail is unchanged, and a code already sent simply
  expires. Leaving the page has the same effect.
- Each refusal in step 2 or step 4 shows its message under the field it concerns. A locked account shows its message
  inside the dialog, under the fields and above the buttons (§8). Failures without a field and not about the lockout
  are a toast. At the code step, "Novo e-mail" is not shown, so an address taken in the meantime is a toast and the
  code step stays open. The user stays signed in and on the page.
- An account without a password never opens the dialog (4.1 step 5). If one sends the request anyway, it is refused at
  step 2.2.

### 4.4 After an e-mail change

- Signing in with the new e-mail and the existing password opens the account. The old e-mail is refused like any
  unknown e-mail (R12).
- A Google account already linked to the account keeps signing in. A Google account not yet linked whose verified
  e-mail is the new address links on its first Google sign-in, as built (§9 Q5).
- Password recovery sends its link to the new address only. A request for the old address sends nothing.
- The old address has received one notice (R19).
- The account menu shows the new e-mail the next time it loads.

### 4.5 Preferences

1. **Língua preferida.** Choosing the row opens the choice of "Português (Brasil)" and "English (US)", with the current
   one checked (unset: the page's language). Choosing one stores it (R15), shows the profile again in that language
   at the same sub-page, and checks it. From then on, sign-in opens the app in it and the account's e-mails use it
   (R15, R20). Figma has no frame for this choice yet (§9 Q22).
2. **Preferências** (desktop: the side bar; phones: the list row) shows the title "Preferências", the line "Como o
   Planici aparece para você. Vale para a sua conta, em qualquer aparelho." and two rows: "Aparência" ("Tema claro,
   escuro ou igual ao do aparelho.") and "Formato de hora" ("Como os horários aparecem na agenda."). Each opens its
   page, which has a back link "Preferências".
3. **Aparência** shows "Escolha o tema do Planici. "Sistema" segue o tema do seu aparelho." and three rows, each with
   an icon: "Sistema" ("Segue o tema do seu aparelho."), "Claro" ("Fundo claro.") and "Escuro" ("Fundo escuro."). The
   current one has a check (unset: "Sistema"). Choosing one applies it to the whole app at once, stores it (R15) and
   moves the check.
4. **Formato de hora** shows "Como os horários aparecem na agenda. Vale para a sua conta, em qualquer aparelho." and
   three rows: "Automático" ("Segue o idioma da conta. Ex.: 14:30" in pt-BR), "24 horas" ("Ex.: 14:30") and "12
   horas" ("Ex.: 2:30 PM"). The current one has a check (unset: "Automático"). Choosing one stores it (R15), moves
   the check and shows the toast "Formato de hora salvo."
5. If storing a choice fails, the previous choice stays checked and a toast shows the error.

### 4.6 Phone

1. Choosing the "Telefone" row opens the dialog "Telefone": "País" (country name and dialing code, the stored one or
   Brasil +55), "Número" (the stored number, or empty) with the hint "Opcional. Só você vê esse número.", and the
   buttons "Cancelar" and "Salvar". When a phone is stored, the dialog also offers "Remover telefone".
2. The user chooses "Salvar". The dialog checks the number for the chosen country (R18) and shows a problem under
   "Número". Nothing is sent while a problem remains. "Salvar" shows "Salvando" with a spinner while the save runs.
3. The system validates and stores the number (R18) and answers with the updated profile. The dialog closes, the toast
   "Telefone salvo." appears and the row shows the number.
4. "Remover telefone", or "Salvar" with "Número" empty, removes the phone. The dialog closes, the toast "Telefone
   removido." appears and the row shows "Não informado".
5. Any other failure shows a toast and keeps the dialog and what the user typed. On phones the dialog is a bottom
   sheet. Figma has no frame for it yet (§9 Q3).

### 4.7 Signed-in landing

- A signed-in visit to `/{lang}`, to the sign-in pages or to the registration pages goes to `/{L}/orgs` (R20).
- A completed sign-in opens its "next" address in language L, or `/{L}/orgs` without one (R20).

## 5. Permissions and tenant isolation

Profiles are account data, not tenant data (R1). Instead of another tenant, the table shows another user's account.

| Action | Unauthenticated | The account itself (active) | Suspended or deleted account | Another user's account |
| --- | --- | --- | --- | --- |
| Open a profile page | Sent to sign-in | Allowed | Load error state (the read answers 403 `account.inactive`) | Not addressable: the page always shows the session's own account |
| Read the profile | 401 `token.invalid` | 200, own profile | 403 `account.inactive` | Never: no request names another account (R2) |
| Change name, surname, apelido | 401 `token.invalid` | 200 | 403 `account.inactive` | Never: an identifier in the request is ignored (R2) |
| Request an e-mail change | 401 `token.invalid` | 202 (R9 applies) | 403 `account.inactive` | Never (R2) |
| Confirm an e-mail change | 401 `token.invalid` | 200 with its own code | 403 `account.inactive` | Another account's code is `code.invalid` (R11) |
| Change language, theme or time format | 401 `token.invalid` | 200 | 403 `account.inactive` | Never: an identifier in the request is ignored (R2) |
| Set or remove the phone | 401 `token.invalid` | 200 | 403 `account.inactive` | Never: an identifier in the request is ignored (R2) |

No action requires an active organization or checks membership. An organization named in the request is ignored
(R1).

## 6. Errors

Keys and statuses follow `docs/architecture/api-convention.md`. New keys are marked *new* and need pt-BR and en-US copy
(§8).

| Situation | Status | `error` key | `field` |
| --- | --- | --- | --- |
| Name missing or only spaces | 422 | `name.required` | `name` |
| Name over 80 characters | 422 | `name.max` *new* | `name` |
| Surname missing or only spaces | 422 | `surname.required` | `surname` |
| Surname over 80 characters | 422 | `surname.max` *new* | `surname` |
| Apelido missing or empty | 422 | `slug.required` | `slug` |
| Apelido not lowercase letters and digits joined by single hyphens | 422 | `slug.pattern` | `slug` |
| Apelido over 48 characters | 422 | `slug.max` *new* | `slug` |
| Apelido used by another account | 409 | `slug.taken` | `slug` |
| New e-mail missing | 422 | `email.required` | `email` |
| New e-mail malformed | 422 | `email.invalid` | `email` |
| Request language not pt-BR or en-US (§9 Q15) | 422 | `locale.invalid` (added by SPEC-0012) | `locale` |
| Current password missing | 422 | `currentPassword.required` *new* | `currentPassword` |
| Account has no password | 409 | `account.no-password` | `currentPassword` |
| Current password wrong (§9 Q7) | 400 | `currentPassword.invalid` *new* | `currentPassword` |
| Account locked by failed attempts (carries the minutes left, §7) | 429 | `account.locked` | — |
| New e-mail equals the current one (a domain refusal, checked after the password) | 400 | `email.unchanged` *new* | `email` |
| New e-mail used by another account (on request or on confirmation) | 409 | `email.taken` | `email` |
| An e-mail change code was sent to this address, for any account, less than the wait ago (R8) | 429 | `code.rate-limited` | — |
| Code missing | 422 | `code.required` | `code` |
| Code not 6 digits | 422 | `code.length` | `code` |
| Code wrong, with attempts left (carries them, R17) | 400 | `code.invalid` | `code` |
| Code replaced by a newer request, or requested by another account | 400 | `code.invalid` | `code` |
| Code expired | 400 | `code.expired` | `code` |
| Too many wrong codes: the 5th wrong code and any code after it | 429 | `code.attempts` | `code` |
| Preferences request with no choice in it | 422 | `preferences.required` *new* | — |
| Language not "pt-BR" or "en-US" | 422 | `language.invalid` *new* | `language` |
| Theme not "system", "light" or "dark" | 422 | `theme.invalid` *new* | `theme` |
| Time format not "auto", "24h" or "12h" | 422 | `timeFormat.invalid` *new* | `timeFormat` |
| Phone not a valid number for its country, or over 15 digits | 422 | `phone.invalid` (exists for client phones) | `phone` |
| No, malformed or invalid access token | 401 | `token.invalid` | — |
| Expired access token | 401 | `token.expired` | — |
| Account suspended or deleted | 403 | `account.inactive` | — |
| Unexpected failure | 500 | `unexpected` | — |

## 7. Contract impact

New and changed shapes, at field level. Breaking: no. Consumers: the web app (and, through it, the browser).

- **Profile** (the existing response of `GET /auth/me`): `id`, `email`, `name`, `surname`, `slug` (the apelido),
  `displayName` (name and surname), `avatarUrl` (string or null; stays null until the photo spec, §9 Q1),
  `emailVerified`. Added, all non-breaking: `hasPassword` (boolean), which tells the page whether to offer the e-mail
  change (R9); `createdAt` (date-time, R16); `preferences`, an object with `language` (`"pt-BR"`, `"en-US"` or null
  when unset), `theme` (`"system"`, `"light"` or `"dark"`) and `timeFormat` (`"auto"`, `"24h"` or `"12h"`), with the
  defaults of R15 when unset; `phone` (string in E.164 form, or null, R18); `createdCountry` (two-letter country code,
  or null when unknown, R16). These fields are on the Profile only: the profile read and the update, preferences,
  phone and confirm responses. The session `user` that sign-in, registration and renewal return has this same Profile shape, so a
  sign-in already carries the preferences and the web app needs no second read (owner decision, 2026-12-19, plan
  review).
- **Update profile** (new): request `name`, `surname`, `slug`, all three required strings with the rules of R4.
  Response 200 with the Profile.
- **Update phone** (new): request `phone`, a string the user typed with its country's dialing code (for example
  `"+55 11 91234-5678"`), or null to remove it. The API keeps the digits and stores the E.164 form (R18). Response 200
  with the Profile.
- **Registration** (changed, no shape change): the account stores the country of R16 from the request's CDN data.
- **Password reset request** (changed, no shape change): for an account with a preferred language, the e-mail uses it
  instead of the request's `locale` (R15; amends SPEC-0012 R11).
- **Error body** (convention change): `docs/architecture/api-convention.md` is amended so that specific error keys
  may carry documented extra fields next to `error` and `field`. This spec adds two: `remainingAttempts` on a wrong
  e-mail change code and `retryAfterMinutes` on `account.locked` for the e-mail change request (§9 Q30).
- **Update preferences** (new): request with any of `language`, `theme`, `timeFormat`, at least one, with the values
  above. Only the fields sent change (R15). Response 200 with the Profile.
- **Request e-mail change** (new): request `email` (string, trimmed and lowercased), `currentPassword` (string),
  and an optional `locale` (`"pt-BR"` or `"en-US"`), the language of the page the request comes from. Today no
  field or header carries the page's language to the API. This is the same field the password reset request adds
  (SPEC-0012 R11, §7). Without it the code e-mail is in pt-BR; any other value is 422 `locale.invalid` (§9 Q15).
  Response 202, no payload. A 429 `account.locked` adds `retryAfterMinutes` (integer, at least 1: the minutes until
  the lockout ends, rounded up) to the error body, which the dialog shows (§8, AC-0011-43, AC-0011-78). (§9 Q30)
- **Confirm e-mail change** (new): request `email` (string, trimmed and lowercased), `code` (6 digits). Response 200
  with the Profile. A 400 `code.invalid` for a wrong code adds `remainingAttempts` (integer, 1 to 4: the 1st wrong
  code leaves 4, the 4th leaves 1) to the error body (R17). The 5th wrong code answers 429 `code.attempts` with no
  `remainingAttempts`, as registration's code does today. Other `code.invalid` cases do not carry it. (§9 Q30)
- **Shared field rules**: name, surname and apelido use the same rules in registration and in the profile. Adding the
  maximum lengths (§9 Q9) means registration also starts refusing values over them. The contract shape is unchanged.
- **Error keys**: the new keys of §6 join the shared list of error codes.
- **Paths**: proposed in §9 Q16. The final paths and the web app's matching routes are set in `/plan`.

## 8. UI states

Figma source: Web page, sections "perfil · estrutura (2026-12-18)" and "perfil · TCC-154 (2026-12-18)"; Mobile page,
the same sections with "· mobile"; Email page, "email-change-code". The frames are drawn in one theme: the other comes
from the tokens.

| Screen | State | Behavior | Copy key |
| --- | --- | --- | --- |
| Profile | signed out | Browser sent to sign-in, returning to the same address afterwards | — |
| Profile (phone) | category list | "Voltar ao app", "Perfil", the line and the rows "Conta" and "Preferências" | `profile.nav.*` |
| Dados pessoais | loading | Title and line shown; placeholders in place of each row's value; "Carregando seu perfil…" for screen readers | `profile.loading` |
| Dados pessoais | load failed (not 401) | "Não foi possível carregar seu perfil." and "Tentar novamente" in place of the rows (no Figma frame) | `profile.error`, `profile.retry` |
| Dados pessoais | session gone during load | Browser sent to sign-in, returning to the profile | — |
| Dados pessoais | empty | — (every account has every shown datum) | — |
| Dados pessoais | ready | Rows Nome, Sobrenome, Apelido, E-mail, Telefone, Língua preferida, Conta criada em (with the country when known) | `profile.personal.*`, `profile.email.title`, `profile.phone.title`, `profile.language.title`, `profile.createdAt` |
| Dados pessoais | no phone | Telefone row shows "Não informado" | `profile.phone.empty` |
| Telefone | open | "País", "Número" (hint), "Cancelar", "Salvar"; "Remover telefone" when one is stored (no Figma frame) | `profile.phone.*` |
| Telefone | invalid number (dialog check or 422 `phone.invalid`) | Message with icon under "Número"; nothing saved | `profile.validation.phoneInvalid` |
| Telefone | saving | "Salvar" shows a spinner and "Salvando", disabled | `profile.personal.saving` |
| Dados pessoais | phone saved / removed | Dialog closed; toast; row updated | `profile.phone.savedToast`, `profile.phone.removedToast` |
| Telefone | save failed (500 or unreachable) | Toast; dialog and typed values kept | `validation.unexpected`, `validation.network.unavailable` |
| Dados pessoais | account without password | E-mail row without arrow, with the Google explanation | `profile.email.googleOnly` |
| Editar dados pessoais | open | Nome, Sobrenome, Apelido (with hint), "Cancelar", "Salvar" | `profile.personal.editTitle`, `profile.personal.slugHint`, `profile.personal.cancel`, `profile.personal.save` |
| Editar dados pessoais | invalid value (dialog check or 422) | Message with icon under the field; nothing saved | `validation.name.required`, `validation.surname.required`, `validation.slug.required`, `validation.slug.pattern`, `profile.validation.max80`, `profile.validation.max48` |
| Editar dados pessoais | apelido taken (409) | "Esse apelido já está em uso." under "Apelido"; typed values kept | `validation.slug.taken` |
| Editar dados pessoais | saving | "Salvar" shows a spinner and "Salvando", disabled | `profile.personal.saving` |
| Dados pessoais | saved | Dialog closed; toast "Dados atualizados."; rows show stored values | `profile.toast.saved` |
| Editar dados pessoais | save failed (500 or unreachable) | Toast; dialog and typed values kept | `validation.unexpected`, `validation.network.unavailable` |
| Trocar e-mail | open | Intro, "Novo e-mail" (hint), "Senha atual" (hint, show control), "Cancelar", "Enviar código" | `profile.email.changeTitle`, `profile.email.intro`, `profile.email.new`, `profile.email.newHint`, `profile.email.currentPassword`, `profile.email.currentPasswordHint`, `profile.email.cancel`, `profile.email.sendCode` |
| Trocar e-mail | sending | "Enviar código" disabled, "Enviando" with a spinner | `profile.email.sending` |
| Trocar e-mail | field refused | Message with icon under its field | `validation.email.required`, `validation.email.invalid`, `validation.email.unchanged`, `profile.validation.emailTaken`, `validation.currentPassword.required`, `profile.validation.passwordWrong`, `validation.account.no-password` (under "Senha atual") |
| Trocar e-mail | account locked (429) | Message with icon under the fields, above the buttons, with the minutes of `retryAfterMinutes`; user stays signed in | `profile.email.locked` |
| Trocar e-mail | code asked again too soon (429 `code.rate-limited`) | Toast; dialog and typed values kept | `validation.code.rate-limited` |
| Confirme o novo e-mail | open, waiting to resend | Text with address and lifetime, code input, countdown line, "Voltar", "Confirmar" | `profile.email.codeTitle`, `profile.email.codeSent`, `profile.email.resendIn`, `profile.email.back`, `profile.email.confirm` |
| Confirme o novo e-mail | resend available | "Não recebeu? Enviar outro código" | `profile.email.notReceived`, `profile.email.resend` |
| Confirme o novo e-mail | code resent | Toast "Mandamos um novo código para {email}."; countdown starts again | `profile.email.resentToast` |
| Confirme o novo e-mail | confirming | "Confirmar" disabled, "Confirmando" with a spinner | `profile.email.confirming` |
| Confirme o novo e-mail | code refused | Code boxes marked; message with icon under them | `validation.code.required`, `validation.code.length`, `profile.validation.codeWrong`, `validation.code.invalid`, `profile.validation.codeExpired` |
| Confirme o novo e-mail | out of attempts (429 `code.attempts`) | Code boxes marked; "Muitas tentativas. Peça um novo código." under them; "Enviar outro código" once the wait of R8 has passed (no Figma frame, §9 Q29) | `validation.code.attempts` |
| Confirme o novo e-mail | address taken at confirmation (409 `email.taken`) | Toast; the code step stays open; e-mail unchanged | `profile.validation.emailTaken` |
| Dados pessoais | e-mail changed | Dialog closed; toast "E-mail trocado. Use o novo e-mail para entrar."; new address in the row | `profile.email.changedToast` |
| Trocar / Confirme | request failed (500 or unreachable) | Toast; dialog and typed values kept | `validation.unexpected`, `validation.network.unavailable` |
| Língua preferida | choice | Two languages, the current one checked (no Figma frame) | `profile.language.*` |
| Preferências, Aparência, Formato de hora | loading | Title and line shown; placeholders in place of the rows; "Carregando seu perfil…" for screen readers (no Figma frame) | `profile.loading` |
| Preferências, Aparência, Formato de hora | load failed (not 401) | "Não foi possível carregar seu perfil." and "Tentar novamente" in place of the rows (no Figma frame) | `profile.error`, `profile.retry` |
| Preferências | ready | Title, line, rows "Aparência" and "Formato de hora" | `profile.preferences.*` |
| Aparência | ready | Sistema, Claro, Escuro with icons and descriptions; check on the current one | `profile.appearance.*` |
| Formato de hora | ready | Automático, 24 horas, 12 horas with examples; check on the current one | `profile.timeFormat.*` |
| Formato de hora | saved | Toast "Formato de hora salvo." | `profile.timeFormat.savedToast` |
| Língua preferida, Aparência, Formato de hora | save failed | Previous choice stays checked (the theme shown returns to it); toast | `validation.unexpected`, `validation.network.unavailable` |
| Code e-mail | sent | Subject, title, text, code, footer | `emails.email-change-code.*` |
| Notice e-mail (old address) | sent | Subject, title, text with the date and the partly hidden new address, footer (no Figma frame) | `emails.email-changed-notice.*` |

New copy (proposed keys; `/plan` may rename them). pt-BR follows the Figma frames. en-US says "workspace" where pt-BR
says "organização", as the existing copy does:

| Key | pt-BR | en-US |
| --- | --- | --- |
| `profile.nav.back` | Voltar ao app | Back to the app |
| `profile.nav.title` | Perfil | Profile |
| `profile.nav.subtitle` | Seus dados de conta, segurança e preferências. | Your account details, security and preferences. |
| `profile.nav.account` | Conta | Account |
| `profile.nav.accountHint` | Dados pessoais e e-mail. | Personal details and email. |
| `profile.nav.preferences` | Preferências | Preferences |
| `profile.nav.preferencesHint` | Aparência e formato de hora. | Appearance and time format. |
| `profile.loading` | Carregando seu perfil… | Loading your profile… |
| `profile.error` | Não foi possível carregar seu perfil. | We couldn't load your profile. |
| `profile.retry` | Tentar novamente | Try again |
| `profile.personal.title` | Dados pessoais | Personal details |
| `profile.personal.subtitle` | Como você aparece para a sua equipe e nos e-mails do Planici. | How you appear to your team and in Planici's emails. |
| `profile.personal.name` | Nome | First name |
| `profile.personal.surname` | Sobrenome | Last name |
| `profile.personal.slug` | Apelido | Nickname |
| `profile.personal.editTitle` | Editar dados pessoais | Edit personal details |
| `profile.personal.slugHint` | Aparece para a sua equipe. Use letras minúsculas, números e hífens. | Shown to your team. Use lowercase letters, numbers and hyphens. |
| `profile.personal.cancel` | Cancelar | Cancel |
| `profile.personal.save` | Salvar | Save |
| `profile.personal.saving` | Salvando | Saving |
| `profile.toast.saved` | Dados atualizados. | Details updated. |
| `profile.createdAt` | Conta criada em | Account created on |
| `profile.validation.max80` | Use no máximo 80 caracteres. | Use at most 80 characters. |
| `profile.validation.max48` | Use no máximo 48 caracteres. | Use at most 48 characters. |
| `profile.email.title` | E-mail | Email |
| `profile.email.googleOnly` | Sua conta é gerenciada pela Google. Para trocar o e-mail, saia da conta e crie uma senha em “Esqueci minha senha”. | Your account is managed by Google. To change your email, sign out and create a password with “Forgot password”. |
| `profile.phone.title` | Telefone | Phone |
| `profile.phone.empty` | Não informado | Not provided |
| `profile.phone.country` | País | Country |
| `profile.phone.number` | Número | Number |
| `profile.phone.hint` | Opcional. Só você vê esse número. | Optional. Only you can see this number. |
| `profile.phone.remove` | Remover telefone | Remove phone |
| `profile.phone.savedToast` | Telefone salvo. | Phone saved. |
| `profile.phone.removedToast` | Telefone removido. | Phone removed. |
| `profile.validation.phoneInvalid` | Informe um telefone válido para o país escolhido. | Enter a valid phone number for the selected country. |
| `profile.email.changeTitle` | Trocar e-mail | Change email |
| `profile.email.intro` | Seu e-mail atual ({email}) continua valendo até você confirmar o código que vamos mandar para o novo endereço. | Your current email ({email}) keeps working until you confirm the code we'll send to the new address. |
| `profile.email.new` | Novo e-mail | New email |
| `profile.email.newHint` | Vamos mandar um código de 6 dígitos para esse endereço. | We'll send a 6-digit code to this address. |
| `profile.email.currentPassword` | Senha atual | Current password |
| `profile.email.currentPasswordHint` | Para confirmar que é você. | To confirm it's you. |
| `profile.email.cancel` | Cancelar | Cancel |
| `profile.email.sendCode` | Enviar código | Send code |
| `profile.email.sending` | Enviando | Sending |
| `profile.email.locked` | Muitas tentativas com a senha errada. Tente de novo em {minutes} minutos. | Too many wrong passwords. Try again in {minutes} minutes. |
| `profile.email.codeTitle` | Confirme o novo e-mail | Confirm your new email |
| `profile.email.codeSent` | Mandamos um código de 6 dígitos para {email}. Ele vale por {minutes} minutos. | We sent a 6-digit code to {email}. It's valid for {minutes} minutes. |
| `profile.email.resendIn` | Não recebeu? Você pode pedir outro código em {time} | Didn't get it? You can ask for another code in {time} |
| `profile.email.notReceived` | Não recebeu? | Didn't get it? |
| `profile.email.resend` | Enviar outro código | Send another code |
| `profile.email.resentToast` | Mandamos um novo código para {email}. | We sent a new code to {email}. |
| `profile.email.back` | Voltar | Back |
| `profile.email.confirm` | Confirmar | Confirm |
| `profile.email.confirming` | Confirmando | Confirming |
| `profile.email.changedToast` | E-mail trocado. Use o novo e-mail para entrar. | Email changed. Use the new email to sign in. |
| `profile.validation.emailTaken` | Esse e-mail já está em uso. | This email is already in use. |
| `profile.validation.passwordWrong` | Senha incorreta. | Incorrect password. |
| `profile.validation.codeWrong` | Código incorreto. Você tem mais {count, plural, one {# tentativa} other {# tentativas}}. | Wrong code. You have {count, plural, one {# attempt} other {# attempts}} left. |
| `profile.validation.codeExpired` | Esse código expirou. Peça outro. | This code expired. Ask for another one. |
| `profile.language.title` | Língua preferida | Preferred language |
| `profile.language.ptBR` | Português (Brasil) | Português (Brasil) |
| `profile.language.enUS` | English (US) | English (US) |
| `profile.preferences.title` | Preferências | Preferences |
| `profile.preferences.subtitle` | Como o Planici aparece para você. Vale para a sua conta, em qualquer aparelho. | How Planici looks to you. Applies to your account on any device. |
| `profile.preferences.back` | Preferências | Preferences |
| `profile.appearance.title` | Aparência | Appearance |
| `profile.appearance.hint` | Tema claro, escuro ou igual ao do aparelho. | Light, dark or the same as your device. |
| `profile.appearance.subtitle` | Escolha o tema do Planici. "Sistema" segue o tema do seu aparelho. | Choose Planici's theme. "System" follows your device's theme. |
| `profile.appearance.system` | Sistema | System |
| `profile.appearance.systemHint` | Segue o tema do seu aparelho. | Follows your device's theme. |
| `profile.appearance.light` | Claro | Light |
| `profile.appearance.lightHint` | Fundo claro. | Light background. |
| `profile.appearance.dark` | Escuro | Dark |
| `profile.appearance.darkHint` | Fundo escuro. | Dark background. |
| `profile.timeFormat.title` | Formato de hora | Time format |
| `profile.timeFormat.hint` | Como os horários aparecem na agenda. | How times appear in the calendar. |
| `profile.timeFormat.subtitle` | Como os horários aparecem na agenda. Vale para a sua conta, em qualquer aparelho. | How times appear in the calendar. Applies to your account on any device. |
| `profile.timeFormat.auto` | Automático | Automatic |
| `profile.timeFormat.autoHint` | Segue o idioma da conta. Ex.: {example} | Follows the account's language. E.g. {example} |
| `profile.timeFormat.h24` | 24 horas | 24-hour |
| `profile.timeFormat.h24Hint` | Ex.: 14:30 | E.g. 14:30 |
| `profile.timeFormat.h12` | 12 horas | 12-hour |
| `profile.timeFormat.h12Hint` | Ex.: 2:30 PM | E.g. 2:30 PM |
| `profile.timeFormat.savedToast` | Formato de hora salvo. | Time format saved. |
| `validation.name.max` | O nome deve ter no máximo 80 caracteres. | First name must be at most 80 characters. |
| `validation.surname.max` | O sobrenome deve ter no máximo 80 caracteres. | Last name must be at most 80 characters. |
| `validation.slug.max` | O apelido deve ter no máximo 48 caracteres. | Nickname must be at most 48 characters. |
| `validation.email.unchanged` | Este já é o seu e-mail. | This is already your email. |
| `validation.currentPassword.required` | Informe sua senha atual. | Enter your current password. |
| `validation.currentPassword.invalid` | Senha atual incorreta. | Current password is incorrect. |
| `validation.preferences.required` | Escolha uma opção. | Choose an option. |
| `validation.language.invalid` | Idioma não suportado. | Unsupported language. |
| `validation.theme.invalid` | Tema inválido. | Invalid theme. |
| `validation.timeFormat.invalid` | Formato de hora inválido. | Invalid time format. |
| `emails.email-change-code.subject` | Confirme seu novo e-mail no Planici | Confirm your new email for Planici |
| `emails.email-change-code.preview` | Planici \| Confirme seu novo e-mail | Planici \| Confirm your new email |
| `emails.email-change-code.body.title` | Confirme seu novo e-mail | Confirm your new email |
| `emails.email-change-code.body.subtitle` | Recebemos um pedido para usar este endereço na sua conta Planici. Digite o código abaixo na página de perfil. Ele vale por {minutes, plural, one {# minuto} other {# minutos}}. | We got a request to use this address on your Planici account. Enter the code below on your profile page. It's valid for {minutes, plural, one {# minute} other {# minutes}}. |
| `emails.email-changed-notice.subject` | O e-mail da sua conta Planici foi trocado | Your Planici account email was changed |
| `emails.email-changed-notice.body.title` | Seu e-mail foi trocado | Your email was changed |
| `emails.email-changed-notice.body.text` | Em {date}, o e-mail da sua conta Planici foi trocado para {maskedEmail}. Este endereço não entra mais na conta. | On {date}, your Planici account email was changed to {maskedEmail}. This address no longer signs in to the account. |
| `emails.email-changed-notice.body.footer` | Se não foi você, fale com o suporte do Planici. | If this wasn't you, contact Planici support. |
| `emails.email-change-code.body.footer` | Se não foi você, ignore este e-mail. Sem o código, o endereço não é ligado a nenhuma conta. | If this wasn't you, ignore this email. Without the code, the address isn't linked to any account. |

The `validation.*.max` and `validation.currentPassword.*` keys serve the API's error keys and registration; the
profile dialogs show the Figma wording of the `profile.validation.*` keys for the same errors. Reused copy: the
existing `validation.*` keys listed in the table above, and `emails.verification-code.slogan`. The account menu's
`shell.account.profile` ("Perfil") and the not-found page's `not-found.profile` ("Ir ao perfil") are unchanged.
`profile.title` ("Meu perfil") and `profile.back` ("Minhas organizações") of version 0.3 are dropped.

## 9. Open questions

All questions were answered by the owner on 2026-12-19. None is open. Each row keeps the question for context.

| # | Question | Decision | Blocks |
| --- | --- | --- | --- |
| 1 | RF-04 lists "foto"; RFC §2.7 and §7 (M2) put the photo, stored in AWS S3, in the MVP. Include it here? | **Decided (owner, 2026-12-19):** no. A separate MVP spec, "Foto de perfil", covers upload, limits, where it shows (profile and account button, SPEC-0008 §9 Q5) and removal. Here `avatarUrl` stays null, and RF-04 stays partly satisfied until that spec is done. | — |
| 2 | Is RF-04's "informações do negócio" organization data or account data? | **Decided (owner, 2026-12-19):** organization data, edited per organization in a separate organization settings spec (Jira TCC-69). The profile has no business fields. | — |
| 3 | Is RF-04's "dados de contato" only the e-mail, or also a phone? | **Decided (owner, 2026-12-19):** the e-mail and an optional phone (R18): any country, stored in E.164 form, not proven by SMS, shown only on the account's own profile, in its own row and dialog "Telefone". Using it elsewhere (public page, team, notifications) comes with the specs that need it. Figma needs the "Telefone" row and dialog. | — |
| 4 | How does an e-mail change work, and what does a Google-only account see? | **Decided (owner, 2026-12-19):** a code proves the new address (R7) and the current password confirms the request (R9); accounts without a password cannot change their e-mail in the MVP. A Google-only account sees "Sua conta é gerenciada pela Google. Para trocar o e-mail, saia da conta e crie uma senha em “Esqueci minha senha”." Figma's "conta só com Google" frame needs this copy. | — |
| 5 | What happens to Google sign-in after an e-mail change? | **Decided (owner, 2026-12-19):** as built: a linked Google account keeps signing in; an unlinked Google account with the new address links on its first Google sign-in. No unlinking here. | — |
| 6 | Should an e-mail change end other sessions, or notify the old address? | **Decided (owner, 2026-12-19):** no session ends; the old address receives a notice (R19). This adds a third kind of account e-mail to the two of RFC §2.7 (verification and recovery): align the RFC. Figma needs a frame for the notice e-mail. | — |
| 7 | Which status does a wrong current password answer, and does it count toward the sign-in lockout? | **Decided (owner, 2026-12-19):** 400 `currentPassword.invalid` (the web app treats every 401 as a lost session), and it counts toward the per-account lockout (5 failures, 15 minutes; 429 `account.locked`). | — |
| 8 | Is the apelido a unique handle or a free display name? | **Decided (owner, 2026-12-19):** as built: a unique handle with registration's rules; the displayed name stays name + surname. | — |
| 9 | Maximum lengths for name, surname and apelido? | **Decided (owner, 2026-12-19):** 80, 80 and 48, in the profile and in registration. An existing longer value still shows, and the next save asks to shorten it. | — |
| 10 | Keep `/{lang}/@me` (today only `/{lang}/%40me` answers)? | **Decided (owner, 2026-12-19):** keep `/{lang}/@me`; `/plan` makes it reach the page. `/{lang}/%40me` shows the not-found page. | — |
| 11 | Where do signed-in visits to `/`, sign-in and registration land? | **Decided (owner, 2026-12-19):** follow Supabase's dashboard: they go where a completed sign-in goes, `/{L}/orgs` (R20). | — |
| 12 | Audit log of profile changes (RNF-11)? | **Decided (owner, 2026-12-19):** out of scope; the future audit spec covers profile, e-mail, phone and preference changes. | — |
| 13 | `docs/schema.dbml` `users` is out of date (name, surname, apelido, verification and password change times; `users.preferences` documented as `{ theme: 'dark-purple', locale: 'pt-BR' }`). | **Decided (owner, 2026-12-19):** align it in this spec's work, with `preferences` (`language`, `theme`, `timeFormat`), `phone` and the creation country. RFC §6.2's "alteração de dados cadastrais" as a future version is aligned editorially. | — |
| 14 | RFC §4 has no profile screen. | Resolved (0.4): the Figma frames of 2026-12-18 are the profile's design (§8). | — |
| 15 | Which language does the e-mail change code use? | **Decided (owner, 2026-12-19):** the account's preferred language; the page's language (carried by the optional `locale`) when that is unset; pt-BR without either (R13). | — |
| 16 | Contract placement? | **Decided (owner, 2026-12-19):** next to `GET /auth/me`: `PATCH /auth/me`, `PATCH /auth/me/preferences`, `PATCH /auth/me/phone`, `POST /auth/me/email/code`, `POST /auth/me/email`. Final paths in `/plan`. | — |
| 17 | The access token keeps the old e-mail until its next renewal. | **Decided (owner, 2026-12-19):** accept; `/plan` confirms nothing in the API decides on it. | — |
| 18 | Is the wait between codes per address or per account, and shared with registration? | **Decided (owner, 2026-12-19):** per address, 60 seconds, separate from registration's wait. | — |
| 19 | Owner requirement (2026-12-14): the user chooses 24-hour or 12-hour time. | Specified in 0.4: "Automático", "24 horas", "12 horas", stored in the account (R15); the Agenda uses it (AC-0011-96). | — |
| 20 | Addresses of the profile's sub-pages? | **Decided (owner, 2026-12-19):** `/{lang}/@me/account`, `/{lang}/@me/preferences`, `/{lang}/@me/preferences/appearance`, `/{lang}/@me/preferences/time-format`. | — |
| 21 | Which organization does the desktop header show, and where does "Voltar ao app" go? | **Decided (owner, 2026-12-19):** the last organization opened; "Voltar ao app" goes there, or to `/{lang}/orgs` when the user has none. | — |
| 22 | What does "Língua preferida" control? | **Decided (owner, 2026-12-19):** the interface at once, the language after sign-in (R20) and the account's e-mails (R13, R19, and the password reset e-mail, which amends SPEC-0012 R11). Not the time format's "Automático", which follows the interface language. Figma needs a frame for choosing it. | — |
| 23 | Figma shows an address and country under "Conta criada em"; SPEC-0009 R9 forbids showing the address. | **Decided (owner, 2026-12-19):** show the date and the country, never the address. The country comes from Cloudflare's country data for the registration request, stored at registration; older accounts show the date only (R16). The privacy policy (SPEC-0013) must list the country before release. Figma's frame should drop the address. | — |
| 24 | Store the theme in the account? | **Decided (owner, 2026-12-19):** yes (R15). Signed in, it applies on every device and the account menu's "Tema" changes it; signed out, the browser's choice applies. SPEC-0008 R5 needs a version bump when this spec is approved. | — |
| 25 | Say how many code attempts are left? | **Decided (owner, 2026-12-19):** yes, through `remainingAttempts` (R17, §7). | — |
| 26 | Show "Segurança e acesso" before its items exist? | **Decided (owner, 2026-12-19):** no; it appears with the first spec that adds an item (TCC-181, TCC-178 or TCC-180). | — |
| 27 | What does "Voltar" on the code step do? | **Decided (owner, 2026-12-19):** it returns to "Trocar e-mail" with the typed values; the code already sent stays valid until replaced or expired. | — |
| 28 | Does the e-mail change also ask for the TCC-177 code? | **Decided (owner, 2026-12-19):** not here; TCC-177's spec decides and amends this one. | — |
| 29 | How does the code step look after the 5th wrong code? | **Decided (owner, 2026-12-19):** code boxes marked, "Muitas tentativas. Peça um novo código." under them, and "Enviar outro código" once the wait has passed. Figma needs a frame. | — |
| 30 | `api-convention.md` allows only `{ error, field }` in error bodies. | **Decided (owner, 2026-12-19):** amend the convention to allow documented extra fields on specific error keys; this spec documents `remainingAttempts` and `retryAfterMinutes` (§7). | — |

Follow-ups outside this spec, all owed when it is approved: version bumps of SPEC-0008 (R5, theme), SPEC-0012 (R11,
e-mail language) and SPEC-0014 (time format); the privacy policy text of SPEC-0013 (creation country, phone); RFC
§2.7 (a third kind of account e-mail) and §6.2; Figma frames for the phone row and dialog, the language choice, the
notice e-mail and the out-of-attempts state, and the new Google-only copy and creation-country line.

## 10. Acceptance criteria

The ACs encode the proposed answers of §9. An owner decision that differs amends the ACs that question lists before
approval. Fixtures: "Ana" is an active account with e-mail "ana@example.com", name "Ana", surname "Souza", apelido
"ana-souza" and password "Senha#2026", linked to no Google account unless stated. "Bruno" has "bruno@example.com" and
apelido "bruno". "Carla" has "carla@example.com" and signs in only with Google (no password). All are fictional.
"Code e-mail" means the e-mail of R13.

### Reaching the page

```gherkin
AC-0011-01
Given Ana is signed in, inside her organization "studio-ana", in pt-BR, on a desktop-width window
When  she chooses "Perfil" in the account menu
Then  the browser is on "/pt-BR/@me"
And   the page shows "Dados pessoais" with Nome "Ana", Sobrenome "Souza", Apelido "@ana-souza" and E-mail "ana@example.com"
And   the not-found page is not shown
```

```gherkin
AC-0011-02
Given Ana is signed in
When  the browser loads "/pt-BR/@me" directly
Then  the response is 200
And   the page shows "Dados pessoais" with Ana's data
```

```gherkin
AC-0011-03
Given Ana is signed in, on a desktop-width window
When  the browser loads "/en-US/@me"
Then  the page shows "Profile", "Personal details", "First name", "Last name" and "Nickname"
```

```gherkin
AC-0011-04
Given Ana is signed in and on the not-found page
When  she follows "Ir ao perfil"
Then  the browser is on "/pt-BR/@me" and shows her profile
```

```gherkin
AC-0011-05
Given no session
When  the browser opens "/pt-BR<path>"
Then  the browser ends on "/pt-BR/login" with "next" set to "<path>"
And   no profile data was shown

Examples:
  | path                          |
  | /@me                          |
  | /@me/account                  |
  | /@me/preferences              |
  | /@me/preferences/appearance   |
  | /@me/preferences/time-format  |
```

```gherkin
AC-0011-06
Given the browser was sent from "/pt-BR/@me" to "/pt-BR/login" with "next" set to "/@me"
When  Ana signs in there with "ana@example.com" and "Senha#2026"
Then  the browser ends on "/pt-BR/@me" showing her profile
```

```gherkin
AC-0011-07
Given no session
When  the browser opens "/pt-BR/%40me"
Then  the browser ends on the not-found page
And   no profile data is shown
```

```gherkin
AC-0011-08
Given Ana belongs to no organization
When  she opens "/pt-BR/@me"
Then  the page shows her profile
And   she is not sent to organization creation
```

```gherkin
AC-0011-09
Given Ana belongs to no organization and is on her profile
When  she follows "Voltar ao app"
Then  the browser is on "/pt-BR/orgs"
```

### Reading and changing the profile (API)

```gherkin
AC-0011-10
Given the account <account>
When  it reads its profile
Then  the response is 200 with email "<email>" and hasPassword <hasPassword>

Examples:
  | account | email             | hasPassword |
  | Ana     | ana@example.com   | true        |
  | Carla   | carla@example.com | false       |
```

```gherkin
AC-0011-11
Given Ana
When  she updates her profile with name "Ana Clara", surname "Lima" and slug "ana-clara"
Then  the response is 200 with name "Ana Clara", surname "Lima", slug "ana-clara", displayName "Ana Clara Lima" and email "ana@example.com"
And   reading her profile afterwards returns the same values
```

```gherkin
AC-0011-12
Given Ana
When  she updates her profile with name "  Ana  ", surname " Souza " and slug "ana-souza"
Then  the response is 200 with name "Ana" and surname "Souza"
```

```gherkin
AC-0011-13
Given Ana
When  she updates her profile with name "   ", surname "Souza" and slug "ana-souza"
Then  the response is 422 with { "error": "name.required", "field": "name" }
And   her profile is unchanged
```

```gherkin
AC-0011-14
Given Ana
When  she updates her profile with name "Ana" and slug "ana-souza" and no surname
Then  the response is 422 with { "error": "surname.required", "field": "surname" }
And   her profile is unchanged
```

```gherkin
AC-0011-15
Given Ana
When  she updates her profile with name "Ana", surname "Souza" and slug ""
Then  the response is 422 with { "error": "slug.required", "field": "slug" }
And   her profile is unchanged
```

```gherkin
AC-0011-16
Given Ana
When  she updates her profile with name "Ana", surname "Souza" and slug "Ana Souza"
Then  the response is 422 with { "error": "slug.pattern", "field": "slug" }
And   her profile is unchanged
```

```gherkin
AC-0011-17
Given Ana
When  she updates her profile with <field> set to a value of <length> characters and the other fields valid
Then  the response is 422 with { "error": "<key>", "field": "<field>" }
And   her profile is unchanged

Examples:
  | field   | length | key         |
  | name    | 81     | name.max    |
  | surname | 81     | surname.max |
  | slug    | 49     | slug.max    |
```

```gherkin
AC-0011-18
Given Ana and Bruno, whose apelido is "bruno"
When  Ana updates her profile with name "Ana Maria", surname "Souza" and slug "bruno"
Then  the response is 409 with { "error": "slug.taken", "field": "slug" }
And   Ana's apelido is still "ana-souza"
And   her name is still "Ana"
```

```gherkin
AC-0011-19
Given Ana
When  she updates her profile with name "Ana Maria", surname "Souza" and her own slug "ana-souza"
Then  the response is 200 with name "Ana Maria" and slug "ana-souza"
```

```gherkin
AC-0011-20
Given Ana and Bruno
When  Ana updates her profile with name "Ana Maria", surname "Souza", slug "ana-souza", and also id set to Bruno's id, email "outra@example.com" and status "suspended"
Then  the response is 200 with Ana's id, name "Ana Maria" and email "ana@example.com"
And   Ana's account is still active
And   Bruno's profile is unchanged
```

```gherkin
AC-0011-21
Given a request with no access token
When  it <action>
Then  the response is 401 with { "error": "token.invalid" }
And   no profile is changed

Examples:
  | action                                                                        |
  | reads a profile                                                               |
  | updates a profile with name "Ana Maria", surname "Souza" and slug "ana-souza" |
```

```gherkin
AC-0011-22
Given Ana's account is suspended and her access token has not expired
When  she updates her profile with name "Ana Maria", surname "Souza" and slug "ana-souza"
Then  the response is 403 with { "error": "account.inactive" }
And   her name is still "Ana"
```

```gherkin
AC-0011-23
Given Ana belongs to no organization, and Bruno owns the organization "studio-bruno"
When  Ana updates her profile with name "Ana Maria", surname "Souza" and slug "ana-souza", <header>
Then  the response is 200 with name "Ana Maria"
And   "studio-bruno" and Bruno's profile are unchanged

Examples:
  | header                                             |
  | with no organization header                        |
  | with the organization header naming "studio-bruno" |
```

### Changing the e-mail (API)

```gherkin
AC-0011-24
Given Ana
When  she requests an e-mail change to "ana.lima@example.com" with current password "Senha#2026"
Then  the response is 202 with no payload
And   exactly one code e-mail is sent, to "ana.lima@example.com"
And   reading her profile still returns email "ana@example.com"
```

```gherkin
AC-0011-25
Given Ana requested an e-mail change to "ana.lima@example.com" and received code "482913"
When  she confirms the change with email "ana.lima@example.com" and code "482913"
Then  the response is 200 with email "ana.lima@example.com" and emailVerified true
```

```gherkin
AC-0011-26
Given Ana changed her e-mail to "ana.lima@example.com"
When  someone signs in with "ana.lima@example.com" and "Senha#2026"
Then  the response is 200 with a session for Ana
```

```gherkin
AC-0011-27
Given Ana changed her e-mail to "ana.lima@example.com"
When  someone signs in with "ana@example.com" and "Senha#2026"
Then  the response is 401 with { "error": "credentials.invalid", "field": "password" }
```

```gherkin
AC-0011-28
Given Ana has a linked Google account and changed her e-mail to "ana.lima@example.com"
When  she signs in with that Google account
Then  the response is 200 with a session for Ana
```

```gherkin
AC-0011-29
Given Ana
When  she requests an e-mail change to "ana.lima@example.com" with current password "Errada#2026"
Then  the response is 400 with { "error": "currentPassword.invalid", "field": "currentPassword" }
And   no code e-mail is sent
```

```gherkin
AC-0011-30
Given Ana
When  she requests an e-mail change to "ana.lima@example.com" with no current password
Then  the response is 422 with { "error": "currentPassword.required", "field": "currentPassword" }
And   no code e-mail is sent
```

```gherkin
AC-0011-31
Given Carla, who has no password
When  she requests an e-mail change to "carla.nova@example.com" with current password "Qualquer#1"
Then  the response is 409 with { "error": "account.no-password", "field": "currentPassword" }
And   no code e-mail is sent
```

```gherkin
AC-0011-32
Given Ana and Bruno
When  Ana requests an e-mail change to " BRUNO@example.com " with current password "Senha#2026"
Then  the response is 409 with { "error": "email.taken", "field": "email" }
And   no code e-mail is sent
```

```gherkin
AC-0011-33
Given Ana
When  she requests an e-mail change to "ANA@example.com" with current password "Senha#2026"
Then  the response is 400 with { "error": "email.unchanged", "field": "email" }
And   no code e-mail is sent
```

```gherkin
AC-0011-34
Given Ana
When  she requests an e-mail change to "ana@" with current password "Senha#2026"
Then  the response is 422 with { "error": "email.invalid", "field": "email" }
```

```gherkin
AC-0011-35
Given Ana requested an e-mail change to "ana.lima@example.com" 30 seconds ago
When  she requests the same change again with current password "Senha#2026"
Then  the response is 429 with { "error": "code.rate-limited" }
And   no second code e-mail is sent
```

```gherkin
AC-0011-36
Given Ana requested an e-mail change to "ana.lima@example.com" and received code "482913"
When  she confirms with email "ana.lima@example.com" and code "000000"
Then  the response is 400 with { "error": "code.invalid", "field": "code", "remainingAttempts": 4 }
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-37
Given Ana requested an e-mail change to "ana.lima@example.com" 16 minutes ago and received code "482913"
When  she confirms with email "ana.lima@example.com" and code "482913"
Then  the response is 400 with { "error": "code.expired", "field": "code" }
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-38
Given Ana requested an e-mail change to "ana.lima@example.com", received code "482913", and entered 5 wrong codes
When  she confirms with email "ana.lima@example.com" and code "482913"
Then  the response is 429 with { "error": "code.attempts", "field": "code" }
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-39
Given Ana requested an e-mail change to "nova@example.com" and received code "482913"
When  Bruno confirms an e-mail change with email "nova@example.com" and code "482913"
Then  the response is 400 with { "error": "code.invalid", "field": "code" }
And   Bruno's e-mail is still "bruno@example.com"
```

```gherkin
AC-0011-40
Given Ana requested an e-mail change to "ana.lima@example.com" and received code "482913"
And   10 seconds later she requested a change to "ana.souza@example.com", which was accepted
When  she confirms with email "ana.lima@example.com" and code "482913"
Then  the response is 400 with { "error": "code.invalid", "field": "code" }
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-41
Given Ana requested an e-mail change to "nova@example.com" and received code "482913"
And   another person then registered an account with "nova@example.com"
When  Ana confirms with email "nova@example.com" and code "482913"
Then  the response is 409 with { "error": "email.taken", "field": "email" }
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-42
Given a request with no access token
When  it <action>
Then  the response is 401 with { "error": "token.invalid" }
And   no code e-mail is sent and no e-mail is changed

Examples:
  | action                                                                                 |
  | requests an e-mail change to "ana.lima@example.com" with current password "Senha#2026" |
  | confirms an e-mail change with email "ana.lima@example.com" and code "482913"          |
```

```gherkin
AC-0011-43
Given Ana has sent 5 e-mail change requests with a wrong current password within the lockout window
When  she requests an e-mail change to "ana.lima@example.com" with current password "Senha#2026"
Then  the response is 429 with { "error": "account.locked", "retryAfterMinutes": <n> }, where n is at least 1
And   no code e-mail is sent
```

```gherkin
AC-0011-44
Given Ana requested an e-mail change to "ana.lima@example.com" <origin>
When  the code e-mail arrives at "ana.lima@example.com"
Then  its subject is "<subject>" and it shows the title "<title>", the 6-digit code and the expiry in minutes
And   it does not contain "<registration text>"

Examples:
  | origin                                               | subject                             | title                    | registration text                      |
  | from a pt-BR page, no preferred language             | Confirme seu novo e-mail no Planici | Confirme seu novo e-mail | continuar criando sua conta            |
  | from an en-US page, no preferred language            | Confirm your new email for Planici  | Confirm your new email   | continue creating your Planici account |
  | with no language, no preferred language              | Confirme seu novo e-mail no Planici | Confirme seu novo e-mail | continuar criando sua conta            |
  | from a pt-BR page, with preferred language "en-US"   | Confirm your new email for Planici  | Confirm your new email   | continue creating your Planici account |
```

```gherkin
AC-0011-63
Given Ana requested an e-mail change to "nova@example.com" 30 seconds ago
When  Bruno requests an e-mail change to "nova@example.com" with his correct current password
Then  the response is 429 with { "error": "code.rate-limited" }
And   Ana's code e-mail is the only one sent to "nova@example.com"
```

```gherkin
AC-0011-64
Given <earlier> 30 seconds ago
When  <later>
Then  the response is 202
And   a code e-mail for that later request is sent to "nova@example.com"

Examples:
  | earlier                                                      | later                                                                                  |
  | Ana requested an e-mail change to "nova@example.com"         | someone asks for a registration code for "nova@example.com"                            |
  | someone asked for a registration code for "nova@example.com" | Ana requests an e-mail change to "nova@example.com" with current password "Senha#2026" |
```

```gherkin
AC-0011-65
Given Ana requested an e-mail change to "ana.lima@example.com" 2 minutes ago and received code "482913"
And   her account was then suspended, and her access token has not expired
When  she <action>
Then  the response is 403 with { "error": "account.inactive" }
And   no code e-mail is sent
And   her e-mail is still "ana@example.com"

Examples:
  | action                                                                                   |
  | requests an e-mail change to "ana.souza@example.com" with current password "Senha#2026" |
  | confirms with email "ana.lima@example.com" and code "482913"                             |
```

```gherkin
AC-0011-66
Given Ana's browser reaches the platform from the client address "203.0.113.7"
When  she requests an e-mail change to "ana.lima@example.com" with current password "Senha#2026"
Then  the stored change request for "ana.lima@example.com" holds the address "203.0.113.7"
```

```gherkin
AC-0011-67
Given Ana changed her e-mail to "ana.lima@example.com"
When  a password reset link is requested for "<address>"
Then  <outcome>

Examples:
  | address              | outcome                                                      |
  | ana.lima@example.com | exactly one reset e-mail is sent, to "ana.lima@example.com" |
  | ana@example.com      | no reset e-mail is sent                                      |
```

```gherkin
AC-0011-68
Given Ana is signed in on two devices
And   on the first she changed her e-mail to "ana.lima@example.com"
When  the second device renews its session
Then  the response is 200 with a session for Ana
And   the session's user has email "ana.lima@example.com"
```

```gherkin
AC-0011-69
Given Ana requested an e-mail change to "ana.lima@example.com" and received code "482913"
And   61 seconds later she requested the same change again and received code "731594"
When  she confirms with email "ana.lima@example.com" and code "482913"
Then  the response is 400 with { "error": "code.invalid", "field": "code" }
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-70
Given Ana changed her e-mail to "ana.lima@example.com" by confirming code "482913"
When  she confirms with email "ana.lima@example.com" and code "482913" again
Then  the response is 400 with { "error": "code.invalid", "field": "code" }
And   her e-mail is still "ana.lima@example.com"
```

```gherkin
AC-0011-71
Given Ana
When  she requests an e-mail change to "ana.lima@example.com" with current password "Senha#2026" and language "fr-FR"
Then  the response is 422 with { "error": "locale.invalid", "field": "locale" }
And   no code e-mail is sent
```

### Registration limits (API)

```gherkin
AC-0011-72
Given a person proved the address "nova@example.com" with a registration code
When  they register with that address, a name of 81 characters, surname "Lima", apelido "nova-lima", a valid password and the terms accepted
Then  the response is 422 with { "error": "name.max", "field": "name" }
And   no account with "nova@example.com" exists
```

### Profile page states

```gherkin
AC-0011-45
Given Ana is signed in and her profile has not answered yet
When  she opens "/pt-BR/@me"
Then  "Dados pessoais" shows its title and a placeholder in place of each row's value
And   screen readers are told "Carregando seu perfil…" (profile.loading)
And   no value of Ana's is shown
```

```gherkin
AC-0011-46
Given reading Ana's profile fails with <failure>
When  she opens "/pt-BR/@me"
Then  the page shows "Não foi possível carregar seu perfil." (profile.error) and "Tentar novamente" (profile.retry)
And   choosing "Tentar novamente" requests the profile again

Examples:
  | failure                             |
  | 500                                 |
  | 403 { "error": "account.inactive" } |
```

```gherkin
AC-0011-47
Given Ana's session can no longer be renewed
When  she opens "/pt-BR/@me"
Then  the browser ends on "/pt-BR/login" with "next" set to "/@me"
```

```gherkin
AC-0011-48
Retired in 0.4: the dialog's "Salvar" is not disabled while the values are unchanged (Figma "dados pessoais ·
editar"). The number is not reused.
```

```gherkin
AC-0011-49
Given Ana changed Nome to "Ana Maria" in "Editar dados pessoais" and the save has not answered yet
When  she has chosen "Salvar"
Then  the button shows a spinner and "Salvando" (profile.personal.saving) and is disabled
```

```gherkin
AC-0011-50
Given Ana changed Nome to " Ana Maria " in "Editar dados pessoais"
When  she chooses "Salvar" and the save succeeds
Then  the dialog closes
And   the toast "Dados atualizados." (profile.toast.saved) is shown
And   the Nome row shows "Ana Maria"
```

```gherkin
AC-0011-51
Given Ana cleared Nome in "Editar dados pessoais"
When  she chooses "Salvar"
Then  "Informe seu nome." (validation.name.required) shows under Nome
And   the dialog stays open
And   her stored name is still "Ana"
```

```gherkin
AC-0011-52
Given Ana changed Apelido to "bruno", which Bruno uses, in "Editar dados pessoais"
When  she chooses "Salvar"
Then  "Esse apelido já está em uso." (validation.slug.taken) shows under Apelido
And   the dialog stays open and Apelido still shows "bruno"
```

```gherkin
AC-0011-53
Given Ana changed Nome to "Ana Maria" in "Editar dados pessoais"
When  she chooses "Salvar" and <failure>
Then  the toast with <key> is shown
And   the dialog stays open, Nome still shows "Ana Maria" and "Salvar" is enabled

Examples:
  | failure                        | key                          |
  | the save fails with 500        | validation.unexpected        |
  | the server cannot be reached   | validation.network.unavailable |
```

```gherkin
AC-0011-54
Given Ana's profile has loaded
When  she chooses the E-mail row
Then  the dialog "Trocar e-mail" shows "Seu e-mail atual (ana@example.com) continua valendo até você confirmar o código que vamos mandar para o novo endereço." (profile.email.intro)
And   it shows "Novo e-mail", "Senha atual", "Cancelar" and "Enviar código"
```

```gherkin
AC-0011-55
Given Ana filled "Novo e-mail" with "ana.lima@example.com" and "Senha atual" with "Senha#2026"
When  she chooses "Enviar código" and the request is accepted
Then  the dialog shows "Confirme o novo e-mail" and "Mandamos um código de 6 dígitos para ana.lima@example.com. Ele vale por 15 minutos." (profile.email.codeSent)
And   it shows a 6-box code input, "Voltar" and "Confirmar"
```

```gherkin
AC-0011-56
Given the code for "ana.lima@example.com" was sent 15 seconds ago
When  Ana looks at the code step
Then  it shows "Não recebeu? Você pode pedir outro código em 0:45" (profile.email.resendIn) and no "Enviar outro código"
And   once 60 seconds have passed since the code was sent, it shows "Não recebeu? Enviar outro código"
```

```gherkin
AC-0011-57
Given Ana is on the code step for "ana.lima@example.com"
When  she enters the right code and chooses "Confirmar"
Then  the dialog closes
And   the toast "E-mail trocado. Use o novo e-mail para entrar." (profile.email.changedToast) is shown
And   the E-mail row shows "ana.lima@example.com"
```

```gherkin
AC-0011-58
Given Ana filled "Novo e-mail" with "ana.lima@example.com" and "Senha atual" with "Errada#2026"
When  she chooses "Enviar código"
Then  "Senha incorreta." (profile.validation.passwordWrong) shows under "Senha atual"
And   the browser is still on "/pt-BR/@me" and Ana is still signed in
```

```gherkin
AC-0011-59
Given Carla, who has no password, opens her profile
When  the profile has loaded
Then  the E-mail row shows "carla@example.com" and "Sua conta é gerenciada pela Google. Para trocar o e-mail, saia da conta e crie uma senha em “Esqueci minha senha”." (profile.email.googleOnly)
And   the E-mail row has no arrow, and choosing it opens no dialog
```

```gherkin
AC-0011-60
Given Ana is on the code step for "ana.lima@example.com" and has entered no wrong code yet
When  she enters "000000" and chooses "Confirmar"
Then  "Código incorreto. Você tem mais 4 tentativas." (profile.validation.codeWrong) shows under the code input
And   the E-mail row still shows "ana@example.com"
```

```gherkin
AC-0011-61
Given Ana is on the code step for "ana.lima@example.com"
When  she chooses "Fechar"
Then  the dialog closes and the E-mail row shows "ana@example.com"
And   reading her profile returns email "ana@example.com"
```

```gherkin
AC-0011-62
Given Ana changed her e-mail to "ana.lima@example.com" on her profile
When  she opens her organization "studio-ana" and opens the account menu
Then  the menu's e-mail line shows "ana.lima@example.com"
```

```gherkin
AC-0011-73
Given Ana's profile has loaded
When  no dialog is open
Then  the page has no text input
And   the only datum rows are Nome, Sobrenome, Apelido, E-mail, Telefone, Língua preferida and Conta criada em
```

```gherkin
AC-0011-74
Given Ana's profile has loaded on a viewport <width> wide
When  she opens <dialog>
Then  every label, field and button of the dialog is visible without horizontal scrolling
And   on the 375px viewport the dialog is a bottom sheet with its main button above "Cancelar"

Examples:
  | width  | dialog                |
  | 375px  | Editar dados pessoais |
  | 375px  | Trocar e-mail         |
  | 1280px | Editar dados pessoais |
  | 1280px | Trocar e-mail         |
```

```gherkin
AC-0011-75
Given Ana is on the code step for "nova@example.com"
And   another person then registered an account with "nova@example.com"
When  she enters the right code and chooses "Confirmar"
Then  the toast "Esse e-mail já está em uso." (profile.validation.emailTaken) is shown
And   the code step stays open
And   the E-mail row still shows "ana@example.com"
```

```gherkin
AC-0011-76
Given Ana filled the <step> and its request has not answered yet
When  she has chosen "<button>"
Then  the button shows a spinner and "<copy>" (<key>) and is disabled

Examples:
  | step        | button        | copy        | key                      |
  | e-mail form | Enviar código | Enviando    | profile.email.sending    |
  | code step   | Confirmar     | Confirmando | profile.email.confirming |
```

```gherkin
AC-0011-77
Given Ana is on the <step> showing <values>
When  she chooses "<button>" and <failure>
Then  the toast with <key> is shown
And   the <step> is still open and shows <values>

Examples:
  | step        | values                                                                    | button        | failure                         | key                            |
  | e-mail form | "ana.lima@example.com" in "Novo e-mail" and "Senha#2026" in "Senha atual" | Enviar código | the request fails with 500      | validation.unexpected          |
  | e-mail form | "ana.lima@example.com" in "Novo e-mail" and "Senha#2026" in "Senha atual" | Enviar código | the server cannot be reached    | validation.network.unavailable |
  | code step   | "482913" in "Código"                                                      | Confirmar     | the confirmation fails with 500 | validation.unexpected          |
  | code step   | "482913" in "Código"                                                      | Confirmar     | the server cannot be reached    | validation.network.unavailable |
```

```gherkin
AC-0011-78
Given Ana's account was locked less than a minute ago, after 5 wrong current passwords
And   she filled "Novo e-mail" with "ana.lima@example.com" and "Senha atual" with "Senha#2026"
When  she chooses "Enviar código"
Then  "Muitas tentativas com a senha errada. Tente de novo em 15 minutos." (profile.email.locked) shows inside the dialog, under the fields and above the buttons
And   no toast is shown
And   the form still shows "ana.lima@example.com"
And   Ana is still signed in
```

```gherkin
AC-0011-79
Given Ana is on the code step for "ana.lima@example.com" and 60 seconds have passed since the code was sent
When  she chooses "Enviar outro código"
Then  exactly one new code e-mail is sent to "ana.lima@example.com"
And   the toast "Mandamos um novo código para ana.lima@example.com." (profile.email.resentToast) is shown
And   the line shows "Não recebeu? Você pode pedir outro código em 1:00"
```

### Profile navigation, creation date and preferences

```gherkin
AC-0011-80
Given Ana is signed in on a viewport <width> wide
When  she opens "/pt-BR/@me"
Then  <navigation>
And   no "Segurança e acesso" category is shown

Examples:
  | width  | navigation                                                                                                                 |
  | 1280px | a side bar shows "Voltar ao app", "Perfil", "Conta" (marked) and "Preferências", next to "Dados pessoais"                  |
  | 375px  | the page shows "Perfil", "Seus dados de conta, segurança e preferências.", and the rows "Conta" and "Preferências" only   |
```

```gherkin
AC-0011-81
Given Ana last opened her organization "studio-ana" and is on her profile
When  she follows "Voltar ao app"
Then  the browser is on the page of "studio-ana"
And   on a desktop-width window the profile's header showed "studio-ana" in the organization switcher
```

```gherkin
AC-0011-82
Given Ana's account was created on 2026-12-16 at 08:00, Brasília time, <origin>
When  her profile loads in pt-BR
Then  "Conta criada em" shows "16/12/2026, 08:00" <country line>
And   no IP address is shown on the page
And   the profile response contains no client address

Examples:
  | origin                                                   | country line                    |
  | from a registration the CDN reported as "BR"             | and, below it, "Brasil"         |
  | before this spec, with no country stored                 | and no country line             |
```

```gherkin
AC-0011-83
Given Ana, who never chose a language, theme or time format
When  she reads her profile
Then  the response is 200 with createdAt set and preferences { "language": null, "theme": "system", "timeFormat": "auto" }
```

```gherkin
AC-0011-84
Given Ana's preferences are { "language": null, "theme": "system", "timeFormat": "auto" }
When  she updates her preferences with timeFormat "24h" only
Then  the response is 200 with preferences { "language": null, "theme": "system", "timeFormat": "24h" }
And   reading her profile afterwards returns the same preferences
```

```gherkin
AC-0011-85
Given Ana is on "/pt-BR/@me", which shows "Língua preferida" as "Português (Brasil)"
When  she chooses "English (US)" there
Then  the browser is on "/en-US/@me" and the page shows "Personal details"
And   reading her profile returns preferences.language "en-US"
```

```gherkin
AC-0011-86
Given Ana chose "Escuro" on "Aparência" in one browser
When  she signs in on another browser that has no stored theme and opens any page of her organization
Then  the app is shown in the dark theme
And   "Aparência" in that browser shows the check on "Escuro"
```

```gherkin
AC-0011-87
Given Ana is signed in and her theme is "Sistema"
When  she chooses "Claro" under "Tema" in the account menu
Then  reading her profile returns preferences.theme "light"
And   "Aparência" shows the check on "Claro"
```

```gherkin
AC-0011-88
Given Ana's time format is "Automático"
When  she chooses "24 horas" on "Formato de hora"
Then  the check moves to "24 horas"
And   the toast "Formato de hora salvo." (profile.timeFormat.savedToast) is shown
And   reading her profile returns preferences.timeFormat "24h"
```

```gherkin
AC-0011-89
Given Ana
When  she updates her preferences with <field> set to "<value>"
Then  the response is 422 with { "error": "<key>", "field": "<field>" }
And   her preferences are unchanged

Examples:
  | field      | value | key                |
  | language   | fr-FR | language.invalid   |
  | theme      | blue  | theme.invalid      |
  | timeFormat | 36h   | timeFormat.invalid |
```

```gherkin
AC-0011-90
Given Ana
When  she updates her preferences with no field
Then  the response is 422 with { "error": "preferences.required" }
```

```gherkin
AC-0011-91
Given <who>
When  it updates the preferences with theme "dark"
Then  the response is <status> with { "error": "<key>" }
And   no preference is changed

Examples:
  | who                                                          | status | key              |
  | a request with no access token                               | 401    | token.invalid    |
  | Ana, suspended, with a token that has not expired            | 403    | account.inactive |
```

```gherkin
AC-0011-92
Given storing Ana's time format fails with 500
When  she chooses "12 horas" on "Formato de hora"
Then  the check stays on the previous choice
And   the toast with validation.unexpected is shown
```

```gherkin
AC-0011-93
Given Ana is on the code step for "ana.lima@example.com" after typing "Senha#2026" as her current password
When  she chooses "Voltar"
Then  the dialog shows "Trocar e-mail" with "ana.lima@example.com" in "Novo e-mail"
And   the code already sent is still accepted until it expires or is replaced
```

```gherkin
AC-0011-94
Given Ana is on the code step for "ana.lima@example.com" and has entered 3 wrong codes
When  she enters "000000" again and chooses "Confirmar"
Then  "Código incorreto. Você tem mais 1 tentativa." (profile.validation.codeWrong) shows under the code input
```

```gherkin
AC-0011-95
Given Ana is on the code step for "ana.lima@example.com" and the code was sent 16 minutes ago
When  she enters it and chooses "Confirmar"
Then  "Esse código expirou. Peça outro." (profile.validation.codeExpired) shows under the code input
And   the line shows "Não recebeu? Enviar outro código"
```

```gherkin
AC-0011-96
Given Ana has an appointment at 14:30 and her time format is "<format>"
When  she opens the Agenda in <language>
Then  the appointment shows the time "<shown>"

Examples:
  | format     | language | shown   |
  | Automático | pt-BR    | 14:30   |
  | Automático | en-US    | 2:30 PM |
  | 24 horas   | en-US    | 14:30   |
  | 12 horas   | pt-BR    | 2:30 PM |
```

```gherkin
AC-0011-97
Given Ana is on the code step for "ana.lima@example.com", has entered 4 wrong codes, and the code was sent 2 minutes ago
When  she enters "000000" again and chooses "Confirmar"
Then  "Muitas tentativas. Peça um novo código." (validation.code.attempts) shows under the code input
And   the line shows "Não recebeu? Enviar outro código"
And   the E-mail row still shows "ana@example.com"
```

```gherkin
AC-0011-98
Given Ana requested an e-mail change to "ana.lima@example.com", received code "482913", and entered 4 wrong codes
When  she confirms with email "ana.lima@example.com" and code "000000"
Then  the response is 429 with { "error": "code.attempts", "field": "code" } and no remainingAttempts
And   her e-mail is still "ana@example.com"
```

```gherkin
AC-0011-99
Given reading Ana's profile fails with 500
When  she opens "/pt-BR/@me/preferences/<page>"
Then  the page shows "Não foi possível carregar seu perfil." (profile.error) and "Tentar novamente" (profile.retry) in place of the rows
And   choosing "Tentar novamente" requests the profile again

Examples:
  | page        |
  | appearance  |
  | time-format |
```

```gherkin
AC-0011-100
Given Ana is signed in and her profile has not answered yet
When  she opens "/pt-BR/@me/preferences"
Then  the page shows "Preferências" and a placeholder in place of each row
And   screen readers are told "Carregando seu perfil…" (profile.loading)
```

```gherkin
AC-0011-101
Given Ana's <setting> is "<current>" and storing a preference fails with 500
When  she chooses "<choice>" on "<page>"
Then  the check stays on "<current>"
And   the toast with validation.unexpected is shown
And   reading her profile still returns the previous value

Examples:
  | setting  | current            | choice       | page             |
  | language | Português (Brasil) | English (US) | Língua preferida |
  | theme    | Sistema            | Escuro       | Aparência        |
```

```gherkin
AC-0011-102
Given Ana is on "Trocar e-mail" with "Senha atual" filled with "Senha#2026"
When  she leaves "Novo e-mail" empty and chooses "Enviar código"
Then  the message of validation.email.required shows under "Novo e-mail"
And   no request is sent
```

```gherkin
AC-0011-103
Given Ana is on the code step for "ana.lima@example.com"
When  she enters <code> and chooses "Confirmar"
Then  the message of <key> shows under the code input
And   no request is sent

Examples:
  | code       | key                    |
  | nothing    | validation.code.required |
  | "482"      | validation.code.length   |
```

```gherkin
AC-0011-104
Given Ana's code for "ana.lima@example.com" was sent 20 seconds ago and she chose "Voltar"
When  she chooses "Enviar código" again with "ana.lima@example.com" and "Senha#2026"
Then  the toast with validation.code.rate-limited is shown
And   "Trocar e-mail" stays open with "ana.lima@example.com" in "Novo e-mail"
And   no second code e-mail is sent
```

```gherkin
AC-0011-105
Given Ana has no phone
When  she updates her phone with "+55 11 91234-5678"
Then  the response is 200 with phone "+5511912345678"
And   reading her profile afterwards returns the same phone
```

```gherkin
AC-0011-106
Given Ana's phone is "+5511912345678"
When  she updates her phone with null
Then  the response is 200 with phone null
```

```gherkin
AC-0011-107
Given Ana
When  she updates her phone with "<value>"
Then  the response is 422 with { "error": "phone.invalid", "field": "phone" }
And   her phone is unchanged

Examples:
  | value                  |
  | +55 11 1234            |
  | 11 91234-5678          |
  | +1 202 555 01234567890 |
```

```gherkin
AC-0011-108
Given Ana has no phone
When  she opens "Telefone", keeps "País" as "Brasil (+55)", types "11 91234-5678" in "Número" and chooses "Salvar"
Then  the dialog closes
And   the toast "Telefone salvo." (profile.phone.savedToast) is shown
And   the Telefone row shows "+55 11 91234-5678"
```

```gherkin
AC-0011-109
Given Ana's phone is "+5511912345678"
When  she opens "Telefone" and chooses "Remover telefone"
Then  the toast "Telefone removido." (profile.phone.removedToast) is shown
And   the Telefone row shows "Não informado" (profile.phone.empty)
```

```gherkin
AC-0011-110
Given Ana opened "Telefone" with "País" "Brasil (+55)"
When  she types "1234" in "Número" and chooses "Salvar"
Then  "Informe um telefone válido para o país escolhido." (profile.validation.phoneInvalid) shows under "Número"
And   no request is sent
```

```gherkin
AC-0011-111
Given Ana's phone is "+5511912345678" and Bruno belongs to Ana's organization "studio-ana"
When  Bruno reads his own profile and the pages of "studio-ana"
Then  Ana's phone appears in none of the responses
```

```gherkin
AC-0011-112
Given Ana's preferred language is <preferred>
When  she confirms an e-mail change from "ana@example.com" to "ana.lima@example.com" on 2026-12-19
Then  exactly one notice e-mail is sent to "ana@example.com" with subject "<subject>"
And   it shows the new address as "a***@example.com"
And   it does not show "ana.lima@example.com"

Examples:
  | preferred | subject                                   |
  | unset     | O e-mail da sua conta Planici foi trocado |
  | "en-US"   | Your Planici account email was changed    |
```

```gherkin
AC-0011-113
Given Ana requested an e-mail change to "ana.lima@example.com" and received code "482913"
When  she confirms with email "ana.lima@example.com" and code "000000"
Then  no notice e-mail is sent to "ana@example.com"
```

```gherkin
AC-0011-114
Given Ana is signed in and her preferred language is <preferred>
When  the browser opens "<address>"
Then  the browser ends on "<landing>"

Examples:
  | preferred | address           | landing      |
  | unset     | /pt-BR            | /pt-BR/orgs  |
  | unset     | /pt-BR/login      | /pt-BR/orgs  |
  | unset     | /en-US/register   | /en-US/orgs  |
  | "en-US"   | /pt-BR/login      | /en-US/orgs  |
```

```gherkin
AC-0011-115
Given Ana's preferred language is "en-US" and she is signed out
When  she signs in on "/pt-BR/login" with "ana@example.com" and "Senha#2026", <next>
Then  the browser ends on "<landing>"

Examples:
  | next                       | landing          |
  | with no "next"             | /en-US/orgs      |
  | with "next" set to "/@me"  | /en-US/@me       |
```

```gherkin
AC-0011-116
Given Ana's preferred language is "en-US"
When  a password reset link is requested for "ana@example.com" from a pt-BR page
Then  the reset e-mail sent to "ana@example.com" is in en-US
```

```gherkin
AC-0011-117
Given a person registers an account with a request <cdn>
When  they read their profile after registration
Then  createdCountry is <country>

Examples:
  | cdn                                                         | country |
  | that the CDN reported as "PT", through the platform's hop  | "PT"    |
  | with no CDN country                                         | null    |
  | stating country "PT" without passing the platform's hop     | null    |
```

## 11. Implementation plan

Written by `/plan` on 2026-12-19 against spec version 1.1, revised after the plan review (spec version 1.2). Approved by the owner, 2026-12-19 (spec version 1.3).

### Scope

```scope
packages/schemas/src/common.ts
packages/schemas/src/auth/*
packages/schemas/src/index.ts
packages/i18n/messages/*
packages/transactional/emails/EmailChangeCodeEmail.tsx
packages/transactional/emails/EmailChangedNoticeEmail.tsx
packages/transactional/emails/PasswordResetEmail.tsx
packages/transactional/src/*
packages/transactional/tests/*
apps/api/src/database/schema/users.ts
apps/api/src/database/schema/email-change-requests.ts
apps/api/src/database/schema/index.ts
apps/api/drizzle/0011_*.sql
apps/api/drizzle/meta/*
apps/api/src/modules/auth/*
apps/api/src/modules/mail/template/auth.template.ts
apps/api/src/shared/errors/domain.error.ts
apps/api/src/shared/http/domain-exception.filter.ts
apps/api/src/shared/http/trusted-callers.ts
apps/api/src/shared/http/trusted-callers.spec.ts
apps/api/src/config/env.schema.ts
apps/api/test/e2e/profile*
apps/api/test/e2e/password-recovery.e2e-spec.ts
apps/api/test/setup/*
apps/web/src/proxy.ts
apps/web/src/app/?lang?/?private?/%40me/*
apps/web/src/app/?lang?/?private?/me/*
apps/web/src/app/?lang?/?private?/layout.tsx
apps/web/src/app/?lang?/?private?/orgs/_components/org-switcher.tsx
apps/web/src/app/?lang?/?private?/orgs/_components/header.tsx
apps/web/src/app/?lang?/?private?/orgs/_components/shell.tsx
apps/web/src/app/?lang?/?private?/orgs/?tenant?/tenant-gate.tsx
apps/web/src/app/?lang?/?private?/orgs/_components/account-menu.tsx
apps/web/src/app/?lang?/?auth?/login/_components/login-form.tsx
apps/web/src/app/?lang?/?auth?/register/*
apps/web/src/app/api/_lib/http.ts
apps/web/src/app/api/_lib/client-address.ts
apps/web/src/app/api/_lib/session.ts
apps/web/src/app/api/auth/me/*
apps/web/src/app/api/auth/session/route.ts
apps/web/src/app/api/auth/register/route.ts
apps/web/src/app/api/auth/password/forgot/route.ts
apps/web/src/lib/api/me.ts
apps/web/src/lib/api/profile.ts
apps/web/src/lib/api/login.ts
apps/web/src/lib/profile/*
apps/web/src/lib/agenda/time-format.ts
apps/web/src/components/consent/theme-consent-sync.tsx
apps/web/tests/profile-*
apps/web/tests/bff-profile-routes.test.ts
apps/web/tests/bff-client-address.test.ts
apps/web/tests/account-menu.test.tsx
apps/web/tests/not-found-page.test.tsx
apps/web/tests/login-landing.test.tsx
apps/web/tests/agenda-view.test.tsx
apps/web/tests/agenda-harness.tsx
apps/web/tests/org-menu.test.tsx
apps/web/tests/shell-header.test.tsx
apps/web/tests/bff-auth-routes.test.ts
apps/web/tests/auth-session-route.test.ts
apps/web/tests/not-found-proxy.test.ts
apps/web/tests/proxy.test.ts
apps/web/tests/stubs/*
docs/architecture/api-convention.md
docs/schema.dbml
docs/specs/SPEC-0011-perfil-do-profissional.md
```

`?lang?`, `?private?`, `?auth?` and `?tenant?` match the folders `[lang]`, `(private)`, `(auth)` and `[tenant]`: in
the lock's glob a bracket is a character class, as in SPEC-0012 and SPEC-0013.

Outside the lock, owner actions before `/implement` (repository rules forbid agents from editing `package.json` and
the lockfile):

```bash
pnpm --filter @planici/schemas add libphonenumber-js
```

The version bumps of SPEC-0008 (R5), SPEC-0012 (R11) and SPEC-0014 (time format), the SPEC-0013 privacy text and
the RFC §2.7 and §6.2 edits listed in §9 are follow-ups, not part of this lock.

### Contracts (`packages/schemas`, skill `api-contract`)

New file `src/auth/profile.ts`, exported from `src/auth/index.ts`:

- `NameSchema`, `SurnameSchema`, `SlugSchema` with the R4 rules and maximums 80, 80 and 48 (`name.max`, `surname.max`,
  `slug.max`). `CreateUser` in `register.ts` reuses them, so registration refuses the same values (AC-0011-72).
- `PreferencesSchema`: `language` (`LocaleSchema` or null), `theme` (`system | light | dark`), `timeFormat`
  (`auto | 24h | 12h`), with the R15 defaults applied by `toPreferences(raw)` so a stored `{}` reads as
  `{ language: null, theme: "system", timeFormat: "auto" }`.
- `ProfileSchema` = `AuthUserSchema` + `hasPassword`, `createdAt` (ISO date-time), `preferences`, `phone` (E.164
  string or null), `createdCountry` (two capital letters or null). `MeResponseSchema` becomes `ProfileSchema`, and
  `SessionResponseSchema.user` becomes `ProfileSchema` too (§7 as amended in 1.2); `AuthUserSchema` stays exported
  as the reduced shape for callers that need only it.
- Requests: `UpdateProfileSchema` (`name`, `surname`, `slug`), `UpdatePreferencesSchema` (each field optional, at
  least one: `preferences.required`; values `language.invalid`, `theme.invalid`, `timeFormat.invalid`),
  `UpdatePhoneSchema` (`phone`: string or null; null or blank removes; otherwise parsed with `libphonenumber-js`
  `parsePhoneNumberWithError(value)` and `isValid()`, output `number` in E.164, anything else `phone.invalid`;
  optional `country`, a supported ISO code: when sent, the parsed number's country must equal it, else `phone.invalid`),
  `RequestEmailChangeSchema` (`email`: `EmailSchema`; `currentPassword`: `currentPassword.required`; optional
  `locale`), `ConfirmEmailChangeSchema` (`email`, `code`: `CodeSchema`).
- `src/auth/phone.ts` wraps `libphonenumber-js` and is the only importer of it: `PhoneNumberSchema`,
  `formatPhoneAsYouType(country, value)`, `phoneCountries()` (ISO code and dialing code) and `defaultPhoneCountry`
  (`BR`). The web app imports these from `@planici/schemas`, so `libphonenumber-js` is a dependency of the schemas
  package only (pnpm does not let `apps/web` import a package it does not declare).
- `PhoneNumberSchema` is new and international. The client phone's Brazil-only `PhoneValueSchema` in
  `records/values.ts` is untouched.
- `errors.ts`: add `name.max`, `surname.max`, `slug.max`, `currentPassword.required`, `currentPassword.invalid`,
  `email.unchanged`, `preferences.required`, `language.invalid`, `theme.invalid`, `timeFormat.invalid`,
  `phone.invalid`. `ApiErrorBody` gains the optional `remainingAttempts` and `retryAfterMinutes` (numbers).
- Breaking: no. Every added response field is new; the request schemas are new. Consumers: `apps/api` (auth module)
  and `apps/web` (BFF routes, profile pages, account menu, Agenda).
- `docs/architecture/api-convention.md`: the error body section allows documented extra fields on specific keys and
  lists the two above (§9 Q30).

### Persistence (skill `drizzle-migration`)

- `users`: add `phone text null` and `created_country text null` with a check `created_country ~ '^[A-Z]{2}$'`.
  `preferences jsonb not null default '{}'` already exists and stores `{ language?, theme?, timeFormat? }`; no change
  to the column.
- New table `email_change_requests`: `id uuid pk`, `user_id uuid not null references users(id) on delete cascade`,
  `new_email text not null`, `code_hash text not null`, `attempts integer not null default 0`, `expires_at
  timestamptz not null`, `consumed_at timestamptz null`, `request_ip text null`, `created_at timestamptz not null
  default now()`. Indexes: `idx_email_change_requests_user_id`, `idx_email_change_requests_new_email` (the R8 wait is
  per address, across accounts, AC-0011-63), `idx_email_change_requests_expires_at`. Not tenant-scoped: account
  data (§5), every query filters by `user_id` from the token.
- Migration `0011_profile.sql` generated with `drizzle-kit generate` (never hand-edited meta). Additive only; no
  backfill: old accounts keep `phone` and `created_country` null (R16 shows the date only).
- Rollback (drop the table and both columns) loses stored phones, creation countries and pending e-mail change codes.
  E-mail changes already confirmed stay, since they live in `users.email`. `docs/schema.dbml` is aligned in the same
  step (§9 Q13): name, surname, slug, verification and password times, `preferences` keys, `phone`,
  `created_country`, the new table.

### API (`apps/api`, skill `cqrs-command`)

All under the auth controller root (`/v1/auth`), `JwtAccessGuard`, user id from the token only (R2); no tenant guard,
`X-Tenant-Id` ignored (R1, AC-0011-23). Suspended or deleted accounts answer 403 `account.inactive`
(`assertCanAuthenticate`), a missing user 401 `token.invalid`.

| Method and path | Slice | Success | Errors | ACs |
| --- | --- | --- | --- | --- |
| `GET /auth/me` | query `get-current-user` (changed: returns `User.toProfile()`) | 200 Profile | 401, 403 | 10, 83, 82, 111, 117 |
| `PATCH /auth/me` | command `update-profile` | 200 Profile | 422, 409 `slug.taken`, 401, 403 | 11–23 |
| `PATCH /auth/me/preferences` | command `update-preferences` (jsonb merge of the fields sent) | 200 Profile | 422, 401, 403 | 83, 84, 89–91 |
| `PATCH /auth/me/phone` | command `update-phone` | 200 Profile | 422 `phone.invalid`, 401, 403 | 105–107, 111 |
| `POST /auth/me/email/code` | command `request-email-change` | 202 | 422, 409, 400, 429, 401, 403 | 24, 29–35, 42–44, 63–66, 71 |
| `POST /auth/me/email` | command `confirm-email-change` | 200 Profile | 422, 400, 409, 429, 401, 403 | 25–28, 36–41, 67–70, 98, 112, 113 |

- `request-email-change`, in order: account has a password (`account.no-password`, 409) → per-account lockout read
  from `login_attempts` (429 `account.locked` with `retryAfterMinutes` = ceil of the minutes left) → password check;
  a wrong one calls `registerFailure` and answers 400 `currentPassword.invalid` (or 429 when that failure locks) →
  `email.unchanged` → `email.taken` → R8 wait on the latest request for that address (`EMAIL_CODE_RESEND_SECONDS`,
  separate table, so registration's wait is separate, §9 Q18) → store the hashed code, consuming the account's
  earlier open requests (AC-0011-69) → publish `EmailChangeCodeRequestedEvent` with the language: preferred, else
  `locale`, else pt-BR (R13).
- `confirm-email-change`: the account's newest open request for that address; none, consumed or replaced → 400
  `code.invalid` without `remainingAttempts`; expired → `code.expired`; attempts at `EMAIL_CODE_MAX_ATTEMPTS` → 429
  `code.attempts`; wrong → increment and answer `code.invalid` with `remainingAttempts` = max − attempts, or 429 on
  the 5th. Right → in one transaction: `email.taken` check, `users.email` set, `email_verified_at` set, request
  consumed, `login_attempts` row of the old address cleared; then publish `EmailChangedEvent` (notice, R19). No
  session is revoked (AC-0011-68).
- `DomainError` gains an optional `extra` record. `InvalidCodeError` and `AccountLockedError` take it;
  `domain-exception.filter.ts` spreads it into the body after `error` and `field`. Registration and sign-in errors
  never set it, so their bodies are unchanged.
- E-mails: `SendEmailChangeCodeHandler` and `SendEmailChangedNoticeHandler` with new templates in
  `packages/transactional` (`EmailChangeCodeEmail`, `EmailChangedNoticeEmail`; masking `a***@domain` done in the
  handler). Failures are logged by account id only, as SPEC-0012 R12 does.
- Preferred language for the password reset (AC-0011-116): `RequestPasswordResetHandler` passes
  `user.preferences.language ?? command.locale` to the event.
- Creation country (R16, AC-0011-117): the web app forwards `X-Client-Country` (below). The API reads it in
  `request-context.ts` only when the connection comes from a trusted caller: `trusted-callers.ts` exports the
  compiled `proxy-addr` trust function used for `trust proxy`, and `countryOf(request)` applies it to the socket
  address. Valid values are two capital letters other than `XX` and `T1`; anything else is null.
  `RegisterUserCommand.context` gains `country`, stored in `created_country`.
- `User` entity gains `preferences`, `phone`, `createdAt`, `createdCountry`; `toProfile()` is new and
  `SessionFactory.respond` uses it, so sign-in, registration and renewal return the Profile (§7). `toPublic()` is
  removed once nothing calls it. Repository port gains `updateProfile`, `updatePreferences`, `updatePhone`,
  `confirmEmailChange` (transactional); new port and adapter `EmailChangeRepository`.

### Web (`apps/web`, skill `figma-to-component`)

- Routes. The page folder moves from `(private)/%40me` to `(private)/me`, with `page.tsx` (Dados pessoais, the Conta
  category on desktop, the category list on phones), `account/page.tsx`, `preferences/page.tsx`,
  `preferences/appearance/page.tsx`, `preferences/time-format/page.tsx`, a `layout.tsx` with the profile navigation
  (desktop side bar with "Voltar ao app", Perfil, Conta, Preferências; app header with the organization switcher on
  desktop only) and `_components/`. `proxy.ts` rewrites `/{L}/@me` and `/{L}/@me/...` to `/{L}/me...`; a direct
  `/{L}/me...` or `/{L}/%40me` request is rewritten to a path no page matches, so `[...rest]` shows the not-found
  page (AC-0011-07). `/@me` stays in the protected prefixes (AC-0011-05, -47).
- Landing (R20). `REDIRECT_WHEN_AUTHENTICATED` becomes `/orgs`. The proxy reads the preferred language from a
  `lang` cookie and redirects signed-in visits to `/{L}/orgs`, L = that cookie or the address language
  (AC-0011-114). Owner decision (2026-12-19, plan review): the cookie is strictly necessary and needs no consent; it
  is written only alongside a session (httpOnly, `SameSite=Lax`, the refresh cookie's lifetime) and deleted at
  sign-out. `sessionResponse` in `_lib/session.ts` writes it from `user.preferences.language` on sign-in,
  registration and renewal; the profile BFF routes write it from every Profile they return. When the language is
  null the cookie is deleted, so the address language applies (R15). No second upstream call: the session `user`
  is already the Profile (§7). `login-form.tsx` puts the returned `user` in the profile store and pushes `next` (or
  `/orgs`) under L (AC-0011-06, -115).
- Profile store. A new `(private)/layout.tsx` (client boundary inside the existing server layout chain) mounts
  `ProfileProvider` from `lib/profile/`, above both `orgs/` and `me/`, so the account menu, the Agenda and the
  profile pages share one copy (AC-0011-62, -86, -87, -96). It starts from the Profile the sign-in put in the store;
  on a fresh page load it reads `GET /api/auth/me` once. `agenda-harness.tsx` wraps the Agenda in a
  `ProfileProvider` seeded with a test Profile, so `agenda-view.test.tsx` can set the time format.
- Profile header and "Voltar ao app" (AC-0011-09, -81). The last organization opened is the existing active
  organization (`GET /api/tenants/active`, `getActiveTenant()`). `tenant-gate.tsx` exports its context as
  `ActiveTenantContext` plus `useOptionalActiveTenant()` (null outside the gate); `OrgSwitcher` uses the optional
  hook and falls back to the profile layout's value. `me/layout.tsx` reads the active organization once, provides
  it, renders `Header` (desktop only) and points "Voltar ao app" at `/orgs/{tenant}`, or `/orgs` when there is none.
  `shell.tsx` and `header.tsx` change only to accept being rendered outside `TenantGate`.
- BFF routes (all through `route()`): `GET/PATCH /api/auth/me`, `PATCH /api/auth/me/preferences`,
  `PATCH /api/auth/me/phone`, `POST /api/auth/me/email/code` (adds the page `locale`), `POST /api/auth/me/email`.
  `http.ts` `ErrorBodySchema` keeps `remainingAttempts` and `retryAfterMinutes`. `register/route.ts` forwards
  `X-Client-Country` from `resolveClientCountry(headers)` in `client-address.ts`: `cf-ipcountry` only when the hop
  checks that already decide `cf-connecting-ip` pass (SPEC-0009 R2); never from the browser's own header.
- Profile data: `lib/profile/` holds a client provider and hook (`useProfile`) that loads `GET /api/auth/me` once
  per private layout, exposes `update*` calls and keeps the account menu e-mail, theme and time format in step
  (AC-0011-62). Theme: when the profile loads, its `theme` is applied with `next-themes` `setTheme`; the account menu
  and "Aparência" write both (AC-0011-86, -87). `theme-consent-sync.tsx` keeps SPEC-0008's browser-only storage when
  signed out. `useTimeFormat()` reads `preferences.timeFormat` and falls back to `defaultHour12(locale)` for
  `auto` (AC-0011-96).
- Components (`me/_components/`): `ProfileNav`, `PersonalDataRows`, `EditPersonalDataDialog`,
  `ChangeEmailDialog` (steps "Trocar e-mail" and "Confirme o novo e-mail", countdown, attempts, locked message),
  `PhoneDialog` (country select with name and dialing code from `phoneCountries()`, display formatted with
  `formatPhoneAsYouType`, client check with `PhoneNumberSchema`, all from `@planici/schemas`), `PreferenceOptions` (radio list with save-in-place and rollback).
  Dialogs use the shared `Dialog`, bottom sheet on phones. Country names come from `Intl.DisplayNames` in the
  interface language; no list is hand-written.
- States and keys: every row of §8, with the keys listed there, added to `packages/i18n/messages/pt-BR.json` and
  `en-US.json` (`profile.*`, `emails.email-change-code.*`, `emails.email-changed-notice.*`, the new
  `validation.*` keys for §6's new error keys).

### Tests

Unit tests per handler (`*.handler.spec.ts` next to each new command) cover ordering and the extra error fields;
`trusted-callers.spec.ts` covers the exported trust function; `packages/transactional/tests/account-emails.test.ts`
renders both new e-mails in both languages. The ACs map as follows (48 is retired):

| AC | Test file | Test name |
| --- | --- | --- |
| AC-0011-01 | `apps/web/tests/account-menu.test.tsx` | `AC-0011-01 opens the profile from the menu` |
| AC-0011-02 | `apps/web/tests/profile-proxy.test.ts` | `AC-0011-02 /@me reaches the profile page` |
| AC-0011-03 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-03 en-US labels` |
| AC-0011-04 | `apps/web/tests/not-found-page.test.tsx` | `AC-0011-04 Ir ao perfil goes to /@me` |
| AC-0011-05 | `apps/web/tests/profile-proxy.test.ts` | `AC-0011-05 signed-out visit to every profile address goes to sign-in with next` |
| AC-0011-06 | `apps/web/tests/login-landing.test.tsx` | `AC-0011-06 returns to next=/@me after sign-in` |
| AC-0011-07 | `apps/web/tests/profile-proxy.test.ts` | `AC-0011-07 /%40me shows the not-found page` |
| AC-0011-08 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-08 profile without an organization` |
| AC-0011-09 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-09 Voltar ao app without an organization goes to /orgs` |
| AC-0011-10 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-10 reads the own profile with hasPassword` |
| AC-0011-11 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-11 updates name, surname and apelido` |
| AC-0011-12 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-12 trims name and surname` |
| AC-0011-13 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-13 name.required` |
| AC-0011-14 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-14 surname.required` |
| AC-0011-15 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-15 slug.required` |
| AC-0011-16 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-16 slug.pattern` |
| AC-0011-17 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-17 max lengths` |
| AC-0011-18 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-18 slug.taken` |
| AC-0011-19 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-19 keeps the own apelido` |
| AC-0011-20 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-20 ignores ids in the body` |
| AC-0011-21 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-21 token.invalid on every profile action` |
| AC-0011-22 | `apps/api/src/modules/auth/commands/update-profile/update-profile.handler.spec.ts` | `AC-0011-22 account.inactive on update, nothing written` |
| AC-0011-23 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-23 ignores an organization header` |
| AC-0011-24 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-24 request answers 202 and sends one code e-mail` |
| AC-0011-25 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-25 confirm changes the e-mail` |
| AC-0011-26 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-26 new address signs in` |
| AC-0011-27 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-27 old address no longer signs in` |
| AC-0011-28 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-28 linked Google keeps signing in` |
| AC-0011-29 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-29 currentPassword.invalid counts toward the lockout` |
| AC-0011-30 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-30 currentPassword.required` |
| AC-0011-31 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-31 account.no-password` |
| AC-0011-32 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-32 email.taken on request` |
| AC-0011-33 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-33 email.unchanged` |
| AC-0011-34 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-34 email.invalid` |
| AC-0011-35 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-35 code.rate-limited within the wait` |
| AC-0011-36 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-36 code.invalid with remainingAttempts` |
| AC-0011-37 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-37 code.expired` |
| AC-0011-38 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-38 code.attempts after five wrong codes` |
| AC-0011-39 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-39 another account's code is code.invalid` |
| AC-0011-40 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-40 replaced code is code.invalid` |
| AC-0011-41 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-41 email.taken on confirm` |
| AC-0011-42 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-42 token.invalid on request and confirm` |
| AC-0011-43 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-43 account.locked with retryAfterMinutes` |
| AC-0011-44 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-44 code e-mail language` |
| AC-0011-45 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-45 loading placeholders` |
| AC-0011-46 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-46 load error` |
| AC-0011-47 | `apps/web/tests/profile-proxy.test.ts` | `AC-0011-47 signed-out /@me goes to sign-in` |
| AC-0011-49 | `apps/web/tests/profile-dialogs.test.tsx` | `AC-0011-49 saving state` |
| AC-0011-50 | `apps/web/tests/profile-dialogs.test.tsx` | `AC-0011-50 saved: dialog closes, toast, rows updated` |
| AC-0011-51 | `apps/web/tests/profile-dialogs.test.tsx` | `AC-0011-51 name.required under Nome` |
| AC-0011-52 | `apps/web/tests/profile-dialogs.test.tsx` | `AC-0011-52 slug.taken under Apelido` |
| AC-0011-53 | `apps/web/tests/profile-dialogs.test.tsx` | `AC-0011-53 save failure toasts` |
| AC-0011-54 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-54 Trocar e-mail opens with the current address` |
| AC-0011-55 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-55 code step after Enviar código` |
| AC-0011-56 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-56 countdown` |
| AC-0011-57 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-57 confirm closes and updates the row` |
| AC-0011-58 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-58 wrong password under Senha atual` |
| AC-0011-59 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-59 Google-only E-mail row` |
| AC-0011-60 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-60 wrong code with 4 attempts left` |
| AC-0011-61 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-61 Fechar keeps the e-mail` |
| AC-0011-62 | `apps/web/tests/account-menu.test.tsx` | `AC-0011-62 menu e-mail after an e-mail change` |
| AC-0011-63 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-63 wait is per address across accounts` |
| AC-0011-64 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-64 new request after the wait` |
| AC-0011-65 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-65 account.inactive on request and confirm` |
| AC-0011-66 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-66 stores the client address` |
| AC-0011-67 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-67 password reset after the change` |
| AC-0011-68 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-68 other sessions keep renewing` |
| AC-0011-69 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-69 code dies with a newer request` |
| AC-0011-70 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-70 code is single use` |
| AC-0011-71 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-71 locale.invalid` |
| AC-0011-72 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-72 registration refuses name over 80` |
| AC-0011-73 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-73 rows only, no text input` |
| AC-0011-74 | `apps/web/src/app/?lang?/?private?/me/_components/profile.stories.tsx` | `AC-0011-74 dialogs fit narrow and wide viewports` |
| AC-0011-75 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-75 email.taken toast on confirm` |
| AC-0011-76 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-76 busy buttons` |
| AC-0011-77 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-77 failure toasts` |
| AC-0011-78 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-78 locked message with minutes` |
| AC-0011-79 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-79 Enviar outro código sends one new code` |
| AC-0011-80 | `apps/web/src/app/?lang?/?private?/me/_components/profile.stories.tsx` | `AC-0011-80 navigation at 1280px and 375px` |
| AC-0011-81 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-81 Voltar ao app goes to the last organization` |
| AC-0011-82 | `apps/web/tests/profile-page.test.tsx` | `AC-0011-82 creation date and country` |
| AC-0011-83 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-83 createdAt and default preferences` |
| AC-0011-84 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-84 partial preferences update` |
| AC-0011-85 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-85 language switches the address` |
| AC-0011-86 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-86 account theme applies on a new browser` |
| AC-0011-87 | `apps/web/tests/account-menu.test.tsx` | `AC-0011-87 menu theme is stored in the account` |
| AC-0011-88 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-88 time format 24 horas` |
| AC-0011-89 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-89 preference value errors` |
| AC-0011-90 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-90 preferences.required` |
| AC-0011-91 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-91 preferences 401 and 403` |
| AC-0011-92 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-92 time format save failure keeps the check` |
| AC-0011-93 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-93 Voltar keeps the values` |
| AC-0011-94 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-94 1 attempt left` |
| AC-0011-95 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-95 expired code message` |
| AC-0011-96 | `apps/web/tests/agenda-view.test.tsx` | `AC-0011-96 uses the account time format` |
| AC-0011-97 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-97 out of attempts` |
| AC-0011-98 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-98 fifth wrong code has no remainingAttempts` |
| AC-0011-99 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-99 preference page load error` |
| AC-0011-100 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-100 preferences loading placeholders` |
| AC-0011-101 | `apps/web/tests/profile-preferences.test.tsx` | `AC-0011-101 save failure keeps the current choice` |
| AC-0011-102 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-102 email.required under Novo e-mail` |
| AC-0011-103 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-103 code format messages` |
| AC-0011-104 | `apps/web/tests/profile-email-change.test.tsx` | `AC-0011-104 code.rate-limited toast` |
| AC-0011-105 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-105 sets the phone in E.164` |
| AC-0011-106 | `apps/api/src/modules/auth/commands/update-phone/update-phone.handler.spec.ts` | `AC-0011-106 removes the phone` |
| AC-0011-107 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-107 phone.invalid` |
| AC-0011-108 | `apps/web/tests/profile-phone.test.tsx` | `AC-0011-108 saves the phone` |
| AC-0011-109 | `apps/web/tests/profile-phone.test.tsx` | `AC-0011-109 removes the phone` |
| AC-0011-110 | `apps/web/tests/profile-phone.test.tsx` | `AC-0011-110 invalid number sends nothing` |
| AC-0011-111 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-111 phone is visible only to the account` |
| AC-0011-112 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-112 notice to the old address in the preferred language` |
| AC-0011-113 | `apps/api/test/e2e/profile-email-change.e2e-spec.ts` | `AC-0011-113 no notice on a wrong code` |
| AC-0011-114 | `apps/web/tests/profile-proxy.test.ts` | `AC-0011-114 signed-in landing goes to /{L}/orgs` |
| AC-0011-115 | `apps/web/tests/login-landing.test.tsx` | `AC-0011-115 sign-in opens in the preferred language` |
| AC-0011-116 | `apps/api/test/e2e/password-recovery.e2e-spec.ts` | `AC-0011-116 reset e-mail uses the preferred language` |
| AC-0011-117 | `apps/api/test/e2e/profile.e2e-spec.ts` | `AC-0011-117 creation country from the trusted CDN data` |

Deferred checks: none. Every AC is verifiable once this plan's steps land. This plan also verifies SPEC-0014's
time-format setting, which SPEC-0014 left to this spec (AC-0011-96); SPEC-0014's own ACs are not changed, so its file
is not in the scope beyond the version bump listed as a follow-up.

### Sequence

1. **Contracts**: `profile.ts`, error keys, `ProfileSchema`, register maximums, `api-convention.md`. Build
   `@planici/schemas`. Commit `feat(schemas): add profile contracts [SPEC-0011]`.
2. **Schema and migration**: `users` columns, `email_change_requests`, `0011_profile.sql`, `docs/schema.dbml`.
   Commit `feat(api): store phone, creation country and e-mail change requests [SPEC-0011]`.
3. **Failing tests** (test-author): the API e2e files, BFF tests and web tests of the table above, red for the right
   reason. Commit `test: add SPEC-0011 acceptance tests [SPEC-0011]`.
4. **API profile and preferences**: entity, repository, `get-current-user`, `update-profile`, `update-preferences`,
   `update-phone`, creation country, reset language. Commit `feat(api): profile, preferences and phone [SPEC-0011]`.
5. **API e-mail change**: request, confirm, error extras, both e-mails and templates. Commit
   `feat(api): change the account e-mail with a code [SPEC-0011]`.
6. **Web BFF and landing**: BFF routes, country forwarding, `lang` cookie, proxy rewrite and landing, login landing, profile store and
   private layout, the switcher outside `TenantGate`.
   Commit `feat(web): profile BFF routes and signed-in landing [SPEC-0011]`.
7. **Web profile pages**: layout, Dados pessoais, dialogs, phone, preferences, account menu, time format, i18n.
   Commit `feat(web): profile pages [SPEC-0011]`.

### Risks

- **`/@me` rewrite.** The plan relies on the proxy rewrite reaching `(private)/me` and on `/{L}/%40me` falling to
  `[...rest]`. Cheapest check: a spike in step 6 with the proxy test and one `next build` route table read before
  building pages.
- **Larger session body.** Sign-in, registration and renewal now return the Profile; every existing test fixture of
  `SessionResponse` (`bff-auth-routes.test.ts`, API e2e helpers) must carry the new fields, which is why those files
  are in scope. Renewal reads the user row it already loads, so no extra query.
- **Trusted-caller check for the country.** Express exposes the compiled trust only through the app setting; if
  reading it is awkward, `trusted-callers.ts` compiles its own with `proxy-addr` (already an Express dependency).
  Checked by the `trusted-callers.spec.ts` case in step 4.
- **Phone validation size.** `libphonenumber-js` metadata adds about 80 kB min to the web bundle where the dialog
  loads. Use the `min` metadata and load the dialog lazily; check the build output size in step 7.
- **Lockout shared with sign-in.** Wrong current passwords count toward the sign-in lockout of the same address
  (§9 Q7). A test confirms that four sign-in failures and one wrong current password lock both.
- **Locale of the reset e-mail.** SPEC-0012's tests assert the request `locale` decides; AC-0011-116 changes that
  for accounts with a preferred language. Existing SPEC-0012 cases have no preferred language, so they should stay
  green; the e2e run in step 4 confirms it.

### New dependencies

- `libphonenumber-js` in `@planici/schemas` (used by the API and the web app through the shared schema): R18 needs
  "a valid number for the chosen country" for any country; the repository has only a Brazil-only check, and
  writing per-country numbering plans by hand is not reasonable. MIT, no runtime dependencies. The owner installs it
  (command above).

### Notes for /plan (evidence, not a plan)


Evidence gathered 2026-11-27 while drafting and reviewing. It describes the code as built and decides nothing.

- §9 Q10, the profile address. The page's folder is named `%40me`, the percent-encoded `@`, because in the App Router
  a folder starting with `@` is a parallel-route slot and adds no address segment (a folder `@me` maps to `/{lang}`).
  The framework registers `%40me` literally. The production build's route table holds `^/([^/]+?)/%40me(?:/)?$`,
  and the installed Next.js 16.3.4 route matcher, run directly, matches `/pt-BR/%40me` but not `/pt-BR/@me`. The
  web app's proxy lists `/@me` as a protected prefix and compares the path as written, so `/pt-BR/%40me` is not
  protected (read from the code, not run). Not run against a live server; the development server was not checked.
- §9 Q18, the code wait. The registration code request looks up the latest code stored for the address, whoever
  asked for it, and refuses within `EMAIL_CODE_RESEND_SECONDS` (default 60). Storing a new code invalidates any code
  still outstanding for that address.
- §7, the session shape. The shared contracts define one user shape that `GET /auth/me` returns and that sign-in,
  registration and renewal embed as `user`.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-11-27 | Draft. As built the same day: the API reads the signed-in user but cannot change it; the profile page is a placeholder that no link reaches, because its folder `%40me` registers only the encoded address `/{lang}/%40me` (route table and Next.js 16.3.4 matcher checked; no live server run); a password reset gives a Google-only account a password; organization rename exists in the API with no screen; the registration code e-mail is always English. |
| 0.2 | 2026-11-27 | Spec review required changes applied; still Draft, nothing approved. §9: Blocks filled for Q3, Q5 to Q10, Q15, Q16; Q1 states the photo spec is MVP (RFC §2.7, §7 M2); Q4 notes it rests on SPEC-0012 Q6(a); Q6 counts the code e-mail as "verificação de e-mail" (R13); Q7 (b) asks whether wrong current passwords extend the sign-in lockout, which SPEC-0012 leaves unchanged (R9); Q10 keeps only the address behavior, its technical evidence moved to §11 notes; new Q18 on the code wait. §3: R1 cites RN-02; R5, R8, R10, R12, R13 marked `assumption`; R3 traces RNF-15; R8 makes the 60-second wait per address and separate from registration's (as registration's own wait is per address; least new behavior); R11 says a code works once. §2: registration maximums in scope (Q9); the signed-in password change bullet now matches SPEC-0012. §7: `hasPassword` only on the Profile, the session `user` unchanged (fewer responses change); the request carries an optional `locale`, as SPEC-0012 does (Q15). §8: `emails.email-change-code.subject`; `email.taken` at confirmation is a toast (no address field on the code step). §10: AC-0011-07 picks the not-found page (the sign-in redirect covers only `/@me`); AC-0011-18, -21, -23, -40, -42, -44, -46 amended; new AC-0011-63 to -79; RNF-16 added to `satisfies` (AC-0011-74). Pending on the owner: every §9 question, Q1 to Q4 blocking scope, including new Q18 and the extended Q7. |
| 0.3 | 2026-12-14 | Owner requirement recorded from SPEC-0014 §9 Q21: the 24/12-hour time format is a user setting in this spec (§2, §9 Q19); not yet specified. Still Draft |
| 0.4 | 2026-12-19 | Revised to follow the Figma frames of 2026-12-18 (Web and Mobile "perfil · estrutura" and "perfil · TCC-154", Email "email-change-code"), at the owner's request; ticket set to TCC-154. Still Draft, nothing approved. Layout: profile navigation ("Voltar ao app", Conta, Preferências) with the app header and organization switcher; "Dados pessoais" as rows; editing in the dialogs "Editar dados pessoais", "Trocar e-mail" and "Confirme o novo e-mail" (bottom sheets on phones); "Meu perfil", "Minhas organizações" and the disabled "Salvar alterações" dropped (AC-0011-48 retired). Scope: preferred language, theme and time format stored in the account (R15; Q19 specified; Q22, Q24 new), creation date (R16, Q23), attempts left on a wrong code (R17, Q25); "Segurança e acesso" left to TCC-178/180/181 (Q26). §4 rewritten; §5, §6, §7 gain preferences, `createdAt` and `remainingAttempts`; §8 copy follows Figma (locked account shown inside the dialog, not as a toast; Google-only text; countdown and "Enviar outro código"; "Voltar"; code e-mail text). §10: AC-0011-01 to -03, -09, -36, -45, -49 to -61, -73 to -76, -78, -79 amended; AC-0011-80 to -95 added. Conflicts left to the owner: IP and country under "Conta criada em" versus SPEC-0009 R9 (Q23); account-stored theme versus SPEC-0008 Q2/R5 (Q24); what the preferred language controls and its missing frame (Q22); Google-only copy without the password way out (Q4); TCC-177 code on e-mail change (Q28). |
| 0.5 | 2026-12-19 | Spec review (0.4) required changes applied; still Draft, nothing approved. §4.1: the app header is desktop-only, as the Figma Mobile frames have none; "Voltar ao app" goes to the last organization opened. §6, §7: `email.unchanged` is 400 (domain refusal after the password check); `account.locked` carries `retryAfterMinutes` for the dialog's minutes; `remainingAttempts` runs 4 to 1 and the 5th wrong code is 429 `code.attempts` without it. §8: `account.no-password` shown under "Senha atual" (it has a field in §6); `code.rate-limited` row; out-of-attempts state; loading and error states for Preferências, Aparência and Formato de hora; save failure for every preference. `depends_on` gains SPEC-0012 (`locale`, `locale.invalid`); R15 says this spec adds the time format to the Agenda (AC-0011-96). §9: Q13 adds the DBML `users.preferences` mismatch; new Q29 (no Figma frame for running out of attempts). §10: AC-0011-05 covers the R14 sub-pages; AC-0011-33 answers 400; AC-0011-78, -81, -94 amended; AC-0011-96 to -104 added. |
| 0.6 | 2026-12-19 | Spec re-check (0.5) required changes applied; still Draft, nothing approved. AC-0011-43 expects `retryAfterMinutes`. The Agenda time format is in §2 scope, SPEC-0014 joins `depends_on`, and SPEC-0014 needs a version bump on approval. New §9 Q30: the extra error-body fields (`remainingAttempts`, `retryAfterMinutes`) need `api-convention.md` amended or another delivery. |
| 0.7 | 2026-12-19 | Owner answered every §9 question (Joao Izidoro, 2026-12-19); still Draft, not approved. Decided as proposed: Q1, Q2, Q5, Q7 to Q10, Q12, Q16 to Q18, Q20, Q21, Q24 to Q30. Changed from the proposals: Q3 adds an optional international phone (R18, §4.6); Q4 sets the Google-only copy "Sua conta é gerenciada pela Google…"; Q6 sends a notice to the old address (R19); Q11 lands signed-in visits on `/{L}/orgs`, as Supabase does (R20, §4.7); Q13 aligns the DBML in this work; Q15 and Q22 make the preferred language choose the language after sign-in and of the account e-mails (amends SPEC-0012 R11); Q23 shows the creation country from Cloudflare, never the address (R16). `assumption` tags removed. §2, §3, §4, §5, §6, §7, §8 updated; AC-0011-44, -59, -73, -82 amended; AC-0011-105 to -117 added. Follow-ups listed under §9. |
| 1.0 | 2026-12-19 | 1.0 — approved by Joao Izidoro, 2026-12-19: version 0.7, after the spec review and re-check (2026-12-19) with every required change applied and every §9 question decided by the owner. The 0.7 additions (phone, notice e-mail, creation country, signed-in landing, preferred-language e-mails) were not reviewed again. Plan not yet written (`plan_status: Draft`). |
| 1.1 | 2026-12-19 | Implementation plan (§11) drafted by `/plan`; `plan_status` stays Draft until the owner approves it. Behavior sections unchanged. |
| 1.2 | 2026-12-19 | Plan review (2026-12-19, CHANGES REQUIRED): the 7 BLOCKING items applied; SHOULD-FIX items left as follow-ups. Owner decisions: the `lang` cookie is strictly necessary, written only with a session; the session `user` of sign-in, registration and renewal has the Profile shape, so a sign-in needs one call (§7 amended, the only behavior-section change). §11: bracket-safe scope globs; `domain.error.ts`; `(private)/layout.tsx` with the profile store; the switcher and "Voltar ao app" from the active organization; `libphonenumber-js` reached only through `@planici/schemas`; tests that the change breaks added to the scope. |
| 1.3 | 2026-12-19 | 1.3 — plan approved by Joao Izidoro, 2026-12-19: §11 as revised in 1.2, after the plan review (2026-12-19, CHANGES REQUIRED) with its 7 BLOCKING items applied; no re-check run. Its 7 SHOULD-FIX items stay follow-ups. |
| 1.4 | 2026-12-19 | Owner request after /review (2026-12-19): R18 enforced per country — `PATCH /auth/me/phone` takes an optional `country` (the dialog always sends it) and refuses a number of another country that shares the dialing code with `phone.invalid`; no AC text changed. Test map: AC-0011-22 and AC-0011-106 moved from e2e to handler unit tests (`update-profile.handler.spec.ts`, `update-phone.handler.spec.ts`). |
| 1.5 | 2026-12-19 | Implemented (/done, 2026-12-19): all 116 active ACs verified by tests (AC-0011-48 retired; no deferred checks). Contracts, migration 0011 (`users.phone`, `users.created_country`, `email_change_requests`), the `/v1/auth/me` routes, the e-mail change and notice e-mails, the `/@me` pages, preferences, phone, the `lang` cookie and the signed-in landing on `/orgs`. Review PASS. Status stays Approved until the owner accepts the behavior on a running system. |
