---
id: SPEC-0024
title: Sessão aberta durante a troca de senha
status: Approved # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.4
owner: Joao Izidoro
satisfies: [RF-03, RNF-08]
depends_on: [SPEC-0012]
phase: MVP
ticket: -
---

# SPEC-0024 — Sessão aberta durante a troca de senha

## 1. Purpose

A password change must end every session that existed before it (RFC §6.1 "invalidação de sessões ou tokens em caso
de logout ou troca de senha"; RNF-08 "Refresh tokens rotativos e invalidados"; SPEC-0012 R8). Today a sign-in or a
session refresh that is already running when a reset completes can still store a new session, and that session
survives the reset (SPEC-0012 §11 R-3). Someone who knows the old password can keep the account by signing in at the
same moment its owner resets it. This spec closes that gap.

## 2. Scope

**In scope**
- Sign-in with e-mail and password that runs at the same time as a password change.
- Session refresh that runs at the same time as a password change.
- Every way the password can change. Today the only one is the reset from SPEC-0012.

**Out of scope**
- Access tokens already issued: they keep working until they expire, at most 15 minutes (SPEC-0012 R8, its §9 Q3).
- Sign-in with Google: it does not use the password (§9 Q2).
- Changing the password while signed in: no spec covers it yet (SPEC-0012 §9 Q24). When one does, it follows R1 to R3.
- A delay or wait window that blocks sign-in around a reset: the owner rejected it, 2026-12-18 (§9 Q1).
- Any change to sign-in or refresh outside the race: errors, lockout and rotation stay as built.

## 3. Domain rules

- **R1 — A session lives only if it began after the latest password change.** A session from a sign-in with password,
  or from a renewal, whose sign-in began before the password change committed cannot be renewed after the change
  commits (RFC §6.1; RNF-08; SPEC-0012 R8). "Began" means the sign-in that created the session, not its latest
  renewal. A sign-in with Google is not bound by the password: the identity provider proves who signs in (owner
  decision, 2026-12-18, §9 Q2).
- **R2 — A sign-in checked against a replaced password is refused.** When the password changes after a sign-in
  checked the old one but before the sign-in issued its session, the sign-in is refused as if the password were wrong
  and issues no session (RFC §6.1; assumption on the answer, §9 Q3).
- **R3 — A refresh racing a password change is refused.** When the password changes while a refresh of a session from
  before the change is running, the refresh is refused and issues no new tokens (RFC §6.1; RNF-08).
- **R4 — Nothing changes without a password change.** Sign-in and refresh behave as built for an account whose
  password did not change during them, including an account that never changed its password (assumption, §9 Q4).
- **R5 — One account's change touches only its own sessions.** A password change ends no session of another account
  (assumption, follows from R1).
- **R6 — A refused sign-in is a failure of the old password, cleared by the change.** A sign-in refused by R2 counts as
  a failed sign-in made before the password change, so the change clears it with the account's other earlier failures
  (SPEC-0012 R9). After the change, it never counts toward locking the account, and the new password signs in at once
  (owner decision, §9 Q5).
- **R7 — A refusal is logged without personal data.** Each refusal by R2 or R3 writes one warning to the application log
  that names the account ID and the kind of refusal, with no e-mail address, password or token (RFC §6.1 "não
  exposição de senhas, tokens ou credenciais"; assumption, §9 Q6).

## 4. Behavior

**Sign-in racing a reset.** Ana's old password is known to someone else. That person signs in with it while Ana sets a
new password with her reset link. If the reset commits before the sign-in issues its session, the sign-in answers as
for a wrong password and no session is created. If the sign-in issues its session first, the reset ends that session
(SPEC-0012 R8): its next renewal fails.

**Refresh racing a reset.** A device renews its session while Ana resets her password. If the reset commits before the
renewal stores the new session, the renewal is refused and the device has no session to renew. If the renewal stores
the new session first, the reset ends it.

**After the reset.** Ana signs in with the new password and her session renews normally. Sessions of other accounts
are unaffected.

The web app needs no change: a refused sign-in already shows the wrong-password message, and a refused renewal
already signs the browser out.

## 5. Permissions and tenant isolation

| Action | Unauthenticated | Member | Owner | Other tenant |
| --- | --- | --- | --- | --- |
| Sign-in (`POST /auth/login`) | allowed, as built | — | — | — |
| Refresh (`POST /auth/refresh`) | needs a refresh token, as built | — | — | — |

Sessions belong to an account, not to a tenant. R5 is the isolation rule: one account's password change never ends
another account's session.

## 6. Errors

No new keys. Both refusals reuse existing ones:

| Situation | Status | `error` key | `field` |
| --- | --- | --- | --- |
| Sign-in whose checked password was replaced before the session was issued (R2) | 401 | `credentials.invalid` | `password` |
| Refresh of a session from before a password change (R1, R3) | 401 | `token.invalid` | — |

## 7. Contract impact

None. Request and response shapes of `POST /auth/login` and `POST /auth/refresh` do not change. Not breaking.

## 8. UI states

—. No screen changes; the existing sign-in error and the existing sign-out after a refused renewal apply.

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| Q1 | Close the gap with a wait window that blocks sign-in around a reset, or by refusing what began before the change? | Refuse what began before the change (R1 to R3). A window blocks legitimate sign-ins, lets anyone who knows an address block its sign-in by asking for resets, and does not guarantee the gap is covered. Owner chose this, 2026-12-18. | — |
| Q2 | Should a Google sign-in racing a reset be refused too? | Decided by the owner, 2026-12-18: no. The identity provider proves who signs in, so a stale password cannot be behind it. R1 covers password sign-ins and renewals only. A Google session stored before the reset commits is still ended by SPEC-0012 R8. | — |
| Q3 | What does the refused sign-in answer: `credentials.invalid`, or a new key such as `password.changed`? | `credentials.invalid`. The old password is no longer valid, and a distinct answer would tell whoever holds it that a reset just happened. | R2, §6, AC-0024-01 |
| Q4 | Does R1 apply to an account that never changed its password? | It changes nothing for them. Sessions that existed before this spec ships keep renewing unless a password change follows them. | R4, AC-0024-05 |
| Q5 | Does the refused sign-in count as a failed attempt toward the account lockout? | Decided by the owner, 2026-12-18: it counts, and the password change clears it (R6). The refusal is only known once the change has committed, so it counts as a failure from before the change, which SPEC-0012 R9 clears. An attacker holding the old password therefore cannot lock the account after the reset. | — |
| Q6 | Should a refusal by R2 or R3 be logged? | Yes, one warning per refusal with the account ID and the kind of refusal, no e-mail address or token (R7). | R7, AC-0024-08 |

## 10. Acceptance criteria

```gherkin
AC-0024-01
Given the account "ana@example.com" with password "SenhaAntiga1!"
And   a sign-in with "ana@example.com" and "SenhaAntiga1!" whose password check has passed
When  Ana sets "NovaSenha1!" with a reset link before that sign-in issues its session
Then  the sign-in answers 401 with { "error": "credentials.invalid", "field": "password" }
And   the response carries no accessToken and no refreshToken
```

```gherkin
AC-0024-02
Given four sign-ins with "ana@example.com" and a wrong password failed before the reset
And   the sign-in of AC-0024-01 was refused
When  Ana signs in with "ana@example.com" and "NovaSenha1!"
Then  the sign-in answers 200
```

```gherkin
AC-0024-03
Given a device of "ana@example.com" with a session from before any reset
And   a renewal of that session that has passed its own checks
When  Ana sets "NovaSenha1!" with a reset link before that renewal stores its new session
Then  the renewal answers 401 with { "error": "token.invalid" }
And   the response carries no accessToken and no refreshToken
And   the device's refresh token, sent again, answers 401 with { "error": "token.invalid" }
```

```gherkin
AC-0024-04
Given Ana set "NovaSenha1!" with a reset link
When  she signs in with "ana@example.com" and "NovaSenha1!" and then renews that session
Then  the sign-in answers 200
And   the renewal answers 200
```

```gherkin
AC-0024-05
Given the account "bia@example.com" never changed its password
And   a session of it from a sign-in
When  that session is renewed
Then  the renewal answers 200
```

```gherkin
AC-0024-06
Given the accounts "ana@example.com" and "bia@example.com", each with a session
When  Ana sets "NovaSenha1!" with a reset link
Then  renewing Bia's session answers 200
And   renewing Ana's session answers 401 with { "error": "token.invalid" }
```

```gherkin
AC-0024-07
Given eight sign-ins with "ana@example.com" and "SenhaAntiga1!" whose password checks have passed
When  Ana sets "NovaSenha1!" with a reset link while they are issuing their sessions
Then  renewing the session of every sign-in that answered 200 answers 401 with { "error": "token.invalid" }
And   every other sign-in answered 401 with { "error": "credentials.invalid", "field": "password" }
And   Ana then signs in with "ana@example.com" and "NovaSenha1!" with status 200
```

```gherkin
AC-0024-08
Given the sign-in of AC-0024-01 was refused
And   the renewal of AC-0024-03 was refused
When  the application log is read
Then  it holds one warning for each refusal, naming the account ID of "ana@example.com"
And   neither warning contains "ana@example.com", "SenhaAntiga1!", "NovaSenha1!" or any token
```

## 11. Implementation plan

Plan for spec version 1.0, written 2026-12-18. No contract, schema, migration, web or dependency change.

```scope
apps/api/src/modules/auth/ports/services/session.factory.ts
apps/api/src/modules/auth/ports/services/session.factory.spec.ts
apps/api/src/modules/auth/ports/repositories/refresh-token.repository.ts
apps/api/src/modules/auth/infrastructure/persistence/refresh-token.drizzle.repository.ts
apps/api/src/modules/auth/commands/login/*
apps/api/src/modules/auth/commands/refresh-session/*
apps/api/test/e2e/auth-persistence.e2e-spec.ts
apps/api/test/e2e/session-password-race.e2e-spec.ts
docs/specs/SPEC-0024-sessao-durante-troca-de-senha.md
```

### Decisions

- **P-1. The session is stored only if the password it was checked against is still the account's.** Both races end
  at the same point: the new refresh token is inserted after the reset revoked every token. So the guard sits there.
  The refresh-token repository's `store` takes an optional `expectedPasswordHash`. When given, it runs one
  transaction: lock the user's row `FOR SHARE`, insert the token only if `users.password_hash IS NOT DISTINCT FROM`
  the expected value, and answer whether it inserted. Without it, `store` inserts as today.
- **P-2. The guard compares the password hash, not `password_changed_at`.** Every password change writes a new hash
  (bcrypt salts each one). Today only `redeem` (SPEC-0012) changes a password. `users.updatePassword` also writes the
  hash, without the user lock and without revoking tokens; only a test calls it. Any future caller must change the
  password the way `redeem` does (lock the user's row, revoke the tokens), or the guard does not hold. A timestamp compare would depend on the same precision
  on both sides (JavaScript keeps milliseconds, Postgres microseconds) and could refuse every sign-in if one write ever
  used `now()`. Google-only accounts have no hash: null matches null.
- **P-3. Lock order matches SPEC-0012.** `redeem` locks the user's row `FOR UPDATE` first, then touches tokens. The
  guarded `store` locks the same row `FOR SHARE` first, then inserts. `FOR SHARE` lets simultaneous sign-ins of one
  account run in parallel and waits only for a reset. The two orders cannot deadlock.
- **P-4. A guarded session is issued by its own method, which throws when it cannot store.** `SessionFactory.issue`
  keeps its signature and behavior, so registration and sign-in with Google do not change (spec §9 Q2). A new
  `issueChecked(user, context, refusal, familyId?)` builds the refresh token, stores it with the user's current
  `passwordHash` as the expected hash, and signs the access token only after the store. When the store answers that
  nothing was inserted, it throws `refusal()`, the domain error the caller chose; it never returns an empty or made-up
  session. Sign-in with password and refresh call it.
- **P-5. Sign-in refuses with `credentials.invalid` and has no side effect.** Its refusal is `InvalidCredentialsError`.
  R6 says the refusal counts as a failure from before the change, which the change clears; it is only known once the
  change has committed and cleared the counter, so recording nothing gives exactly R6's result. `attempts.clear` and
  `recordLogin` move after the stored session: today `clear` runs right after the password check, so a refused sign-in
  could erase failures recorded after the reset.
- **P-6. Refresh refuses with `token.invalid`.** Its refusal is `InvalidTokenError`. The handler also loses its second
  `revoke(stored.id, 'rotated')` call (it revokes the same token twice today). The old token was already revoked as `rotated`, so sending it again
  takes the existing reuse path and answers `token.invalid` (AC-0024-03's last line), as built.
- **P-7. Each refusal logs one warning** from its handler: `Sign-in refused: the password changed during it (account
  <id>)` and `Session renewal refused: the password changed during it (account <id>)`. No e-mail, hash or token (R7).

### Contracts

None. `POST /auth/login` and `POST /auth/refresh` keep their shapes and existing keys (`credentials.invalid` with field
`password`; `token.invalid`). Not breaking; web unchanged.

### Persistence

No table, column, index or migration. One new query shape: the guarded insert of P-1, inside a transaction. Rollback
of the code loses nothing stored.

### API

| Endpoint | Change | Statuses | ACs |
| --- | --- | --- | --- |
| `POST /api/v1/auth/login` | password sign-in issues its session with `issueChecked` (P-1, P-4, P-5) | 200, 401 `credentials.invalid` | 01, 02, 04, 07, 08 |
| `POST /api/v1/auth/refresh` | renewal issues its session with `issueChecked` (P-1, P-4, P-6) | 200, 401 `token.invalid` | 03, 04, 05, 06, 08 |

Guards unchanged (both public, throttled as built).

### Web

None (spec §8).

### Tests

The race tests force the order instead of hoping for it (spec review note). In the e2e app, a spy on the
`PasswordHasher` instance's `verify` lets the real comparison run, then waits on a gate the test opens; a spy on the
refresh-token repository's `revoke` does the same after a `rotated` revoke (the handler revokes once, P-6). The test runs
the reset while a call is parked, then opens the gate. AC-0024-07 parks only some of the eight sign-ins through the
reset and lets the others finish before it, so both outcomes occur. AC-0024-08 reads the log through a spy on
`Logger.prototype.warn` and keeps only the two refusal messages of P-7; the resend in AC-0024-03 also logs the existing
reuse warning, which the test ignores.

| AC | Test file | Test name |
| --- | --- | --- |
| AC-0024-01 | `apps/api/test/e2e/session-password-race.e2e-spec.ts` | `AC-0024-01 a sign-in checked against the replaced password is refused` |
| AC-0024-02 | same | `AC-0024-02 the refused sign-in does not lock the new password out` |
| AC-0024-03 | same | `AC-0024-03 a renewal racing the reset is refused and its old token stays dead` |
| AC-0024-04 | same | `AC-0024-04 the new password signs in and renews` |
| AC-0024-05 | same | `AC-0024-05 an account that never changed its password renews as before` |
| AC-0024-06 | same | `AC-0024-06 a reset ends only its own account's sessions` |
| AC-0024-07 | same | `AC-0024-07 a burst of sign-ins racing the reset leaves no live session` |
| AC-0024-08 | same | `AC-0024-08 each refusal logs one warning with the account ID only` |
| P-4, P-5 | `apps/api/src/modules/auth/commands/login/login.handler.spec.ts` | `refuses with credentials.invalid when the session is not stored, without counting or clearing failures` |
| P-4, P-6 | `apps/api/src/modules/auth/commands/refresh-session/refresh-session.handler.spec.ts` | `refuses with token.invalid when the session is not stored` |
| P-4 | `apps/api/src/modules/auth/ports/services/session.factory.spec.ts` | `issueChecked throws the caller's error and signs no access token when the session is not stored` |
| P-1 | `apps/api/test/e2e/auth-persistence.e2e-spec.ts` | the `store` row gains the guarded call |

**Deferred checks:** none.

### Sequence

1. **Tests first** (test-author): the e2e file, the three unit tests, the persistence row. The tests of new behavior
   fail on today's code: AC-0024-01, -03, -07, -08 (the racing call answers 200 today), the three unit tests and the
   persistence row. AC-0024-02, -04, -05 and -06 already hold today; they guard against regressions and pass before
   and after.
2. **Persistence:** guarded `store` (P-1 to P-3) and its port signature.
3. **Session factory:** `issueChecked` stores before it signs and throws the caller's error when nothing was stored (P-4).
4. **Handlers:** sign-in and refresh call `issueChecked` with their error and log the refusal (P-5 to P-7); `attempts.clear` and `recordLogin` after the session; one `revoke` in refresh.
5. **Checks:** `pnpm --filter api lint typecheck test`, `pnpm --filter api test:e2e`, run the race file three times in
   a row; then `pnpm lint && pnpm typecheck && pnpm test` for the repo.

Two commits:
- `fix(api): refuse sessions that race a password change [SPEC-0024]`: every file of the scope block except the spec.
- `docs(specs): record SPEC-0024 implementation [SPEC-0024]`: `docs/specs/SPEC-0024-sessao-durante-troca-de-senha.md`.

### Risks

- **R-1. Google sign-in.** Resolved: the owner decided a Google sign-in is not bound by the password (§9 Q2), and R1
  now says so (version 1.2).
- **R-2. The gates in the e2e tests.** If spying on the Nest providers does not reach the instances the handlers use,
  the races cannot be forced. Check first in step 1 with AC-0024-01 alone; the fallback is a test-only provider
  override in the e2e app setup, which would add `apps/api/test/setup/*` to the scope (owner approval).
- **R-3. Sign-in latency.** The guarded insert adds a row lock and a transaction to every sign-in and renewal. The
  lock is shared and short; only a reset (`redeem`) or a reset request (`issue`), which both lock the user's row
  `FOR UPDATE`, waits on it. Watch the e2e run time; no index change expected.
- **R-4. Access tokens.** A refused sign-in or renewal returns no tokens, but access tokens issued before a reset still
  live up to 15 minutes (SPEC-0012 R8, out of scope).

### New dependencies

None.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-18 | Draft, from SPEC-0012 §11 R-3. The owner chose to refuse sessions that began before a password change instead of a wait window that blocks sign-in (§9 Q1). |
| 0.2 | 2026-12-18 | Spec review (2026-12-18, CHANGES REQUIRED). BLOCKING: Q5 contradicted SPEC-0012 R9, since eight refused sign-ins could lock the account after the reset; the owner decided a refusal counts and the change clears it (new R6), so AC-0024-02 and AC-0024-07 now show the new password signing in at once. SHOULD-FIX applied: R1 wording; new R7 and AC-0024-08 for the log (Q6); Q4 states behavior instead of storage; AC-0024-01 and -03 check the response's tokens instead of the account's sessions, and -03 resends the old refresh token. Note for `/plan`: AC-0024-01, -03 and -07 need tests that force the order of the race. |
| 1.0 | 2026-12-18 | Approved by Joao Izidoro, 2026-12-18: version 0.2, after the spec review (2026-12-18, CHANGES REQUIRED) with its BLOCKING item decided by the owner and its SHOULD-FIX items applied; no re-check was run. `plan_status` stays Draft until the plan is written and approved. |
| 1.1 | 2026-12-18 | Implementation plan written (§11). `plan_status` stays Draft until the plan is reviewed and the owner approves it. No rule, AC or copy changes. |
| 1.2 | 2026-12-18 | Plan review (2026-12-18, CHANGES REQUIRED). Owner decisions: a Google sign-in is not bound by the password, so R1 now covers password sign-ins and renewals only (§9 Q2); a guarded session is issued by its own method that throws the caller's error, never an empty session (P-4), so registration is untouched; tests that already pass on today's code are regression tests (Sequence step 1). Plan SHOULD-FIX applied: `attempts.clear` after the stored session (P-5), `users.updatePassword` named (P-2), the duplicate `revoke` removed (P-6), AC-0024-07 and -08 test setup, R-3 wording, two commits named. `plan_status` stays Draft. |
| 1.3 | 2026-12-18 | Plan approved by Joao Izidoro, 2026-12-18: §11 as revised in 1.2, after the plan review (2026-12-18, CHANGES REQUIRED) with its BLOCKING items decided by the owner and its SHOULD-FIX items applied; no re-check was run. `plan_status` Approved. |
| 1.4 | 2026-12-18 | Implemented on `feat/password-recovery-spec-0012`, uncommitted: §11 steps 1 to 4. All 8 ACs (AC-0024-01 to AC-0024-08) pass in `session-password-race.e2e-spec.ts`, three runs in a row; none deferred. `/review` was not run (owner went straight to `/done`). Status stays Approved until the owner accepts the behavior on a running system. |
