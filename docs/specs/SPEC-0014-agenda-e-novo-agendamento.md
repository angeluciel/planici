---
id: SPEC-0014
title: Agenda do profissional — visualização diária/semanal e novo agendamento
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 0.38
owner: Joao Izidoro
satisfies: [RF-20, RF-22, RN-02, RN-10]
depends_on: [SPEC-0004, SPEC-0005, SPEC-0006, SPEC-0008, SPEC-0017]
phase: MVP
ticket: -
---

# SPEC-0014 — Agenda do profissional — visualização diária/semanal e novo agendamento

## 1. Purpose

The professional sees their appointments in a day or week agenda and books a new appointment by choosing a client, a
service, a date, a start and an end time, with optional notes, without ever booking two appointments at the same
time. This addresses RFC §2.2.5
(UC-23 "Criar agendamento manual", UC-26 "Visualizar agenda diária ou semanal"), the persona who today "controla agenda
e finanças em planilhas" (RFC §2.1) and the need "Profissional precisa controlar horários disponíveis" (RFC §2.8, KPI
"Agendamento em < 5 min e < 5 cliques"). It is the first slice of the agenda; the rest of the agenda is listed in §2 as
future specs. The design base is the Figma "calendar flow" (§9 Q16); where it and the RFC or earlier drafts of this
spec differ, the owner decided in §9 Q23.

## 2. Scope

**Why this slice first.** RF-22 (view) and RF-20 (create) are the smallest pair the owner can ship and use: a view
with no way to create shows nothing, and creating with no view cannot be checked. Conflict prevention (RN-10) ships
with them because the RFC treats overbooking as a critical flow (RFC §3.2 Fluxo 1; RNF-19 "TDD nos fluxos críticos
(… agenda/conflito de horário …)"; RFC §2.8 "testes de concorrência de conflito"; RFC §5 "Scheduling module"), and
adding it later would leave already-overlapping data behind. Availability (RF-18, RF-19) mainly decides what the
public link offers (RN-09) and is not needed for the professional to record a session, so it follows. This slice also
unblocks payments (RF-26 registers a payment "no agendamento"), the client history (RF-10), and the SPEC-0004 and
SPEC-0005 criteria that today need history seeded by hand. RFC §3.1 lists "Configuração de agenda" before
"Agendamento manual"; the owner confirmed this order (§9 Q2).

**In scope**
- The agenda screen `/agenda`: on wide screens a day view and a week view; on narrow screens a day view with a strip
  of the week's days; moving between days or weeks, back to today, and the current time (RF-22; Figma `1266:956`,
  `1266:2123`, `1247:2071`).
- The new appointment dialog over the agenda: client, service, date, start and end time (the end filled in from the
  service's duration and editable) and optional notes, with a preview block in the grid (RF-20, RN-10; Figma
  `1267:2596` to `1267:3548`, `1340:4158`; §9 Q23).
- Refusing an appointment that overlaps another appointment of the same tenant, also when two requests arrive at the
  same time (RN-10), and showing in the dialog, before it is sent, which of the tenant's appointments is in the way
  (§9 Q23).
- Refusing an inactive client or service, and any client or service of another tenant (SPEC-0004 R6, SPEC-0005 R6,
  RN-02).
- The appointment details popover over the agenda: a read-only view of one appointment with its status, date, time,
  client and notes (Figma `1267:3674`, `1340:4038`; §9 Q23).
- Listing a tenant's appointments within a time range, and reading one appointment (API).
- History becomes real: a client or service with an appointment has linked history (SPEC-0004 R7, SPEC-0005 R7).
  This spec re-verifies, with appointments created through it, the criteria that SPEC-0004 §11 and SPEC-0005 §11
  left to the first scheduling spec, and SPEC-0001's criteria that SPEC-0004 §11 left to the first scheduling or
  payments spec (§2 Dependencies).
- The sidebar's "Agenda" group entry opens `/agenda` (§9 Q15).

**Out of scope**
- Editing an appointment's date, time, client or service, and cancelling it (RF-21, RN-12, RN-25's cancel
  confirmation, RFC §3.2 Fluxo 2): future spec. The details popover shows no "Editar" or "Cancelar agendamento" until then,
  although Figma draws them (`1267:3674`, `1267:4257`, `1267:4625`; §9 Q2).
- Weekly availability (RF-18), date-specific availability (RF-19) and their precedence (RN-09); whether a manual
  appointment outside availability is warned about (§9 Q17: allowed after a confirmation dialog): future spec.
- Manual time blocks (RF-25) and RN-10's "Não deve ser permitido criar agendamento em horário bloqueado": future
  spec. That spec extends the create rule of this one.
- The public booking link, pending requests and confirming or declining them (RF-23, RF-24, RN-11, UC-27 to UC-29,
  RFC §3.3.4), including the tenant context of the public link (SPEC-0010 §2): future spec. Figma's pending block
  style and its "Pendente" popover with "Recusar" / "Confirmar" (`1267:3957`, `1340:13574`) belong to it.
- Payment registration, payment status per appointment and the financial summary (RF-26 to RF-29, RN-13 to RN-15,
  RFC §3.3.5): future spec.
- The client's appointment history on the client page (RF-10): future spec.
- Appointment notifications and reminders (RF-33 to RF-36, RN-17 to RN-19): post-MVP (RFC §2.7).
- Choosing a plan instead of a service (RF-20's plan clause, RF-14 to RF-17): post-MVP (RFC §2.7, owner decision).
- More than one professional per tenant and conflicts per professional (RF-05, RF-06): post-MVP (§9 Q6).
- A month view, although Figma draws it (`1266:1330`, `1247:1610`, and the narrow day view's "← Março"): its own
  spec (§9 Q23). Recurring appointments, drag-and-drop, calendar integrations, an advanced scheduler: not required by
  RF-22; "Scheduler avançado … integrações de calendário" are post-MVP (RFC §2.7).
- Choosing in the tenant settings whether new appointments start as `scheduled` or `confirmed`, and confirming an
  appointment: post-MVP or a future spec (R7, §9 Q3).
- A date picker on Data: built by SPEC-0023 (§9 Q24).
- Marking an appointment as done or as a no-show (the `completed` status in `schema.dbml` has no requirement).
- The location of an appointment (§9 Q13).
- Audit events for creating appointments (RNF-11): the separate audit spec, as in SPEC-0004 §2.

**Dependencies and amendments**
- SPEC-0004, SPEC-0005 and SPEC-0006 are implemented. The client and service pickers reuse their lists, searches and
  status filters unchanged.
- SPEC-0010 is a Draft and is not a dependency of this spec. Appointments are tenant data, and they join SPEC-0010's
  lists under SPEC-0010 §2's rule for tenant data that does not exist yet: appointments in R1, and "appointment → its
  client" and "appointment → its service" in the R7 table. If SPEC-0010 is implemented first, this spec adds them
  when it is implemented; otherwise SPEC-0010's lists are amended before SPEC-0010 is implemented. SPEC-0010 R9's
  check fails until one of the two happens (§9 Q19).
- SPEC-0011 (profile, Draft) adds the user's time-format setting (24-hour or 12-hour), owner requirement of §9 Q21.
  This spec reads it when it exists and falls back to the interface language; it does not wait for it.
- SPEC-0008 §2 leaves the navigation entries "as built". This spec turns the disabled entry of the "Agenda" group into
  a link and keeps its label, so AC-0008-40 keeps passing (§9 Q15).
- SPEC-0004 R7 and SPEC-0005 R7 already define history as linked appointments. With this spec, a client or service
  with an appointment has history (R13). SPEC-0004 §11 and SPEC-0005 §11 ("Deferred checks") verified only partly,
  with a stand-in for history because no appointment could exist, the criteria that need a linked appointment, and
  handed them to the first scheduling spec. This spec is that spec, and it re-verifies each of them with an
  appointment created through this spec. Their expected behavior is as amended by SPEC-0017 R4 (AC-0004-33,
  AC-0004-71, AC-0005-55 and AC-0005-84): the view page shows "Excluir" disabled, described by the hint, beside
  "Inativar" or "Arquivar".
  - client delete refused with `client.has-history` (AC-0004-15, re-verified as AC-0014-40); the client view page
    offering "Inativar" with "Excluir" disabled (AC-0004-33, as AC-0014-123); the delete dialog when an appointment is linked while it
    is open (AC-0004-71, as AC-0014-124);
  - service delete refused with `service.has-history` (AC-0005-15, as AC-0014-41); the service view page offering
    "Arquivar" with "Excluir" disabled (AC-0005-55, as AC-0014-125); `hasHistory` on a read (AC-0005-58, as AC-0014-126) and on list
    items (AC-0005-111, as AC-0014-130); the delete dialog when an appointment is linked while it is open, wide
    (AC-0005-84, as AC-0014-127) and narrow (AC-0005-101, as AC-0014-129); the narrow row's "Excluir" showing the
    history toast, active (AC-0005-99, as AC-0014-128) and archived (AC-0005-114, as AC-0014-131).
  - SPEC-0004 §11 also leaves SPEC-0001's AC-0001-34, -57 and -58 (a client template whose client has a linked
    appointment) with the first scheduling or payments spec; this spec re-verifies them the same way
    (AC-0014-132 to AC-0014-134).
  - SPEC-0017 §11 ("Deferred checks") leaves AC-0017-09 (the details-page menu of a service with linked history)
    with a real linked appointment to this spec; it is re-verified as AC-0014-139.

## 3. Domain rules

- **R1. Tenant.** Every appointment belongs to one tenant, and its client and service belong to the same tenant
  (RN-02, RN-10). Appointments are tenant data under SPEC-0010 R1 and R7 (§2).
- **R2. What a new appointment needs.** An appointment created by the professional has a client, a service, a start and
  an end, and may have notes (RF-20, RN-10; §9 Q23). There is no plan in the MVP (RF-20; RFC §2.7).
- **R3. Active client.** The client must be an active client of the tenant. Inactive clients are not offered and are
  refused (SPEC-0004 R6).
- **R4. Active service.** The service must be an active service of the tenant. Archived (inactive) services are not
  offered and are refused (SPEC-0005 R6).
- **R5. End time.** The professional sets the end. The dialog fills it in as the start plus the service's duration
  (RF-11's "duração estimada"), and the professional may change it. The end is later than the start and at most 24
  hours after it. It is stored with the appointment: a later change to the service's duration does not move existing
  appointments. (§9 Q4, superseded by §9 Q23 (b))
- **R6. No overlap.** Two appointments of the same tenant never overlap. An appointment occupies the time from its
  start up to, but not including, its end, so one ending at 11:00 and another starting at 11:00 do not overlap
  (§9 Q5, decided). The rule holds even when two requests arrive at the same time: at most one of them is stored
  (RN-10; RFC §5, "Scheduling module"). In the MVP a tenant has one professional, so "the same professional" of RN-10 is the tenant (RF-05;
  §9 Q6). In this slice every stored appointment counts; which statuses count once cancelling and pending requests
  exist is for those specs (§9 Q18).
- **R7. Status.** An appointment created by the professional starts as `scheduled` ("Agendado"): booked, waiting for
  confirmation. `confirmed` is a separate status that this slice stores but never produces. Both differ from the
  `pending` status of a public-link request waiting for the professional's approval (RN-11), which is for the public
  link spec. The server alone picks the initial status, in one place, so a later tenant setting can choose between
  `scheduled` and `confirmed` with no contract change. That setting, and the action that confirms an appointment, are
  out of scope (§2). (§9 Q3, decided)
- **R8. Past start.** A start time in the past is accepted, so the professional can record a session that already
  happened and later register its payment. (§9 Q7, decided)
- **R9. Whole minutes.** A start and an end are whole minutes: seconds and fractions of a second are zero. (§9 Q8,
  decided; the end follows the start, §9 Q23 (b))
- **R10. Instants and time zone.** The API receives and returns points in time, never a local date. A request states
  its offset; responses are UTC, as `api-convention.md` "IDs and dates" says. The agenda shows times, and reads the
  date and time typed in the form, in the time zone of the device the professional is using (§9 Q1, decided).
- **R11. Day and week.** The day view shows one calendar day; the week view shows seven days, Sunday to Saturday
  (§9 Q9, decided). An appointment appears on every day it overlaps; an appointment crossing midnight appears on
  both days, cut at midnight, and its label always gives its full start and end. Narrow screens (below 48rem,
  SPEC-0008 R6) open in the day view, wide screens in the week view (§9 Q9, decided).
- **R12. Range list.** Listing returns the tenant's appointments that overlap a time range: those that start before
  the range ends and end after it starts. The range is at most 31 days (§9 Q10, decided). The list is sorted by start time,
  then by `id`, and paginated as `api-convention.md` "Pagination" says. The agenda loads every page of the range before
  showing it.
- **R13. History.** A client or a service with at least one appointment has linked history: it can be inactivated
  but not deleted (SPEC-0004 R7, SPEC-0005 R7; RN-05, RN-06, RN-24).
- **R14. Inactivated later.** Inactivating a client, or archiving a service, does not change its existing
  appointments: they stay in the agenda and can be read, showing the client as "Inativo" or the service as "Arquivado"
  (SPEC-0004 R6, SPEC-0005 R6 and R16, RN-24).
- **R15. Privacy.** Client personal data (name, e-mail, phone) and appointment notes never appear in application logs,
  error responses or error-tracking events (SPEC-0004 R13). A conflict response carries only its error key and field
  (`api-convention.md`, "Errors"); the dialog names the appointment in the way from the tenant's own agenda (R18), by
  its service and time only, never its client or notes.
- **R16. No availability or blocks yet.** No availability or time block exists in this slice, so any start time is
  accepted subject to R3 to R9. The availability and time-block specs extend this rule: a time outside
  availability is allowed after a warning dialog the professional confirms, and a blocked time is refused (RN-10;
  §2, §9 Q17, decided).
- **R17. Notes.** Notes are optional free text of at most 2000 characters, stored as typed; an empty text means no
  notes. They are encrypted at rest as custom-field values are (SPEC-0003 R11; RFC §6, "Dados Sensíveis"), are never
  searched, and are returned only when one appointment is read, not in the range list (RNF-15). (§9 Q23 (c))
- **R18. Conflict shown before sending.** While the dialog is open and its date, start and end form a valid time, the
  web compares that time with the tenant's appointments that overlap it, from its start to its end, including the
  next day when the end falls after midnight (R6's rule). If one overlaps, the dialog
  names the earliest-starting one by service and time and does not send the request. The API's refusal (R6) stays the
  guarantee: the web check only saves a round trip. (§9 Q23)

## 4. Behavior

### 4.1 Agenda (`/agenda`)
1. The professional opens "Agenda Rápida" in the sidebar (or the navigation sheet on narrow screens) and lands on
   `/agenda` (§9 Q15).
2. The agenda opens on today, in the day view on narrow screens and the week view on wide screens (R11). The view and
   the date are kept in the address (for example `?view=day&date=2026-12-01`), so reloading or going back shows the
   same view and day. A missing or unreadable view or date falls back to the default view or to today, without an
   error. Narrow screens have only the day view: `view=week` there shows the day view of that date.
3. The header (Figma `1266:956`) shows "Hoje", previous and next buttons, the heading of the shown period, the "Semana"
   / "Dia" switch and the "Novo agendamento" button. On narrow screens (Figma `1247:2071`) the switch is not shown and
   "Novo agendamento" is a floating button with that name. The page's heading for assistive technology is "Agenda"; it
   is not drawn.
   - Day heading: the weekday and the full date, "terça-feira, 1 de dezembro de 2026". Previous and next are named
     "Dia anterior" and "Próximo dia". On narrow screens the heading is followed by the number of appointments of
     the day ("3 agendamentos", "1 agendamento"), left out when there is none.
   - Week heading: "29 de nov. – 5 de dez. de 2026", or "6 – 12 de dezembro de 2026" when the week is in one month.
     Previous and next are named "Semana anterior" and "Próxima semana". Today's column header is highlighted. The
     en-US forms and a week across two years: §8, "Period headings".
   - Switching between "Dia" and "Semana" keeps the date: the week view shows the week containing it; the day view
     shows that day.
   - "Hoje" shows today in the current view.
   - On narrow screens, a strip under the header shows the seven days, Sunday to Saturday, of the shown day's week,
     with the shown day highlighted and a dot under each day that has an appointment. Selecting a day shows it.
4. The body is a time grid of the whole day (00:00 to 24:00), one column per day. On opening, it is scrolled so that
   08:00 is at the top, or the hour of the earliest appointment of the shown period if that is earlier (§9 Q22). In
   today's column, a line marks the current time, labelled with it ("10:12"), and moves as time passes.
5. Each appointment is a block placed at its start and sized to its duration, showing the service name, the client
   name and its time range ("10:00 – 11:00"); a block too short for the three lines shows the service name only, cut
   with "…". Times follow the user's time-format setting (24-hour "14:30" or 12-hour "2:30 PM"); without it, they
   follow the interface language: 24-hour in pt-BR, 12-hour in en-US. The same holds for every time the agenda, the
   dialog and the popover show (§9 Q21, decided). Every block is a
   link, reachable by keyboard in start-time order, named "<start> – <end>, <service>, <client>". Selecting it opens
   the details popover (4.3).
6. Selecting an empty half-hour of the grid opens the new appointment dialog with that date and start filled in (§9
   Q14). The half-hours start on the hour and at half past. A half-hour is empty only if no appointment overlaps any
   part of it: with an appointment from 10:15 to 10:45, neither the 10:00 nor the 10:30 half-hour is empty or
   selectable. (§9 Q14, decided)
7. While the period loads, the grid shows placeholder blocks (Figma `1267:2342`, `1340:3861`). If the period has no
   appointment, the grid stays visible with a card in its middle (Figma `1267:2085`, `1340:3684`): "Nenhum
   agendamento neste dia" or "Nenhum agendamento nesta semana", and "Clique em um horário livre para agendar.". If
   loading fails, including a later page of the period, no block is shown, and a card (Figma `1340:13107`) shows "Não
   foi possível carregar a agenda." with "Tentar novamente".

### 4.2 New appointment (dialog over `/agenda`)
1. "Novo agendamento" opens the dialog "Novo agendamento" over the agenda (Figma `1267:2596`; narrow `1340:4158`); the
   agenda and the address stay as they are. Data is filled in with the agenda's day: the shown day in the day view; in
   the week view, today if it is in the shown week, otherwise the week's Sunday. Opened from an empty half-hour, Data
   and Início are filled in (4.1 step 6). Início and Fim are otherwise empty.
2. **Cliente \***: a picker, "Buscar cliente" while empty, listing the tenant's active clients by name, with the e-mail
   below each name; more load as the list scrolls. Typing 2 or more characters searches by name, e-mail or phone
   (SPEC-0004 R9); with 1 character it shows "Digite ao menos 2 caracteres para buscar." and does not search.
3. **Serviço \***: a picker, "Escolher serviço" while empty, listing the tenant's active services by name, each with
   its duration (SPEC-0005 R12, "1h 30min") and price ("R$ 150,00"). Typing 2 or more characters searches by name
   (SPEC-0005 R9).
4. **Data \***, **Início \*** and **Fim \***: the date, and the start and end times in hours and minutes, read in the
   device's time zone (R10). Fim is on the date of Início when it is later than Início, and on the next day when it is
   earlier; then "(dia seguinte)" shows next to Fim. Fim equal to Início shows "O fim deve ser diferente do início."
   under Fim. Data has a row of its own, with Início and Fim side by side below it, at every width (Figma `1267:2596`,
   `1340:4158`). _(owner, 2026-12-16)_ _(amended by SPEC-0023: Data is typed by its parts or chosen in a calendar, and
   follows the order of the page's language)_
   Início and Fim show "HH:mm" while empty and place the colon by themselves as digits are typed or erased: 1, 14, 1:40,
   14:00. They take at most four digits and ignore anything else. _(owner, 2026-12-16)_
5. Whenever a service and Início are both chosen, Fim is filled in as Início plus the service's duration, and it is
   filled in again when either changes, until the professional changes Fim. From then on Fim keeps their value (R5).
6. **Observações**: an optional text area, "Opcional" while empty, that takes at most 2000 characters (R17).
7. Once Data, Início and Fim form a valid time, a block "Novo agendamento" with that time range shows in the grid at
   that place, if the date is in the shown period (Figma `1267:2864`). It is not a link and takes no focus.
8. At the same moment the dialog checks that time against the tenant's appointments from its start to its end, loading
   those not already loaded, such as another date or the next day when Fim falls after midnight (R18). If one overlaps, "Horário ocupado: Consulta de retorno, 14:30 – 15:00." shows
   under Início and Fim, both marked invalid, naming the earliest-starting appointment in the way; the preview block
   takes the error style and "Agendar" is disabled (Figma `1267:3132`). The message goes away as soon as the time no
   longer overlaps. If loading that date fails, there is no message and the API decides.
9. If the tenant has no active client, the client picker says "Nenhum cliente ativo. Cadastre um cliente para agendar."
   with a "Cadastrar cliente" link to `/clients`. If it has no active service, the service picker says "Nenhum serviço
   ativo. Cadastre um serviço para agendar." with a "Cadastrar serviço" link to `/services`.
10. **[Agendar]** checks that client, service, date, start and end are filled in and that the end differs from the
    start. Each failing field shows its inline error and no request is sent. Otherwise the dialog sends the client, the
    service, the start, the end and the notes, if any, and the button is disabled with "Agendando…" until the answer.
11. On success, the dialog closes; the agenda shows, in its current view, the period holding the appointment's date,
    with the toast "Agendamento criado" (Figma `1267:3548`); the new block is in the grid.
12. On a conflict (409 `appointment.conflict`, for example when another request took the time first), the dialog
    loads the appointments from the start to the end again and shows the message of step 8. If none of them overlaps, it shows
    "Este horário já está ocupado por outro agendamento." under Início. Every field keeps its value.
13. If the chosen client became inactive or was deleted meanwhile (409 `client.inactive` or 404 `client.not-found`),
    the matching message shows under Cliente, the choice is cleared and the picker reloads. The same holds for the
    service (409 `service.inactive` or 404 `service.not-found`).
14. Any other failure shows the toast "Não foi possível criar o agendamento." and keeps every field.
15. **Voltar**, the close button "Fechar" (×) and Escape close the dialog without saving; the agenda is as it was.
    _(amended by SPEC-0020 R9 and R12: from 1024 px the close button shows "Fechar" and the key "Esc" instead of the
    ×; with the client or service list open, Escape closes only the list; with the calendar of Data open, only the calendar, SPEC-0023)_

There is no extra confirmation dialog before sending: [Agendar] is the confirmation, and RFC §4.2's "confirmação" is
the success toast of step 11 (§9 Q12, decided).

### 4.3 Appointment details (popover over `/agenda`)
1. Selecting a block opens a popover next to it (Figma `1267:3674`; narrow `1340:4038`) and adds `appointment=<id>` to
   the address. Opening an address with `appointment=<id>` opens the agenda on that appointment's date, in the view of
   the address or the default one, with the popover open.
2. The popover shows the status badge ("Agendado" for `scheduled`, "Confirmado" for `confirmed`), the service name as
   its title, the date ("Terça-feira, 1 de dezembro"; the year is added when it is not the current year), the time
   range ("10:00 – 11:00"), the client name and, if any, the notes. An inactive client carries the "Inativo" badge; an
   archived service carries the "Arquivado" badge (R14).
3. There is no "Editar" or "Cancelar agendamento" control in this slice (§2).
4. The close button "Fechar" (×), Escape, or selecting outside the popover closes it and removes `appointment` from the
   address.
5. The popover reads the appointment (the list does not carry notes, R17). While it loads, placeholders show. An
   unknown appointment, or one of another tenant, shows "Agendamento não encontrado."; the agenda then shows today.
   Any other failure shows "Não foi possível carregar o agendamento." with "Tentar novamente".

### 4.4 API behavior
1. **Create.** The professional sends a client, a service, a start, an end and, optionally, notes. Anything else in
   the request, such as a status or a source, is ignored, not refused (§7). The checks run in the order of §6; the
   first failure is the answer. On success the appointment is stored with its status (R7) and returned with 201.
2. **List.** The professional asks for a time range. The answer is one page of appointments overlapping it (R12),
   with a cursor for the next page, without notes (R17).
3. **Read.** The professional asks for one appointment by its id and gets it, with its notes, or 404.

## 5. Permissions and tenant isolation

| Action | Unauthenticated | Member | Owner | Other tenant |
| --- | --- | --- | --- | --- |
| List appointments in a range | 401 | — (post-MVP) | 200, own tenant only | 404 `tenant.not-found` |
| Read an appointment | 401 | — | 200 | 404 `tenant.not-found` |
| Read another tenant's appointment | 401 | — | 404 `appointment.not-found` | — |
| Create an appointment | 401 | — | 201 | 404 `tenant.not-found` |
| Create with a client of another tenant | 401 | — | 404 `client.not-found` (`clientId`) | — |
| Create with a service of another tenant | 401 | — | 404 `service.not-found` (`serviceId`) | — |

"Other tenant" is a caller who is not a member of the tenant in the request; the "another tenant's" rows are the
tenant's own owner naming a record of another tenant. Every action is tenant-scoped and follows `api-convention.md`, "Tenant context": no tenant context returns 400
`tenant.required`; no membership returns 404 `tenant.not-found`; a suspended tenant returns 403 `tenant.inactive`.
Another tenant's appointment, client or service answers exactly as an unknown one, and another tenant's appointments
never affect conflicts (R6). Hiding a control in the UI is not the check: the API enforces all of this (RN-02,
RNF-07).

## 6. Errors

| Situation | Status | `error` key | `field` |
| --- | --- | --- | --- |
| Client missing | 422 | `appointmentClient.required` | `clientId` |
| Client id not a well-formed id | 422 | `appointmentClient.invalid` | `clientId` |
| Service missing | 422 | `appointmentService.required` | `serviceId` |
| Service id not a well-formed id | 422 | `appointmentService.invalid` | `serviceId` |
| Start missing | 422 | `appointmentStart.required` | `startsAt` |
| Start not a valid date-time with offset, or not a whole minute (R9) | 422 | `appointmentStart.invalid` | `startsAt` |
| End missing | 422 | `appointmentEnd.required` | `endsAt` |
| End not a valid date-time with offset, or not a whole minute (R9) | 422 | `appointmentEnd.invalid` | `endsAt` |
| End not later than the start, or more than 24 hours after it (R5) | 422 | `appointmentDuration.invalid` | `endsAt` |
| Notes not a text, or longer than 2000 characters (R17) | 422 | `appointmentNotes.invalid` | `notes` |
| Client unknown or of another tenant | 404 | `client.not-found` (existing) | `clientId` |
| Client inactive | 409 | `client.inactive` | `clientId` |
| Service unknown or of another tenant | 404 | `service.not-found` (existing) | `serviceId` |
| Service inactive | 409 | `service.inactive` | `serviceId` |
| Overlaps another appointment of the tenant (R6) | 409 | `appointment.conflict` | `startsAt` |
| Appointment unknown, malformed id, or of another tenant | 404 | `appointment.not-found` | — |
| Range start missing | 422 | `appointmentFrom.required` | `from` |
| Range start not a valid date-time with offset | 422 | `appointmentFrom.invalid` | `from` |
| Range end missing | 422 | `appointmentTo.required` | `to` |
| Range end not a valid date-time with offset | 422 | `appointmentTo.invalid` | `to` |
| Range end not after its start, or range over 31 days | 422 | `appointmentRange.invalid` | `to` |
| `limit` outside 1–100 or not an integer | 422 | `limit.invalid` (existing) | `limit` |
| Cursor malformed, or issued for another range | 422 | `cursor.invalid` (existing) | `after` |

**Check order for create.** The first failure is the response:
1. Request shape, field by field: client, then service, then start, then end, then the length, then notes
   (`appointmentClient.*`, `appointmentService.*`, `appointmentStart.*`, `appointmentEnd.*`,
   `appointmentDuration.invalid`, `appointmentNotes.invalid`).
2. The client: `client.not-found`, then `client.inactive`.
3. The service: `service.not-found`, then `service.inactive`.
4. `appointment.conflict`, last, because it needs the tenant's other appointments.

**List:** `from`, `to`, the range, `limit`, then `after`. **Read:** 404 only.

Every new key needs pt-BR and en-US copy (§8). The 409 and 404 bodies carry only `error` and `field` (R15); the
dialog names the appointment in the way from the agenda it loads (R18).

## 7. Contract impact

New, non-breaking. Consumer: `apps/web`. Later consumers: the edit/cancel, public link and payments specs.

- **Appointment** (response, also the list item): `id` (UUID); `client` `{ id, name, status: active | inactive }`;
  `service` `{ id, name, durationMinutes, status: active | inactive }`; `startsAt`, `endsAt` (ISO-8601 UTC);
  `status` (`scheduled | confirmed`; `scheduled` is the only value this slice produces; later specs add values, so consumers must tolerate
  unknown ones); `notes` (string or `null`, only on a read, R17); `createdAt`, `updatedAt` (ISO-8601 UTC). `client.name` and `service.name` are the current names.
  `service.durationMinutes` is the service's current duration, which follows later edits; the appointment's own
  length is `endsAt` − `startsAt` (R5).
- **Create request**: `clientId` (UUID), `serviceId` (UUID), `startsAt` and `endsAt` (ISO-8601 date-times with an
  offset or `Z`, whole minutes), `notes?` (string, at most 2000 characters; absent or empty means none). No status,
  plan or source: the server sets them (R7). A body that also carries `status`, `source` or any other key the request
  does not define is accepted, and those keys are ignored, not refused with 422. This follows the existing create
  requests: the client and service create bodies (SPEC-0004 §7, SPEC-0005 §7) drop keys they do not define, and
  refuse a key only where their spec names it (SPEC-0004's `consentAttested.not-allowed` on update). Response 201 with
  the Appointment.
- **List query**: `from`, `to` (ISO-8601 date-times with an offset or `Z`), `limit?`, `after?`. Response
  `{ appointments: Appointment[], nextCursor: string | null }`, each item without `notes`. No total. Sorted by `startsAt`, then `id` (R12).
- **Read**: by id; response 200 with the Appointment.
- Endpoint paths and verbs are set in `/plan`, under the tenant-scoped resource `appointments`.
- **Client** and **Service** responses: no shape change; `hasHistory` is now true for a client or service with an
  appointment (R13).
- The client and service pickers use the existing client and service lists with their status filter `active`
  (SPEC-0006, SPEC-0005 R11): no contract change.
- Data modelling notes for `/plan`, not decisions of this spec: `schema.dbml` `appointments.tenant_id` is `uuid`, but
  tenant IDs are strings (`api-convention.md`, "IDs and dates"; `clients.tenant_id` is `text`); `appointment_status`
  has no `scheduled` value and `appointments.status` defaults to `pending`, while R7 makes professional-created
  appointments `scheduled`; RFC §5 describes the overlap
  guarantee per professional, and `appointments` has no professional column (§9 Q6); `appointments.notes` is plain
  `text`, while R17 encrypts notes as custom-field values are.

## 8. UI states

Design base: the Figma "calendar flow" (§9 Q16). "Dialog" is the new appointment dialog (4.2); "popover" is the
appointment details popover (4.3).

| Screen | State | Behavior | Copy key |
| --- | --- | --- | --- |
| `/agenda` | loading | Grid with placeholder blocks; "Carregando agenda…" announced | `agenda.loading` |
| `/agenda` | empty day | Grid visible; card "Nenhum agendamento neste dia" with "Clique em um horário livre para agendar." (4.1 step 7) | `agenda.empty.day`, `agenda.empty.hint` |
| `/agenda` | empty week | Grid visible; card "Nenhum agendamento nesta semana" with the same hint | `agenda.empty.week`, `agenda.empty.hint` |
| `/agenda` | error (any page of the period) | No block; card "Não foi possível carregar a agenda." + "Tentar novamente" | `agenda.error`, `agenda.retry` |
| `/agenda` | success | Blocks with service, client, time range; header with "Hoje", previous/next, heading, switch (wide) and "Novo agendamento"; current-time line in today's column | `agenda.title`, `agenda.view.day`, `agenda.view.week`, `agenda.nav.today`, `agenda.nav.previousDay`, `agenda.nav.nextDay`, `agenda.nav.previousWeek`, `agenda.nav.nextWeek`, `agenda.block.label`, `agenda.new`, `agenda.now` |
| `/agenda` (narrow) | day | Week strip with dots; heading with the day's count; floating "Novo agendamento" | `agenda.strip.day`, `agenda.dayCount`, `agenda.new` |
| `/agenda` | empty half-hour | Selectable; named "Novo agendamento às {time}" (§9 Q14) | `agenda.slot.new` |
| Dialog | initial | Title, Cliente, Serviço, Data, Início, Fim, Observações; Data filled in (4.2 step 1); "Voltar", [Agendar], close (×) | `appointments.new.title`, `appointments.form.client`, `appointments.form.clientPlaceholder`, `appointments.form.service`, `appointments.form.servicePlaceholder`, `appointments.form.date`, `appointments.form.start`, `appointments.form.end`, `appointments.form.notes`, `appointments.form.notesPlaceholder`, `appointments.form.submit`, `common.back`, `common.close` |
| Dialog | pickers loading | "Carregando clientes…" / "Carregando serviços…" inside the open picker | `appointments.form.clients.loading`, `appointments.form.services.loading` |
| Dialog | picker failed | "Não foi possível carregar os clientes." / "…os serviços." + "Tentar novamente" | `appointments.form.clients.error`, `appointments.form.services.error`, `agenda.retry` |
| Dialog | no active client / service | Message + link (4.2 step 9) | `appointments.form.clients.empty`, `appointments.form.clients.create`, `appointments.form.services.empty`, `appointments.form.services.create` |
| Dialog | search too short / no result | "Digite ao menos 2 caracteres para buscar." / "Nenhum cliente encontrado para “{q}”." / "Nenhum serviço encontrado para “{q}”." | `appointments.form.searchHint`, `appointments.form.clients.noResults`, `appointments.form.services.noResults` |
| Dialog | end on the next day | "(dia seguinte)" next to Fim | `appointments.form.endNextDay` |
| Dialog | end equal to start | Inline under Fim | `validation.appointmentEnd.sameAsStart` |
| Dialog | preview | Block "Novo agendamento" with the time range in the grid (4.2 step 7) | `agenda.new` |
| Dialog | time taken | Inline under Início and Fim; preview in the error style; [Agendar] disabled (4.2 step 8) | `validation.appointment.conflictWith` |
| Dialog | missing fields | Inline errors under each empty field; no request | `validation.appointmentClient.required`, `validation.appointmentService.required`, `validation.appointmentDate.required`, `validation.appointmentTime.required`, `validation.appointmentEnd.required` |
| Dialog | sending | [Agendar] disabled, "Agendando…" | `appointments.form.saving` |
| Dialog | conflict from the API | Message of "time taken", or the generic one under Início; fields kept (4.2 step 12) | `validation.appointment.conflictWith`, `validation.appointment.conflict` |
| Dialog | client or service gone | Inline under the field; choice cleared; picker reloads | `validation.client.inactive`, `validation.client.not-found`, `validation.service.inactive`, `validation.service.not-found` |
| Dialog | other failure | Toast; fields kept | `appointments.create.error` |
| Dialog | success | Dialog closes; period of the appointment's date; toast | `appointments.toast.created` |
| Popover | loading | Placeholders | `appointments.view.loading` |
| Popover | success | Status badge, service title, date, time range, client, notes; badges for an inactive client or archived service; close (×) | `appointments.status.scheduled`, `appointments.status.confirmed`, `appointments.view.date`, `appointments.view.time`, `appointments.view.client`, `appointments.view.notes`, `clients.list.inactiveBadge`, `services.list.inactiveBadge`, `common.close` |
| Popover | not found | "Agendamento não encontrado." | `validation.appointment.not-found` |
| Popover | error | "Não foi possível carregar o agendamento." + "Tentar novamente" | `appointments.view.error`, `agenda.retry` |

There is no disabled state beyond [Agendar] while sending or while the time is taken. Copy (pt-BR / en-US):
- `agenda.title`: "Agenda" / "Schedule" (heading for assistive technology); `agenda.new`: "Novo agendamento" / "New
  appointment"
- `agenda.view.day`: "Dia" / "Day"; `agenda.view.week`: "Semana" / "Week"; `agenda.nav.today`: "Hoje" / "Today"
- `agenda.nav.previousDay`: "Dia anterior" / "Previous day"; `agenda.nav.nextDay`: "Próximo dia" / "Next day"
- `agenda.nav.previousWeek`: "Semana anterior" / "Previous week"; `agenda.nav.nextWeek`: "Próxima semana" / "Next
  week"
- `agenda.now`: "Agora, {time}" / "Now, {time}" (name of the current-time line; the line shows only the time)
- `agenda.dayCount`: "{count, plural, one {# agendamento} other {# agendamentos}}" / "{count, plural, one {#
  appointment} other {# appointments}}"
- `agenda.strip.day`: "{date}" / "{date}", with ", com agendamentos" / ", has appointments" when it carries a dot
- `agenda.loading`: "Carregando agenda…" / "Loading schedule…"
- `agenda.empty.day`: "Nenhum agendamento neste dia" / "No appointments on this day"
- `agenda.empty.week`: "Nenhum agendamento nesta semana" / "No appointments this week"
- `agenda.empty.hint`: "Clique em um horário livre para agendar." / "Select a free time to book."
- `agenda.error`: "Não foi possível carregar a agenda." / "Couldn't load the schedule."; `agenda.retry`: "Tentar
  novamente" / "Try again"
- `agenda.block.label`: "{start} – {end}, {service}, {client}" (both languages)
- `agenda.slot.new`: "Novo agendamento às {time}" / "New appointment at {time}"
- `appointments.new.title`: "Novo agendamento" / "New appointment"
- `appointments.form.client`: "Cliente" / "Client"; `.clientPlaceholder`: "Buscar cliente" / "Search client";
  `.service`: "Serviço" / "Service"; `.servicePlaceholder`: "Escolher serviço" / "Choose service"; `.date`: "Data" /
  "Date"; `.start`: "Início" / "Start"; `.end`: "Fim" / "End"; `.notes`: "Observações" / "Notes";
  `.notesPlaceholder`: "Opcional" / "Optional". `.timePlaceholder` (Início and Fim): "HH:mm" in both. Required fields carry " *" after the label, as in Figma.
- `appointments.form.endNextDay`: "(dia seguinte)" / "(next day)"
- `appointments.form.submit`: "Agendar" / "Book"; `appointments.form.saving`: "Agendando…" / "Booking…"
- "Voltar" and the close button use the existing shared keys `common.back`: "Voltar" / "Back" and `common.close`:
  "Fechar" / "Close"
- `appointments.form.searchHint`: "Digite ao menos 2 caracteres para buscar." / "Type at least 2 characters to search."
- `appointments.form.clients.loading`: "Carregando clientes…" / "Loading clients…"; `.services.loading`: "Carregando
  serviços…" / "Loading services…"
- `appointments.form.clients.error`: "Não foi possível carregar os clientes." / "Couldn't load clients.";
  `.services.error`: "Não foi possível carregar os serviços." / "Couldn't load services."
- `appointments.form.clients.empty`: "Nenhum cliente ativo. Cadastre um cliente para agendar." / "No active clients.
  Add a client to book."; `.clients.create`: "Cadastrar cliente" / "Add client"
- `appointments.form.services.empty`: "Nenhum serviço ativo. Cadastre um serviço para agendar." / "No active services.
  Add a service to book."; `.services.create`: "Cadastrar serviço" / "Add service"
- `appointments.form.clients.noResults`: "Nenhum cliente encontrado para “{q}”." / "No clients found for “{q}”.";
  `.services.noResults`: "Nenhum serviço encontrado para “{q}”." / "No services found for “{q}”."
- `appointments.toast.created`: "Agendamento criado" / "Appointment created"
- `appointments.create.error`: "Não foi possível criar o agendamento." / "Couldn't create the appointment."
- `appointments.status.scheduled`: "Agendado" / "Scheduled"; `appointments.status.confirmed`: "Confirmado" /
  "Confirmed"
- `appointments.view.loading`: "Carregando agendamento…" / "Loading appointment…"; `.error`: "Não foi possível
  carregar o agendamento." / "Couldn't load the appointment."
- `appointments.view.date`: "Data" / "Date"; `.time`: "Horário" / "Time"; `.client`: "Cliente" / "Client"; `.notes`:
  "Observações" / "Notes" (names of the popover's icons, not drawn)
- `validation.appointmentClient.required`: "Escolha um cliente." / "Choose a client."; `.invalid`: "Cliente inválido."
  / "Invalid client."
- `validation.appointmentService.required`: "Escolha um serviço." / "Choose a service."; `.invalid`: "Serviço
  inválido." / "Invalid service."
- `validation.appointmentStart.required`: "Informe a data e o início." / "Enter the date and start time."; `.invalid`:
  "Data ou início inválido." / "Invalid date or start time."
- `validation.appointmentEnd.required`: "Informe o fim." / "Enter the end time."; `.invalid`: "Fim inválido." /
  "Invalid end time."; `.sameAsStart`: "O fim deve ser diferente do início." / "The end must differ from the start."
  (form only)
- `validation.appointmentDuration.invalid`: "O agendamento deve terminar depois do início e durar no máximo 24
  horas." / "The appointment must end after it starts and last at most 24 hours."
- `validation.appointmentNotes.invalid`: "Use no máximo 2000 caracteres." / "Use at most 2000 characters."
- `validation.appointmentDate.required`: "Informe a data." / "Enter the date."; `validation.appointmentTime.required`:
  "Informe o início." / "Enter the start time." (form only; the API answers `appointmentStart.*`)
- `validation.appointment.conflictWith`: "Horário ocupado: {service}, {start} – {end}." / "Time taken: {service},
  {start} – {end}."
- `validation.appointment.conflict`: "Este horário já está ocupado por outro agendamento." / "This time overlaps
  another appointment."
- `validation.appointment.not-found`: "Agendamento não encontrado." / "Appointment not found."
- `validation.client.inactive`: "Este cliente está inativo. Escolha outro." / "This client is inactive. Choose
  another."
- `validation.service.inactive`: "Este serviço está arquivado. Escolha outro." / "This service is archived. Choose
  another."
- `validation.client.not-found` and `validation.service.not-found` exist: "Cliente não encontrado." / "Client not
  found."; "Serviço não encontrado." / "Service not found."
- `validation.appointmentFrom.required` / `.invalid`, `validation.appointmentTo.required` / `.invalid`,
  `validation.appointmentRange.invalid`: "Período inválido." / "Invalid period." (not shown on a screen in normal use)

**Period headings** (4.1 step 3) are dates written in the interface language, not copy keys. The day heading is the
weekday and the full date. The week heading follows Figma ("8 – 14 de março de 2026"): when both days are in the same
month, the month and year are written once, at the end; when the months differ, each day carries its abbreviated
month and the year is written once, at the end; when the years differ, each day carries its own year. The popover's
date (4.3 step 2) is the weekday, day and month, with the year only when it is not the current year.

| Heading | pt-BR | en-US |
| --- | --- | --- |
| Day | "terça-feira, 1 de dezembro de 2026" | "Tuesday, December 1, 2026" |
| Week, two months | "29 de nov. – 5 de dez. de 2026" | "Nov 29 – Dec 5, 2026" |
| Week, one month | "6 – 12 de dezembro de 2026" | "Dec 6 – 12, 2026" |
| Week across two years | "27 de dez. de 2026 – 2 de jan. de 2027" | "Dec 27, 2026 – Jan 2, 2027" |
| Popover, current year | "Terça-feira, 1 de dezembro" | "Tuesday, December 1" |

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~Which time zone defines "today", a day and a week, and how is the time typed in the form read? The RFC never names a time zone, `tenants` has no time zone, and Brazil has four.~~ | **Decided (owner, 2026-12-14):** the device's time zone (R10): the API speaks only in points in time, and the web turns days and typed times into them. A tenant time zone (a setting, with a screen to set it) is proposed in the availability spec, which weekly availability (RF-18) and the public link need; the agenda switches to it then. | — |
| 2 | ~~Is this the right first slice: day/week view + create + conflict prevention + read-only appointment screen, with edit/cancel, availability (RF-18, RF-19), time blocks (RF-25), public link (RF-23, RF-24), payments (RF-26 to RF-29) and client history (RF-10) as separate future specs? RFC §3.1 lists "Configuração de agenda" before "Agendamento manual". Until edit/cancel ships, a wrong appointment cannot be fixed or removed in the UI, and the mockup's "Editar" and "Deletar Agenda" are not shown.~~ | **Decided (owner, 2026-12-14):** Yes. Next, in order: edit/cancel (so mistakes can be fixed), availability, time blocks, public link, payments, client history. No spec numbers are reserved. | — |
| 3 | ~~What status does an appointment created by the professional get? The RFC only says public-link requests start pending (RN-11); `schema.dbml` defaults to `pending`.~~ | **Decided (owner, 2026-12-14):** `scheduled` ("Agendado"), a state waiting for confirmation (R7). The status enum also holds `confirmed`. Letting the professional choose in settings which status new appointments start with is post-MVP; the server picks the initial status in one place so the setting needs no contract change. | — |
| 4 | ~~RF-20 lists "cliente, serviço, data e horário", no end. Is the end always start + service duration, fixed at creation, with no way to type another end? RF-11 calls the duration "estimada".~~ | **Decided (owner, 2026-12-14), then superseded by Q23 (owner, 2026-12-14):** the end is filled in from the service duration and can be changed; it must be later than the start and at most 24 hours after it. | — |
| 5 | ~~Do back-to-back appointments conflict (one ends 11:00, the next starts 11:00)?~~ | **Decided (owner, 2026-12-14):** No: an appointment occupies [start, end) (R6). | — |
| 6 | ~~RN-10 and RFC §5 speak of "o mesmo profissional"; `appointments` has no professional column, and the MVP has one user per tenant (RF-05).~~ | **Decided (owner, 2026-12-14):** Conflicts are per tenant now (R6). Per professional when multi-user (RF-05) arrives, in its own spec. | — |
| 7 | ~~May the professional create an appointment in the past? The RFC is silent.~~ | **Decided (owner, 2026-12-14):** Yes, to record a session that already happened and then its payment (R8). | — |
| 8 | ~~Must the start be a whole minute? Any minute, or a 5-minute step?~~ | **Decided (owner, 2026-12-14):** Any whole minute; seconds and fractions refused (R9). | — |
| 9 | ~~Which day does the week start on, and which view opens by default?~~ | **Decided (owner, 2026-12-14):** Sunday (pt-BR and en-US convention; `availability_rules.day_of_week` 0 = Sunday). Day view on narrow screens, week view on wide (R11). | — |
| 10 | ~~Longest range a list may ask for?~~ | **Decided (owner, 2026-12-14):** 31 days: more than a week (room for a future month view), small enough for RNF-02 (R12). | — |
| 11 | ~~Status and key for an inactive client or service, and for a client or service of another tenant sent in the create body.~~ | **Decided (owner, 2026-12-14):** Inactive: 409 `client.inactive` / `service.inactive` with the field, as other state conflicts (`client.has-history`). Unknown or other tenant: 404 `client.not-found` / `service.not-found` with the field, so another tenant's id is indistinguishable from an unknown one. | — |
| 12 | ~~**Conflict between the RFC and this spec.** RN-25 says "Operações que afetam agenda … devem passar por validação adicional antes de serem concluídas", and for a reversible operation that means "um diálogo de confirmação obrigatório". RFC §4.2 ("Cobertura de Telas do MVP") lists "erro/confirmação" as the states of "Agendamento manual". Creating an appointment affects the agenda, so both can be read as asking for a confirmation dialog before saving, while 4.2 step 10 sends the request when [Agendar] is pressed, with no dialog. On the other side: RN-25's examples of reversible operations are "cancelar agendamento" and "editar pagamento", not creating; "confirmação" in RFC §4.2 may mean the success confirmation (the toast of 4.2 step 11); and the KPI is "< 5 cliques". Does creating an appointment need a confirmation dialog?~~ | **Decided (owner, 2026-12-14):** No dialog: [Agendar] is the confirmation (label per §9 Q23 (e)), and RFC §4.2's "confirmação" is the success toast. Cancel (future spec) gets the RN-25 dialog. | — |
| 13 | ~~The mockup (RFC §4.2, `telas-principais.png`, "agendas (add/edit)") shows a location ("Escritório, Rua Dharma, 108"); `schema.dbml` has `notes`. Neither is in RF-20.~~ | **Decided (owner, 2026-12-14), then superseded by Q23 (owner, 2026-12-14):** "Observações" is in this slice, optional, at most 2000 characters, encrypted at rest like form answers. The location stays out. | — |
| 14 | ~~To approach the KPI "< 5 cliques", may selecting an empty half-hour open the form with date and time filled in?~~ | **Decided (owner, 2026-12-14):** Yes (4.1 step 6). A half-hour is empty only if no appointment overlaps any part of it, so one partly covered (for example by an appointment from 10:15 to 10:45) is not selectable. | — |
| 15 | ~~The sidebar's "Agenda" group has one disabled entry, "Agenda Rápida". Rename it "Agenda"? SPEC-0008 AC-0008-40 expects "Agenda Rápida", and SPEC-0008 §2 leaves the entries as built.~~ | **Decided (owner, 2026-12-14):** Keep "Agenda Rápida" and make it open `/agenda`. Renaming needs a SPEC-0008 amendment. | — |
| 16 | ~~Agenda and new-appointment mockups are "Pendente (mockup dedicado)" (RFC §4.2, "Cobertura de Telas do MVP"); only the appointment detail exists, in the mobile overview.~~ | **Decided (owner, 2026-12-14):** the Figma file is the design base. The "calendar flow" sections already exist: web `1266:955` (week `1266:956`, day `1266:2123`, month `1266:1330`, empty `1267:2085`, loading `1267:2342`, error `1340:13107`, new `1267:2596`, new filled `1267:2864`, new conflict `1267:3132`, new success `1267:3548`, details `1267:3674`) and mobile `1247:1609` (day `1247:2071`, empty `1340:3684`, loading `1340:3861`, details `1340:4038`, new `1340:4158`, month `1247:1610`). Where the frames and this spec disagree, see §9 Q23. | — |
| 17 | ~~Once availability and time blocks exist: is a manual appointment outside availability refused (RFC §3.3.3 "impede horários … fora da janela configurada") or allowed (RN-09 only restricts the public link)? Blocked times are refused (RN-10).~~ | **Decided (owner, 2026-12-14):** not refused. A manual appointment outside the configured availability is allowed after a dialog warns that the time is outside availability, and the professional confirms. Blocked times stay refused (RN-10). The availability spec specifies the dialog and its copy; this slice has no availability (R16). | — |
| 18 | ~~Which statuses block conflicts once cancelled appointments and pending public-link requests exist (RN-11, Fluxo 1)?~~ | **Decided (owner, 2026-12-14):** Decide in the edit/cancel and public link specs. Here every stored appointment counts (R6). | — |
| 19 | ~~SPEC-0010 is a Draft. Who adds appointments to its R1 and R7?~~ | **Decided (owner, 2026-12-14):** SPEC-0010 §2's rule for tenant data that does not exist yet (§2 Dependencies): this spec adds them if SPEC-0010 is implemented first; otherwise SPEC-0010's lists are amended before SPEC-0010 is implemented. SPEC-0010 is not in `depends_on`. AC-0014-104, which applied in only one of the two orders, is withdrawn. | — |
| 20 | ~~RNF-23 says at most 50 records per page; `api-convention.md` allows `limit` 1–100, default 50.~~ | **Decided (owner, 2026-12-14):** Follow `api-convention.md`, as the client and service lists do. Align RNF-23 editorially. | — |
| 21 | ~~The mockup shows "10:12 PM" on a Portuguese screen.~~ | **Decided (owner, 2026-12-14):** the time format is a user setting, 24-hour or 12-hour (owner requirement). Until the setting exists, and when it is unset, times follow the interface language: 24-hour in pt-BR, 12-hour in en-US. The setting and its storage belong to SPEC-0011 (profile, §9 Q19 there); this spec shows times by it (4.1 step 5). | — |
| 22 | ~~Where does the 24-hour grid start scrolled?~~ | **Decided (owner, 2026-12-14):** 08:00, or the earliest appointment's hour if earlier (4.1 step 4). | — |
| 23 | ~~**Conflict between the Figma "calendar flow" and this spec.** The frames show: the new appointment form as a dialog over the agenda (`1267:2864`), not a `/agenda/new` page; an editable end time ("Fim"), against R5 and Q4; an "Observações" field, against Q13; a month view ("Mês"), against R11; buttons "Voltar" / "Agendar" instead of Cancelar / [Salvar]; a dashed amber block style for a non-confirmed appointment. Which one wins for each?~~ | **Decided (owner, 2026-12-14):** (a) the form is a dialog over the agenda, as in Figma; no `/agenda/new` page. (b) "Fim" is filled in from the service duration and editable; later than the start, at most 24 hours after it, whole minutes (supersedes Q4). (c) "Observações" is included: optional, at most 2000 characters, encrypted at rest like form answers (supersedes Q13). (d) No month view in this slice; it gets its own spec. (e) Figma is the base for labels and states ("Voltar" / "Agendar"). (f) The appointment details are a popover over the agenda, as in Figma, opened again from `appointment=<id>` in the address; no `/agenda/<id>` page. (g) Before sending, the dialog names the appointment in the way by service and time ("Horário ocupado: …") and disables "Agendar"; the API's 409 stays the guarantee and its body is unchanged. (h) The preview block in the grid is included. | — |
| 24 | ~~How is Data chosen? Figma draws a calendar icon in the field (`1267:2596`); today the date is only typed.~~ | **Decided (owner, 2026-12-16):** a date picker like JollyUI's, where the date can be picked by click or typed, in its own spec: SPEC-0023. | — |

## 10. Acceptance criteria

Unless stated: tenant "studio-ana" has the active client "Bia Lima" (e-mail "bia@example.com") and the active service
"Sessão individual" (60 minutes); "studio-bia" is another tenant with its own owner; offsets of -03:00 are
America/Sao_Paulo. "Creates an appointment at T" means a create request with that client, that service, startsAt T,
endsAt T plus the service's duration and no notes; "from T1 to T2" sets startsAt and endsAt. UI criteria assume a
device in America/Sao_Paulo and a wide screen unless stated; "the dialog" is the new appointment dialog (4.2) and "the
popover" the appointment details popover (4.3).

Test dates are fixed relative to a test clock that the tests set, never the real date: unless a criterion states
another "today", the clock reads 2026-11-27 12:00 in America/Sao_Paulo, so the December 2026 dates of the criteria
stay in the future whenever the tests run.

### Agreed criteria

These follow from the RFC, existing specs, `api-convention.md`, the Figma "calendar flow" and the owner's decisions in
§9 (the week starting on Sunday, the device time zone, among others).

```gherkin
AC-0014-01
Given tenant "studio-ana" with no appointments
When  its owner creates an appointment at "2026-12-01T10:00:00-03:00"
Then  the response is 201 with client.name "Bia Lima", service.name "Sessão individual" and startsAt "2026-12-01T13:00:00.000Z"
And   the tenant has exactly one appointment
```

```gherkin
AC-0014-02
Given the owner of "studio-ana" just created an appointment at "2026-12-01T10:00:00-03:00"
When  they list appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list holds that appointment
```

```gherkin
AC-0014-03
Given an owner of "studio-ana"
When  they create an appointment without clientId
Then  the response is 422 with { "error": "appointmentClient.required", "field": "clientId" }
```

```gherkin
AC-0014-04
Given an owner of "studio-ana"
When  they create an appointment with clientId "abc"
Then  the response is 422 with { "error": "appointmentClient.invalid", "field": "clientId" }
```

```gherkin
AC-0014-05
Given an owner of "studio-ana"
When  they create an appointment without serviceId
Then  the response is 422 with { "error": "appointmentService.required", "field": "serviceId" }
```

```gherkin
AC-0014-06
Given an owner of "studio-ana"
When  they create an appointment with serviceId "abc"
Then  the response is 422 with { "error": "appointmentService.invalid", "field": "serviceId" }
```

```gherkin
AC-0014-07
Given an owner of "studio-ana"
When  they create an appointment without startsAt
Then  the response is 422 with { "error": "appointmentStart.required", "field": "startsAt" }
```

```gherkin
AC-0014-08
Given an owner of "studio-ana"
When  they create an appointment at "2026-12-01T10:00:00" (no offset)
Then  the response is 422 with { "error": "appointmentStart.invalid", "field": "startsAt" }
```

```gherkin
AC-0014-09
Given an owner of "studio-ana"
When  they create an appointment at "2026-02-30T10:00:00-03:00"
Then  the response is 422 with { "error": "appointmentStart.invalid", "field": "startsAt" }
```

```gherkin
AC-0014-10
Given an owner of "studio-ana"
When  they create an appointment with neither clientId nor startsAt
Then  the response is 422 with { "error": "appointmentClient.required", "field": "clientId" }
```

```gherkin
AC-0014-11
Given an owner of "studio-ana"
When  they create an appointment with a well-formed clientId that matches no client
Then  the response is 404 with { "error": "client.not-found", "field": "clientId" }
And   the tenant has no appointment
```

```gherkin
AC-0014-12
Given tenant "studio-bia" has a client "Caio Reis"
When  the owner of "studio-ana" creates an appointment with the id of "Caio Reis"
Then  the response is 404 with { "error": "client.not-found", "field": "clientId" }
And   neither tenant has an appointment
```

```gherkin
AC-0014-13
Given tenant "studio-bia" has a service "Massagem"
When  the owner of "studio-ana" creates an appointment with client "Bia Lima" and the id of "Massagem"
Then  the response is 404 with { "error": "service.not-found", "field": "serviceId" }
And   neither tenant has an appointment
```

```gherkin
AC-0014-14
Given "studio-ana" has an inactive client "Davi Melo"
When  its owner creates an appointment with client "Davi Melo"
Then  the response is 409 with { "error": "client.inactive", "field": "clientId" }
```

```gherkin
AC-0014-15
Given "studio-ana" has an archived service "Avaliação antiga"
When  its owner creates an appointment with service "Avaliação antiga"
Then  the response is 409 with { "error": "service.inactive", "field": "serviceId" }
```

```gherkin
AC-0014-16
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  its owner creates an appointment at "2026-12-01T10:30:00-03:00"
Then  the response is 409 with exactly { "error": "appointment.conflict", "field": "startsAt" }
And   the tenant still has exactly one appointment
```

```gherkin
AC-0014-17
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
And   an active service "Sessão longa" of 180 minutes
When  its owner creates an appointment with service "Sessão longa" at "2026-12-01T09:00:00-03:00"
Then  the response is 409 with { "error": "appointment.conflict", "field": "startsAt" }
```

```gherkin
AC-0014-18
Given "studio-ana" has no appointment on 2026-12-01
When  its owner sends two create requests at the same moment, at "2026-12-01T10:00:00-03:00" and at "2026-12-01T10:30:00-03:00"
Then  exactly one response is 201
And   the other is 409 with { "error": "appointment.conflict", "field": "startsAt" }
And   the tenant has exactly one appointment on 2026-12-01
```

```gherkin
AC-0014-19
Given "studio-bia" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  the owner of "studio-ana" creates an appointment at "2026-12-01T10:00:00-03:00"
Then  the response is 201
```

```gherkin
AC-0014-20
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
And   an inactive client "Davi Melo"
When  its owner creates an appointment with client "Davi Melo" at "2026-12-01T10:00:00-03:00"
Then  the response is 409 with { "error": "client.inactive", "field": "clientId" }
```

```gherkin
AC-0014-21
Given a request with no access token
When  it lists appointments of "studio-ana"
Then  the response is 401
```

```gherkin
AC-0014-22
Given an authenticated owner
When  they list appointments without a tenant context
Then  the response is 400 with { "error": "tenant.required" }
```

```gherkin
AC-0014-23
Given the owner of "studio-bia", who is not a member of "studio-ana"
When  they create an appointment in "studio-ana"
Then  the response is 404 with { "error": "tenant.not-found" }
And   "studio-ana" has no appointment
```

```gherkin
AC-0014-24
Given tenant "studio-ana" is suspended
When  its owner lists appointments
Then  the response is 403 with { "error": "tenant.inactive" }
```

```gherkin
AC-0014-25
Given "studio-ana" has appointments starting at 15:00, 09:00 and 11:00 on 2026-12-01 and one at 09:00 on 2026-12-02 (all -03:00)
When  its owner lists appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list holds exactly the three of 2026-12-01, in the order 09:00, 11:00, 15:00
```

```gherkin
AC-0014-26
Given "studio-ana" has an appointment from "2026-11-30T23:00:00-03:00" to "2026-12-01T00:00:00-03:00"
When  its owner lists appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list is empty
```

```gherkin
AC-0014-27
Given "studio-ana" has an appointment from "2026-12-02T00:00:00-03:00" to "2026-12-02T01:00:00-03:00"
When  its owner lists appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list is empty
```

```gherkin
AC-0014-28
Given "studio-ana" has an appointment from "2026-11-30T23:30:00-03:00" to "2026-12-01T00:30:00-03:00"
When  its owner lists appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list holds that appointment
```

```gherkin
AC-0014-29
Given "studio-ana" and "studio-bia" each have an appointment at "2026-12-01T10:00:00-03:00"
When  the owner of "studio-ana" lists appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list holds only the appointment of "studio-ana"
```

```gherkin
AC-0014-30
Given an owner of "studio-ana"
When  they list appointments with to "2026-12-02T00:00:00-03:00" and no from
Then  the response is 422 with { "error": "appointmentFrom.required", "field": "from" }
```

```gherkin
AC-0014-31
Given an owner of "studio-ana"
When  they list appointments with from "ontem" and a valid to
Then  the response is 422 with { "error": "appointmentFrom.invalid", "field": "from" }
```

```gherkin
AC-0014-32
Given an owner of "studio-ana"
When  they list appointments with from "2026-12-01T00:00:00-03:00" and no to
Then  the response is 422 with { "error": "appointmentTo.required", "field": "to" }
```

```gherkin
AC-0014-140
Given an owner of "studio-ana"
When  they list appointments with from "2026-12-01T00:00:00-03:00" and to "amanhã"
Then  the response is 422 with { "error": "appointmentTo.invalid", "field": "to" }
```

```gherkin
AC-0014-33
Given an owner of "studio-ana"
When  they list appointments from "2026-12-01T00:00:00-03:00" to "2026-12-01T00:00:00-03:00"
Then  the response is 422 with { "error": "appointmentRange.invalid", "field": "to" }
```

```gherkin
AC-0014-34
Given "studio-ana" has 60 appointments between "2026-12-01T00:00:00-03:00" and "2026-12-08T00:00:00-03:00"
When  its owner lists that range without limit, then asks for the page after the returned nextCursor
Then  the first page holds 50 appointments and a non-null nextCursor
And   the second page holds 10 appointments and nextCursor null
And   the 60 appointments appear once each, in start-time order
```

```gherkin
AC-0014-35
Given an owner of "studio-ana"
When  they list appointments for a valid range with limit 0
Then  the response is 422 with { "error": "limit.invalid", "field": "limit" }
```

```gherkin
AC-0014-36
Given a non-null nextCursor returned for the range from "2026-12-01T00:00:00-03:00" to "2026-12-08T00:00:00-03:00"
When  the owner lists the range from "2026-12-02T00:00:00-03:00" to "2026-12-09T00:00:00-03:00" with that cursor
Then  the response is 422 with { "error": "cursor.invalid", "field": "after" }
```

```gherkin
AC-0014-37
Given "studio-ana" has an appointment with "Bia Lima" and "Sessão individual" from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  its owner reads it by its id
Then  the response is 200 with client { name "Bia Lima", status "active" }, service { name "Sessão individual", durationMinutes 60, status "active" }, startsAt "2026-12-01T13:00:00.000Z" and endsAt "2026-12-01T14:00:00.000Z"
```

```gherkin
AC-0014-38
Given "studio-bia" has an appointment
When  the owner of "studio-ana" reads it by its id
Then  the response is 404 with { "error": "appointment.not-found" }
```

```gherkin
AC-0014-39
Given an owner of "studio-ana"
When  they read the appointment with id "abc"
Then  the response is 404 with { "error": "appointment.not-found" }
```

```gherkin
AC-0014-40
Given client "Bia Lima" has one appointment
When  the owner deletes "Bia Lima" with the correct typed name
Then  the response is 409 with { "error": "client.has-history" }
And   "Bia Lima" still exists
```

```gherkin
AC-0014-41
Given service "Sessão individual" has one appointment
When  the owner deletes "Sessão individual" with the correct typed name
Then  the response is 409 with { "error": "service.has-history" }
And   "Sessão individual" still exists
```

```gherkin
AC-0014-42
Given client "Bia Lima" has one appointment
When  the owner reads "Bia Lima"
Then  the response has hasHistory true
```

```gherkin
AC-0014-43
Given "Bia Lima" has an appointment at "2026-12-01T10:00:00-03:00"
When  the owner inactivates "Bia Lima" and then lists appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the list holds that appointment with client.status "inactive"
```

```gherkin
AC-0014-44
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  its owner creates an appointment at "2026-12-01T10:30:00-03:00" and the request is refused
Then  no application log line or error-tracking event written for that request contains "Bia Lima" or "bia@example.com"
```

```gherkin
AC-0014-45
Given the owner opens /agenda and the appointments have not arrived yet
When  the page renders
Then  the grid shows placeholder blocks
And   "Carregando agenda…" with copy key agenda.loading is announced
```

```gherkin
AC-0014-46
Given "studio-ana" has no appointment on 2026-12-01
When  the owner opens /agenda?view=day&date=2026-12-01
Then  the grid is shown with a card reading "Nenhum agendamento neste dia" (agenda.empty.day)
And   the card reads "Clique em um horário livre para agendar." (agenda.empty.hint)
```

```gherkin
AC-0014-47
Given "studio-ana" has no appointment from 2026-11-29 to 2026-12-05
When  the owner opens /agenda?view=week&date=2026-12-01
Then  the grid is shown with a card reading "Nenhum agendamento nesta semana" (agenda.empty.week)
```

```gherkin
AC-0014-48
Given listing appointments fails
When  the owner opens /agenda
Then  no block is shown
And   "Não foi possível carregar a agenda." with copy key agenda.error is shown with "Tentar novamente" (agenda.retry)
```

```gherkin
AC-0014-49
Given the agenda shows the error of AC-0014-48 and listing now succeeds
When  the owner presses "Tentar novamente"
Then  the agenda shows the period's appointments
```

```gherkin
AC-0014-50
Given an appointment with "Bia Lima" and "Sessão individual" from 10:00 to 11:00 on 2026-12-01
When  the owner opens /agenda?view=day&date=2026-12-01 in pt-BR
Then  a block reads "10:00 – 11:00", "Sessão individual" and "Bia Lima"
And   it is a link named "10:00 – 11:00, Sessão individual, Bia Lima"
```

```gherkin
AC-0014-51
Given the owner is on /agenda?view=day&date=2026-12-01
When  they press "Próximo dia"
Then  the heading reads "quarta-feira, 2 de dezembro de 2026"
And   the address holds view=day and date=2026-12-02
```

```gherkin
AC-0014-52
Given today is 2026-11-27 and the owner is on /agenda?view=day&date=2026-12-01
When  they press "Hoje"
Then  the day view shows 2026-11-27
```

```gherkin
AC-0014-53
Given the owner is on /agenda?view=week&date=2026-12-01
When  they press "Próxima semana"
Then  the heading reads "6 – 12 de dezembro de 2026"
And   the address holds view=week and a date in that week
```

```gherkin
AC-0014-54
Given the owner is on /agenda?view=day&date=2026-12-01
When  they choose "Semana"
Then  the week view shows 2026-11-29 to 2026-12-05
```

```gherkin
AC-0014-55
Given the owner is on /agenda?view=week&date=2026-12-01
When  they reload the page
Then  the week view of 2026-11-29 to 2026-12-05 is shown again
```

```gherkin
AC-0014-56
Given today is 2026-11-27 on a narrow screen
When  the owner opens /agenda?view=month&date=2026-13-45
Then  the day view of 2026-11-27 is shown
And   no error message is shown
```

```gherkin
AC-0014-57
Given the agenda shows an appointment's block
When  the owner selects the block
Then  the popover of that appointment opens next to it
And   the address holds appointment=<that appointment's id>
```

```gherkin
AC-0014-58
Given the period has 60 appointments and the second page of the list fails
When  the owner opens /agenda?view=week&date=2026-12-01
Then  no block is shown
And   the error state of agenda.error is shown
```

```gherkin
AC-0014-59
Given the week of 2026-11-29 has 60 appointments
When  the owner opens /agenda?view=week&date=2026-12-01 and every page succeeds
Then  60 blocks are shown
```

```gherkin
AC-0014-60
Given the day 2026-12-01 has appointments at 15:00 and 09:00
When  the owner moves the keyboard focus through the day view
Then  the 09:00 block receives focus before the 15:00 block
```

```gherkin
AC-0014-61
Given the owner is on /agenda?view=day&date=2026-12-01
When  they press "Novo agendamento"
Then  the dialog "Novo agendamento" opens with Data 01/12/2026 and Início and Fim empty
And   the address is still /agenda?view=day&date=2026-12-01
```

```gherkin
AC-0014-62
Given the owner is on /agenda?view=week&date=2026-12-10 and today is 2026-11-27
When  they press "Novo agendamento"
Then  the dialog opens with Data 06/12/2026, the Sunday of the shown week
```

```gherkin
AC-0014-63
Given "studio-ana" has active clients "Bia Lima" and "Ana Prado" and an inactive client "Davi Melo"
When  the owner opens the Cliente picker
Then  it lists "Ana Prado" then "Bia Lima", each with its e-mail, and not "Davi Melo"
```

```gherkin
AC-0014-64
Given "studio-ana" has active clients "Bia Lima" (e-mail "bia@example.com") and "Ana Prado" (e-mail "ana.prado@example.com")
And   the Cliente picker is open
When  the owner types "bi"
Then  it lists "Bia Lima" and not "Ana Prado"
```

```gherkin
AC-0014-65
Given the Cliente picker is open
When  the owner types "b"
Then  it shows "Digite ao menos 2 caracteres para buscar." with copy key appointments.form.searchHint
And   no search request is sent
```

```gherkin
AC-0014-66
Given "studio-ana" has the active service "Sessão individual" (90 minutes, R$ 150,00) and an archived service "Avaliação antiga"
When  the owner opens the Serviço picker
Then  it lists "Sessão individual" with "1h 30min" and "R$ 150,00", and not "Avaliação antiga"
```

```gherkin
AC-0014-67
Given "studio-ana" has no active client
When  the owner opens the Cliente picker
Then  it shows "Nenhum cliente ativo. Cadastre um cliente para agendar." with copy key appointments.form.clients.empty
And   a "Cadastrar cliente" link to /clients
```

```gherkin
AC-0014-68
Given "studio-ana" has no active service
When  the owner opens the Serviço picker
Then  it shows "Nenhum serviço ativo. Cadastre um serviço para agendar." with copy key appointments.form.services.empty
And   a "Cadastrar serviço" link to /services
```

```gherkin
AC-0014-69
Given loading the clients has not finished
When  the owner opens the Cliente picker
Then  it shows "Carregando clientes…" with copy key appointments.form.clients.loading
```

```gherkin
AC-0014-70
Given loading the clients fails
When  the owner opens the Cliente picker
Then  it shows "Não foi possível carregar os clientes." with copy key appointments.form.clients.error and "Tentar novamente"
```

```gherkin
AC-0014-71
Given the owner chose "Sessão individual" (60 minutes) in the dialog
When  they type Início 10:00
Then  Fim reads 11:00
```

```gherkin
AC-0014-72
Given the owner chose "Sessão individual" (60 minutes) in the dialog
When  they type Início 23:30
Then  Fim reads 00:30 with "(dia seguinte)" (appointments.form.endNextDay) next to it
```

```gherkin
AC-0014-73
Given the dialog with Cliente, Serviço, Início and Fim empty and Data filled in
When  the owner presses Agendar
Then  "Escolha um cliente." (validation.appointmentClient.required), "Escolha um serviço." (validation.appointmentService.required), "Informe o início." (validation.appointmentTime.required) and "Informe o fim." (validation.appointmentEnd.required) show under their fields
And   no request is sent
```

```gherkin
AC-0014-74
Given a filled-in dialog
When  the owner presses Agendar and the answer has not arrived
Then  Agendar is disabled and reads "Agendando…" with copy key appointments.form.saving
```

```gherkin
AC-0014-75
Given the owner on /agenda?view=week&date=2026-11-27 filled in the dialog with "Bia Lima", "Sessão individual", 01/12/2026, Início 10:00 and Fim 11:00
When  they press Agendar and the answer is 201
Then  the dialog closes and the week view of 2026-11-29 to 2026-12-05 shows with the toast "Agendamento criado" (appointments.toast.created)
And   a block from 10:00 to 11:00 reads "Sessão individual" and "Bia Lima"
```

```gherkin
AC-0014-76
Given the dialog filled in for 01/12/2026 from 10:00 to 11:00 with no appointment in the way when it was filled in
And   an appointment with service "Avaliação" from 10:30 to 11:30 on 2026-12-01 is then created by another request
When  the owner presses Agendar and the answer is 409 appointment.conflict
Then  "Horário ocupado: Avaliação, 10:30 – 11:30." (validation.appointment.conflictWith) shows under Início and Fim
And   Cliente, Serviço, Data, Início, Fim and Observações keep their values
```

```gherkin
AC-0014-77
Given the owner chose "Bia Lima" and filled in the rest of the form
When  they press Agendar and the answer is 409 client.inactive
Then  "Este cliente está inativo. Escolha outro." (validation.client.inactive) shows under Cliente
And   Cliente is empty and its picker no longer lists "Bia Lima"
```

```gherkin
AC-0014-78
Given a filled-in dialog
When  the owner presses Agendar and the answer is 500
Then  the toast "Não foi possível criar o agendamento." (appointments.create.error) shows
And   every field keeps its value
```

```gherkin
AC-0014-79
Given a partly filled-in dialog opened from /agenda?view=day&date=2026-12-01
When  the owner presses Voltar
Then  the dialog closes and /agenda?view=day&date=2026-12-01 is shown as before
And   no request to create an appointment was sent
```

```gherkin
AC-0014-80
Given an appointment with "Bia Lima" and "Sessão individual" from 10:00 to 11:00 on 2026-12-01, with notes "Trazer exames anteriores."
When  the owner opens its popover
Then  the title is "Sessão individual" and the badge reads "Agendado" (appointments.status.scheduled)
And   it shows "Terça-feira, 1 de dezembro", "10:00 – 11:00", "Bia Lima" and "Trazer exames anteriores."
```

```gherkin
AC-0014-81
Given the appointment has not loaded yet
When  the owner opens /agenda?appointment=<its id>
Then  the popover shows placeholders and "Carregando agendamento…" with copy key appointments.view.loading is announced
```

```gherkin
AC-0014-82
Given an appointment of "studio-bia"
When  the owner of "studio-ana" opens /agenda?appointment=<its id>
Then  the popover shows "Agendamento não encontrado." (validation.appointment.not-found)
And   the agenda behind it shows today
```

```gherkin
AC-0014-83
Given reading the appointment fails with 500
When  the owner opens its popover
Then  "Não foi possível carregar o agendamento." (appointments.view.error) shows with "Tentar novamente"
```

```gherkin
AC-0014-84
Given an appointment of "studio-ana"
When  its owner opens its popover
Then  the popover has no "Editar" control and no "Cancelar agendamento" or delete control
```

```gherkin
AC-0014-85
Given an appointment whose client "Davi Melo" was inactivated after it was created
When  the owner opens its popover
Then  "Davi Melo" carries the "Inativo" badge (clients.list.inactiveBadge)
```

Permissions and tenant context, one action per criterion (from v0.2; AC-0014-21 keeps the list):

```gherkin
AC-0014-105
Given "studio-ana" has an appointment
And   a request with no access token
When  it reads that appointment by its id
Then  the response is 401
```

```gherkin
AC-0014-106
Given a request with no access token
When  it sends a create request for an appointment in "studio-ana"
Then  the response is 401
And   "studio-ana" has no appointment
```

```gherkin
AC-0014-107
Given tenant "studio-ana" is suspended
When  its owner sends a create request with client "Bia Lima", service "Sessão individual" and a valid startsAt and endsAt
Then  the response is 403 with { "error": "tenant.inactive" }
And   "studio-ana" has no appointment
```

```gherkin
AC-0014-108
Given an authenticated owner
When  they send a create request with client "Bia Lima", service "Sessão individual" and a valid startsAt and endsAt, without a tenant context
Then  the response is 400 with { "error": "tenant.required" }
And   "studio-ana" has no appointment
```

```gherkin
AC-0014-109
Given "studio-ana" has an appointment
When  its owner reads that appointment by its id without a tenant context
Then  the response is 400 with { "error": "tenant.required" }
```

```gherkin
AC-0014-110
Given the owner of "studio-bia", who is not a member of "studio-ana", and "studio-ana" has an appointment
When  they list appointments of "studio-ana" for a valid range that holds it
Then  the response is 404 with { "error": "tenant.not-found" }
```

New appointment screen, from v0.2:

```gherkin
AC-0014-111
Given the owner chose "Sessão individual" and filled in the rest of the form
When  they press Agendar and the answer is 409 service.inactive
Then  "Este serviço está arquivado. Escolha outro." (validation.service.inactive) shows under Serviço
And   Serviço is empty and its picker no longer lists "Sessão individual"
```

```gherkin
AC-0014-112
Given the owner chose "Bia Lima" and filled in the rest of the form, and "Bia Lima" is then deleted
When  they press Agendar and the answer is 404 client.not-found
Then  "Cliente não encontrado." (validation.client.not-found) shows under Cliente
And   Cliente is empty and its picker, reloaded, no longer lists "Bia Lima"
```

```gherkin
AC-0014-113
Given the owner chose "Sessão individual" and filled in the rest of the form, and "Sessão individual" is then deleted
When  they press Agendar and the answer is 404 service.not-found
Then  "Serviço não encontrado." (validation.service.not-found) shows under Serviço
And   Serviço is empty and its picker, reloaded, no longer lists "Sessão individual"
```

```gherkin
AC-0014-114
Given loading the services has not finished
When  the owner opens the Serviço picker
Then  it shows "Carregando serviços…" with copy key appointments.form.services.loading
```

```gherkin
AC-0014-115
Given loading the services fails
When  the owner opens the Serviço picker
Then  it shows "Não foi possível carregar os serviços." with copy key appointments.form.services.error and "Tentar novamente" (agenda.retry)
```

```gherkin
AC-0014-116
Given the Cliente picker shows the error of AC-0014-70 and loading the clients now succeeds
When  the owner presses "Tentar novamente" in the picker
Then  the picker lists "Bia Lima" with "bia@example.com"
And   the error message is gone
```

```gherkin
AC-0014-117
Given the Serviço picker shows the error of AC-0014-115 and loading the services now succeeds
When  the owner presses "Tentar novamente" in the picker
Then  the picker lists "Sessão individual"
And   the error message is gone
```

```gherkin
AC-0014-118
Given "studio-ana" has the active services "Sessão individual" and "Drenagem linfática"
And   the Serviço picker is open
When  the owner types "dren"
Then  it lists "Drenagem linfática" and not "Sessão individual"
```

```gherkin
AC-0014-119
Given the Cliente picker is open
When  the owner types "zz"
Then  it shows "Nenhum cliente encontrado para “zz”." with copy key appointments.form.clients.noResults
And   it lists no client
```

```gherkin
AC-0014-120
Given the Serviço picker is open
When  the owner types "zz"
Then  it shows "Nenhum serviço encontrado para “zz”." with copy key appointments.form.services.noResults
And   it lists no service
```

```gherkin
AC-0014-121
Given the dialog with "Bia Lima", "Sessão individual" and Início 10:00, Fim 11:00 chosen and Data emptied
When  the owner presses Agendar
Then  "Informe a data." (validation.appointmentDate.required) shows under Data
And   no request is sent
```

```gherkin
AC-0014-122
Given an appointment whose service "Sessão individual" was archived after the appointment was created
When  the owner opens its popover
Then  "Sessão individual" carries the "Arquivado" badge (services.list.inactiveBadge)
```

Criteria that SPEC-0001, SPEC-0004 and SPEC-0005 left to this spec, re-verified with real appointments (§2
Dependencies; from v0.2). "Created through this spec" means a create request of §4.4 that answered 201. AC-0014-40
and AC-0014-41 already re-verify AC-0004-15 and AC-0005-15.

```gherkin
AC-0014-123
Given client "Bia Lima" whose only linked history is one appointment created through this spec
When  the owner opens the client's view page
Then  AC-0004-33 holds as amended by SPEC-0017 R4: "Inativar" is offered
And   "Excluir" is shown disabled and described by the hint with copy key clients.delete.hasHistory
```

```gherkin
AC-0014-124
Given the owner on the view page of client "Bia Lima" while it had no appointment
And   an appointment with "Bia Lima" is then created through this spec
When  the owner confirms the delete dialog
Then  AC-0004-71 holds as amended by SPEC-0017 R4: the dialog closes and the page offers "Inativar"
And   "Excluir" is shown disabled and described by the hint with copy key clients.delete.hasHistory
```

```gherkin
AC-0014-125
Given service "Sessão individual" whose only linked history is one appointment created through this spec
When  the owner opens the service's view page
Then  AC-0005-55 holds as amended by SPEC-0017 R4: "Arquivar" is offered
And   "Excluir" is shown disabled and described by the hint with copy key services.delete.hasHistory
```

```gherkin
AC-0014-126
Given service "Sessão individual" with one appointment created through this spec and an active service "Avaliação" with none
When  the owner reads each of them
Then  AC-0005-58 holds: "Sessão individual" has hasHistory true and "Avaliação" has hasHistory false
```

```gherkin
AC-0014-127
Given the owner on the view page of service "Sessão individual" while it had no appointment
And   an appointment with "Sessão individual" is then created through this spec
When  the owner confirms the delete dialog
Then  AC-0005-84 holds as amended by SPEC-0017 R4: the dialog closes and the page offers "Arquivar"
And   "Excluir" is shown disabled and described by the hint with copy key services.delete.hasHistory
```

```gherkin
AC-0014-128
Given an active service "Peeling" with one appointment created through this spec, on a narrow screen
When  the owner swipes its row open on /services and taps "Excluir"
Then  AC-0005-99 holds: no dialog opens and no request is sent
And   the row snaps closed and the toast with copy key services.delete.hasHistory offers "Arquivar"
```

```gherkin
AC-0014-129
Given the delete dialog for service "Facial" opened from its narrow row while "Facial" had no appointment
And   an appointment with "Facial" is then created through this spec
When  the owner types "Facial", confirms, and the response is 409 service.has-history
Then  AC-0005-101 holds: the dialog closes, the row snaps closed and the toast with copy key services.delete.hasHistory offers "Arquivar"
```

```gherkin
AC-0014-130
Given an active service "Peeling" with one appointment created through this spec and an active service "Facial" with none
When  the owner lists services
Then  AC-0005-111 holds: "Peeling" has hasHistory true and "Facial" has hasHistory false
```

```gherkin
AC-0014-131
Given a service "Laser antigo" with one appointment created through this spec and then archived, under the chip "Arquivados" on a narrow screen
When  the owner swipes its row open and taps "Excluir"
Then  AC-0005-114 holds: no dialog opens and no request is sent
And   the row snaps closed and the toast with copy key services.delete.hasHistory shows with no action
```

```gherkin
AC-0014-132
Given a client template "Ficha" with a client "Eva Nunes" who has one appointment created through this spec
When  its owner sends a delete request for "Ficha" with deleteRecords true and confirmName "Ficha"
Then  AC-0001-34 holds: the response is 409 with { "error": "form.records-have-history" }
And   nothing is deleted
```

```gherkin
AC-0014-133
Given a client template "Ficha" with a client "Eva Nunes" who has one appointment created through this spec
When  its owner chooses "Excluir" for "Ficha"
Then  AC-0001-57 holds: the dialog with copy key forms.delete.recordsHaveHistory offers only "Arquivar o modelo" and [Cancelar]
```

```gherkin
AC-0014-134
Given a client template with 3 clients, one of which has one appointment created through this spec
When  its owner reads the template and lists templates
Then  AC-0001-58 holds: both responses report recordCount 3 and recordsWithHistory 1 for it
```

```gherkin
AC-0014-139
Given service "Sessão individual" whose only linked history is one appointment created through this spec
When  the owner opens the menu on its details page
Then  AC-0017-09 holds: "Excluir" is disabled and described by the text with copy key services.delete.hasHistory
```

### Criteria from decided questions

These were provisional until the owner decided them in §9 (v0.5 to v0.19), Q18 (v0.21), Q19 (v0.22), Q20 (v0.23), Q21 (v0.24), Q22 (v0.26).

```gherkin
# §9 Q3 (decided)
AC-0014-94
Given an owner of "studio-ana"
When  they create an appointment at "2026-12-01T10:00:00-03:00"
Then  the response has status "scheduled"
```

```gherkin
# §9 Q3, Q23 (decided)
AC-0014-137
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00" with a body that also carries status "confirmed" and source "public_link"
Then  the response is 201 with endsAt "2026-12-01T14:00:00.000Z" and status "scheduled"
And   the stored appointment is recorded as created by the professional, not through the public link
```

```gherkin
# §9 Q1 (decided)
AC-0014-90
Given the device is in America/Sao_Paulo and an appointment runs from "2026-12-01T02:30:00Z" to "2026-12-01T03:30:00Z"
When  the owner opens /agenda?view=day&date=2026-11-30
Then  a block reads "23:30 – 00:30"
```

```gherkin
# §9 Q1 (decided)
AC-0014-91
Given the device is in America/Sao_Paulo and an appointment runs from "2026-12-01T02:30:00Z" to "2026-12-01T03:30:00Z"
When  the owner opens /agenda?view=day&date=2026-12-01
Then  the same appointment's block is shown from 00:00, reading "23:30 – 00:30"
```

```gherkin
# §9 Q1 (decided)
AC-0014-92
Given the device is in America/Manaus (UTC-4)
When  the owner sends the dialog with Data 01/12/2026, Início 10:00 and Fim 11:00
Then  the create request carries startsAt equal to "2026-12-01T14:00:00Z" and endsAt equal to "2026-12-01T15:00:00Z"
```

```gherkin
# §9 Q1 (decided)
AC-0014-93
Given the device is in America/Sao_Paulo, the time is 2026-11-27 22:00 there, and the owner is on a narrow screen
When  they open /agenda
Then  the day view of 2026-11-27 is shown
```

```gherkin
# §9 Q12 (decided)
AC-0014-135
Given a filled-in dialog
When  the owner presses Agendar
Then  the create request is sent
And   no other dialog opens
```

```gherkin
# §9 Q4, Q23 (decided)
AC-0014-88
Given an appointment with "Sessão individual" (60 minutes) from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  the owner changes the duration of "Sessão individual" to 90 minutes and reads the appointment
Then  its endsAt is still "2026-12-01T14:00:00.000Z"
```

```gherkin
# §9 Q4, Q23 (decided)
AC-0014-89
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T23:30:00-03:00" to "2026-12-02T00:30:00-03:00"
Then  the response is 201 with endsAt "2026-12-02T03:30:00.000Z"
```

```gherkin
# §9 Q4 (decided), Q23 (decided)
AC-0014-136
Given an appointment with "Sessão individual" (60 minutes) from 10:00 to 11:00 on 2026-12-01
And   the owner then changed the duration of "Sessão individual" to 90 minutes
When  the owner opens its popover
Then  it shows "10:00 – 11:00"
```

```gherkin
# §9 Q5 (decided)
AC-0014-95
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  its owner creates an appointment at "2026-12-01T11:00:00-03:00"
Then  the response is 201
```

```gherkin
# §9 Q5 (decided)
AC-0014-96
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  its owner creates an appointment at "2026-12-01T09:00:00-03:00" with "Sessão individual" (60 minutes)
Then  the response is 201
```

```gherkin
# §9 Q7 (decided)
AC-0014-97
Given today is 2026-11-27
When  the owner of "studio-ana" creates an appointment at "2026-11-20T10:00:00-03:00"
Then  the response is 201
```

```gherkin
# §9 Q8 (decided)
AC-0014-98
Given an owner of "studio-ana"
When  they create an appointment at "2026-12-01T10:00:30-03:00"
Then  the response is 422 with { "error": "appointmentStart.invalid", "field": "startsAt" }
```

```gherkin
# §9 Q9 (decided)
AC-0014-99
Given today is 2026-12-01, a Tuesday, on a wide screen
When  the owner opens /agenda
Then  the week view shows the columns Sunday 2026-11-29 to Saturday 2026-12-05
And   the column of 2026-12-01 is highlighted as today
```

```gherkin
# §9 Q10 (decided)
AC-0014-100
Given an owner of "studio-ana"
When  they list appointments from "2026-12-01T00:00:00-03:00" to "2027-01-02T00:00:00-03:00"
Then  the response is 422 with { "error": "appointmentRange.invalid", "field": "to" }
```

```gherkin
# §9 Q14 (decided)
AC-0014-101
Given the owner is on /agenda?view=day&date=2026-12-01
When  they select the empty half-hour starting at 14:30
Then  the dialog opens with Data 01/12/2026 and Início 14:30
```

```gherkin
# §9 Q14 (decided)
AC-0014-138
Given the day 2026-12-01 has only an appointment with a 30-minute service from 10:15 to 10:45
When  the owner opens /agenda?view=day&date=2026-12-01
Then  neither the half-hour starting at 10:00 nor the one starting at 10:30 is offered as "Novo agendamento às …" (agenda.slot.new)
And   the half-hours starting at 09:30 and at 11:00 are offered
```

```gherkin
# §9 Q15 (decided)
AC-0014-102
Given the owner is anywhere in "studio-ana"
When  they select "Agenda Rápida" in the navigation
Then  /agenda opens
And   the "Agenda Rápida" entry is marked as the current page
```

Figma alignment, from v0.19 (§9 Q23):

```gherkin
# §9 Q23 (decided)
AC-0014-141
Given an owner of "studio-ana"
When  they create an appointment with client "Bia Lima", service "Sessão individual", startsAt "2026-12-01T10:00:00-03:00" and no endsAt
Then  the response is 422 with { "error": "appointmentEnd.required", "field": "endsAt" }
```

```gherkin
# §9 Q23 (decided)
AC-0014-142
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:30-03:00"
Then  the response is 422 with { "error": "appointmentEnd.invalid", "field": "endsAt" }
```

```gherkin
# §9 Q23 (decided)
AC-0014-143
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T10:00:00-03:00"
Then  the response is 422 with { "error": "appointmentDuration.invalid", "field": "endsAt" }
```

```gherkin
# §9 Q23 (decided)
AC-0014-144
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-02T10:01:00-03:00"
Then  the response is 422 with { "error": "appointmentDuration.invalid", "field": "endsAt" }
```

```gherkin
# §9 Q23 (decided)
AC-0014-145
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-02T10:00:00-03:00"
Then  the response is 201
```

```gherkin
# §9 Q23 (decided)
AC-0014-146
Given an owner of "studio-ana"
When  they create an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T10:45:00-03:00" with "Sessão individual" (60 minutes)
Then  the response is 201 with endsAt "2026-12-01T13:45:00.000Z"
```

```gherkin
# §9 Q23 (decided)
AC-0014-147
Given an owner of "studio-ana"
When  they create an appointment at "2026-12-01T10:00:00-03:00" with notes of 2001 characters
Then  the response is 422 with { "error": "appointmentNotes.invalid", "field": "notes" }
```

```gherkin
# §9 Q23 (decided)
AC-0014-148
Given the owner of "studio-ana" created an appointment at "2026-12-01T10:00:00-03:00" with notes "Trazer exames anteriores."
When  they read it by its id, and list appointments from "2026-12-01T00:00:00-03:00" to "2026-12-02T00:00:00-03:00"
Then  the read response has notes "Trazer exames anteriores."
And   the list item of that appointment has no notes
```

```gherkin
# §9 Q23 (decided)
AC-0014-149
Given an owner of "studio-ana"
When  they create an appointment at "2026-12-01T10:00:00-03:00" with no notes, and read it
Then  the read response has notes null
```

```gherkin
# §9 Q23 (decided)
AC-0014-150
Given the owner of "studio-ana" created an appointment with notes "Alergia a dipirona"
When  the stored appointment is inspected in the database
Then  no stored value of it contains "Alergia a dipirona"
And   reading it through the API returns notes "Alergia a dipirona"
```

```gherkin
# §9 Q23 (decided)
AC-0014-151
Given "studio-ana" has an appointment from "2026-12-01T10:00:00-03:00" to "2026-12-01T11:00:00-03:00"
When  its owner creates an appointment at "2026-12-01T10:30:00-03:00" with notes "Alergia a dipirona" and the request is refused
Then  no application log line or error-tracking event written for that request contains "Alergia a dipirona"
```

```gherkin
# §9 Q23 (decided)
AC-0014-152
Given the owner chose "Sessão individual" (60 minutes) and Início 10:00 in the dialog, so Fim reads 11:00
And   they changed Fim to 11:30
When  they change Início to 09:00
Then  Fim still reads 11:30
```

```gherkin
# §9 Q23 (decided)
AC-0014-153
Given the owner chose "Sessão individual" (60 minutes) and Início 10:00 in the dialog, so Fim reads 11:00, and did not change Fim
When  they choose the service "Sessão longa" (180 minutes)
Then  Fim reads 13:00
```

```gherkin
# §9 Q23 (decided)
AC-0014-154
Given the dialog with "Bia Lima", "Sessão individual", 01/12/2026, Início 23:00
When  the owner sets Fim to 01:00 and presses Agendar
Then  "(dia seguinte)" shows next to Fim
And   the create request carries startsAt "2026-12-02T02:00:00Z" and endsAt "2026-12-02T04:00:00Z"
```

```gherkin
# §9 Q23 (decided)
AC-0014-155
Given the dialog with "Bia Lima", "Sessão individual", 01/12/2026 and Início 10:00
When  the owner sets Fim to 10:00 and presses Agendar
Then  "O fim deve ser diferente do início." (validation.appointmentEnd.sameAsStart) shows under Fim
And   no request is sent
```

```gherkin
# §9 Q23 (decided)
AC-0014-156
Given 2026-12-01 has an appointment with service "Consulta de retorno" and client "Bia Lima" from 14:30 to 15:00
And   the owner is on /agenda?view=week&date=2026-12-01 with the dialog open
When  they set Data 01/12/2026, Início 14:00 and Fim 15:00
Then  "Horário ocupado: Consulta de retorno, 14:30 – 15:00." (validation.appointment.conflictWith) shows under Início and Fim
And   the message does not contain "Bia Lima"
And   Agendar is disabled and no request is sent
```

```gherkin
# §9 Q23 (decided)
AC-0014-157
Given the dialog shows the message of AC-0014-156
When  the owner changes Fim to 14:30
Then  the message is gone
And   Agendar is enabled
```

```gherkin
# §9 Q23 (decided)
AC-0014-158
Given the owner is on /agenda?view=week&date=2026-12-01 and 2026-12-20 has an appointment with "Consulta de retorno" from 09:00 to 10:00
When  they set Data 20/12/2026, Início 09:30 and Fim 10:30 in the dialog
Then  the appointments of 2026-12-20 are loaded
And   "Horário ocupado: Consulta de retorno, 09:00 – 10:00." shows under Início and Fim
```

```gherkin
# §9 Q23 (decided)
AC-0014-159
Given the owner is on /agenda?view=day&date=2026-12-01 with the dialog open
When  they set Data 01/12/2026, Início 13:00 and Fim 14:00
Then  the grid shows a block "Novo agendamento" from 13:00 to 14:00
And   that block is not a link and takes no keyboard focus
```

```gherkin
# §9 Q23 (decided)
AC-0014-160
Given the dialog filled in with "Bia Lima", "Sessão individual", 01/12/2026, Início 10:00, Fim 11:00 and Observações "Trazer exames anteriores."
When  the owner presses Agendar
Then  the create request carries notes "Trazer exames anteriores."
```

```gherkin
# §9 Q23 (decided)
AC-0014-161
Given the dialog filled in with "Bia Lima", "Sessão individual", 01/12/2026, Início 10:00, Fim 11:00 and Observações empty
When  the owner presses Agendar
Then  the create request carries no notes
```

```gherkin
# §9 Q23 (decided)
AC-0014-162
Given the dialog is open
When  the owner types 2001 characters into Observações
Then  Observações holds the first 2000 characters
```

```gherkin
# §9 Q23 (decided)
AC-0014-163
Given a partly filled-in dialog
When  the owner presses Escape
Then  the dialog closes
And   no request to create an appointment was sent
```

```gherkin
# §9 Q23 (decided)
AC-0014-164
Given the popover of an appointment on 2026-12-01 is open and the address holds appointment=<its id>
When  the owner presses its close button "Fechar"
Then  the popover closes
And   the address no longer holds appointment
```

```gherkin
# §9 Q23 (decided)
AC-0014-165
Given today is 2026-11-27 and "studio-ana" has an appointment on 2026-12-01
When  the owner opens /agenda?appointment=<its id>
Then  the agenda shows the period holding 2026-12-01 with that appointment's popover open
```

```gherkin
# §9 Q23 (decided)
AC-0014-166
Given the owner is on a narrow screen on /agenda?view=day&date=2026-12-01, and 2026-12-02 has an appointment while 2026-12-03 has none
When  the page renders
Then  a strip shows the days 29 to 5 with 1 highlighted
And   the day 2 carries a dot and the day 3 does not
```

```gherkin
# §9 Q23 (decided)
AC-0014-167
Given the owner is on a narrow screen on /agenda?view=day&date=2026-12-01
When  they select the day 2 in the strip
Then  the day view of 2026-12-02 is shown
And   the address holds date=2026-12-02
```

```gherkin
# §9 Q23 (decided)
AC-0014-168
Given the owner is on a narrow screen
When  they open /agenda?view=week&date=2026-12-01
Then  the day view of 2026-12-01 is shown
And   no "Semana" / "Dia" switch is shown
```

```gherkin
# §9 Q23 (decided)
AC-0014-169
Given 2026-12-01 has 3 appointments and the owner is on a narrow screen
When  they open /agenda?view=day&date=2026-12-01
Then  the heading is followed by "3 agendamentos" (agenda.dayCount)
```

```gherkin
# §9 Q23 (decided)
AC-0014-170
Given today is 2026-11-27 and the clock reads 10:12
When  the owner opens /agenda?view=week&date=2026-11-27
Then  a line in the column of 2026-11-27 marks 10:12 and is labelled "10:12"
And   no other column has that line
```

```gherkin
# §9 Q23 (decided)
AC-0014-171
Given the owner is on a narrow screen on /agenda
When  the page renders
Then  a floating button named "Novo agendamento" (agenda.new) is shown
And   pressing it opens the dialog
```

```gherkin
# §9 Q22 (decided)
AC-0014-103
Given the day 2026-12-01 has appointments only at 06:30 and 14:00
When  the owner opens /agenda?view=day&date=2026-12-01
Then  the grid is scrolled so the 06:00 hour is at the top
```

```gherkin
# Re-check fix (v0.27)
AC-0014-172
Given 2026-12-01 has no appointment in the agenda the dialog loaded
And   another request books 14:00 to 15:00 on 2026-12-01 after the dialog loaded it, and the reloaded date shows no overlap
When  the owner presses Agendar with "Bia Lima", "Sessão individual", 01/12/2026, Início 14:00 and Fim 15:00 and the API answers 409 appointment.conflict
Then  "Este horário já está ocupado por outro agendamento." (validation.appointment.conflict) shows under Início
And   Cliente, Serviço, Data, Início, Fim and Observações keep their values
```

```gherkin
# Re-check fix (v0.27)
AC-0014-173
Given 2026-12-02 has an appointment with "Consulta de retorno" from 00:00 to 00:30
And   the owner is on /agenda?view=day&date=2026-12-01 with the dialog open
When  they set Data 01/12/2026, Início 23:00 and Fim 01:00
Then  the appointments of 2026-12-02 are loaded
And   "Horário ocupado: Consulta de retorno, 00:00 – 00:30." shows under Início and Fim
And   Agendar is disabled and no request is sent
```

```gherkin
# Re-check fix (v0.27)
AC-0014-174
Given an owner of "studio-ana"
When  they list appointments from "2026-12-01T00:00:00-03:00" to "2027-01-01T00:00:00-03:00"
Then  the response is 200
```

```gherkin
# Re-check fix (v0.27)
AC-0014-175
Given the interface language is en-US, the time-format setting is not set, and 2026-12-01 has an appointment from 14:30 to 15:00
When  the owner opens /agenda?view=day&date=2026-12-01
Then  the block shows "2:30 PM – 3:00 PM"
```

```gherkin
# Re-check fix (v0.27)
AC-0014-176
Given today is 2026-12-01, a Tuesday, and the owner is on /agenda?view=week&date=2026-12-01
When  they open the dialog with "Novo agendamento"
Then  Data reads 01/12/2026
```

```gherkin
# Re-check fix (v0.27)
AC-0014-177
Given an owner of "studio-ana"
When  they create an appointment at "2026-12-01T10:00:00-03:00" with notes "", and read it
Then  the read response has notes null
```

```gherkin
# Re-check fix (v0.27)
AC-0014-178
Given the popover of an appointment on 2026-12-01 is open and the address holds appointment=<its id>
When  the owner presses Escape
Then  the popover closes
And   the address no longer holds appointment
```

```gherkin
# Re-check fix (v0.27)
AC-0014-179
Given the popover of an appointment on 2026-12-01 is open and the address holds appointment=<its id>
When  the owner selects an empty area of the page outside the popover
Then  the popover closes
And   the address no longer holds appointment
```

```gherkin
# Owner request (v0.38)
AC-0014-180
Given the dialog is open with Início and Fim empty, in pt-BR or in en-US
Then  both show the placeholder "HH:mm"
```

```gherkin
# Owner request (v0.38)
AC-0014-181
Given Início, or Fim, is empty
When  the user types 1, 4, 0 and 0, one at a time
Then  the field reads "1", "14", "1:40" and "14:00", in that order
And   a fifth digit, a letter or a colon changes nothing
```

```gherkin
# Owner request (v0.38)
AC-0014-182
Given Início reads "14:00"
When  the user presses Backspace at its end twice
Then  it reads "1:40" and then "14"
```

### Provisional criteria

None: every §9 question is decided (v0.26).

### Withdrawn criteria

Withdrawn IDs are never reused.

- AC-0014-86 ("Voltar para a agenda" on the appointment screen): withdrawn in v0.19. The appointment screen became a
  popover (§9 Q23); closing it is AC-0014-164.
- AC-0014-87 (the API sets the end from the service's duration): withdrawn in v0.19. The professional sends the end
  (R5, §9 Q23 (b)); the dialog's filling-in is AC-0014-71, AC-0014-153.
- AC-0014-104 (SPEC-0010 R9's check passes with appointments): withdrawn in v0.2. It held in only one
  implementation order, so it was not a fixed behavior. Appointments join SPEC-0010's R1 and R7 under SPEC-0010 §2's
  rule, as §2 Dependencies says (§9 Q19).

## 11. Implementation plan

Plan for v0.32 (spec Approved in v0.28; plan Approved in v0.32).

`[lang]` and `[tenant]` are written as `*` because the scope hook reads brackets as glob classes (as in SPEC-0005
§11). `drizzle/meta/*` holds the journal and snapshots that `drizzle-kit generate` writes; only the generator
touches it.

```scope
packages/schemas/src/appointments/*
packages/schemas/src/index.ts
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
apps/api/src/modules/appointments/*
apps/api/src/app.module.ts
apps/api/src/config/app.routes.ts
apps/api/src/shared/crypto/appointment-notes.cipher*
apps/api/src/database/schema/appointments.ts
apps/api/src/database/schema/enums.ts
apps/api/src/database/schema/index.ts
apps/api/drizzle/0009_*.sql
apps/api/drizzle/0010_*.sql
apps/api/drizzle/meta/*
apps/api/src/modules/clients/infrastructure/*history.reader.ts
apps/api/src/modules/clients/clients.module.ts
apps/api/src/modules/services/infrastructure/*history.reader.ts
apps/api/src/modules/services/services.module.ts
apps/api/src/modules/forms/infrastructure/adapters/*history.reader.ts
apps/api/src/modules/forms/infrastructure/adapters/zero-adapters.spec.ts
apps/api/src/modules/forms/forms.module.ts
apps/api/test/e2e/appointments*
apps/api/test/utils/appointments-fixtures.ts
apps/api/test/setup/test-app.ts
apps/web/src/app/*/orgs/*/agenda/*
apps/web/src/app/*/orgs/_components/sidebar/content.tsx
apps/web/src/app/api/appointments/*
apps/web/src/app/api/_lib/http.ts
apps/web/src/lib/agenda/*
apps/web/src/lib/api/appointments.ts
apps/web/vitest.config.mts
apps/web/tests/agenda*
apps/web/tests/bff-appointments-routes.test.ts
apps/web/tests/nav-sheet.test.tsx
apps/web/tests/clients-view.test.tsx
apps/web/tests/services-view.test.tsx
apps/web/tests/services-narrow.test.tsx
apps/web/tests/form-dialogs.test.tsx
docs/schema.dbml
docs/specs/SPEC-0001-*.md
docs/specs/SPEC-0004-*.md
docs/specs/SPEC-0005-*.md
docs/specs/SPEC-0014-*.md
docs/specs/SPEC-0017-*.md
```

### Contracts (`packages/schemas/src/appointments/`)

Skill `api-contract`. New, non-breaking; consumer `apps/web`. Exported from `src/index.ts`.

- `requests.ts`:
  - `AppointmentIdSchema`: `z.uuid({ error: "appointment.not-found" })` (a malformed id is a 404, as `ServiceIdSchema`).
  - `AppointmentCreateRequestSchema`: an object parsed in §6 order (client, service, start, end, duration, notes),
    unknown keys stripped (§7). `startsAt`/`endsAt`: ISO-8601 with an offset or `Z`, a real calendar date (AC-0014-09),
    whole minutes (R9); missing → `*.required`, anything else → `*.invalid`. A refinement on the object gives
    `appointmentDuration.invalid` on `endsAt` when `endsAt <= startsAt` or `endsAt − startsAt > 24h` (R5). `notes`:
    optional string, at most 2000 characters (counted as JavaScript string length, the same count the web
    `maxLength` uses), else `appointmentNotes.invalid`; `""` is normalised to absent (AC-0014-177).
  - `AppointmentListQuerySchema`: `from`, `to` (same date-time rule, `appointmentFrom.*`, `appointmentTo.*`), then
    `appointmentRange.invalid` on `to` when `to <= from` or `to − from > 31 days` (exactly 31 days passes,
    AC-0014-174), then `LimitQuerySchema`, `CursorQuerySchema`.
  - Constants: `APPOINTMENT_NOTES_MAX_LENGTH = 2000`, `APPOINTMENT_MAX_DURATION_MINUTES = 1440`,
    `APPOINTMENT_RANGE_MAX_DAYS = 31`.
- `responses.ts`: `AppointmentSchema` (§7: `id`, `client {id,name,status}`, `service {id,name,durationMinutes,status}`,
  `startsAt`, `endsAt`, `status`, `notes` string|null, `createdAt`, `updatedAt`); `status` is
  `z.enum(["scheduled","confirmed"]).or(z.string())` so the web tolerates later values (§7);
  `AppointmentListItemSchema` = `AppointmentSchema.omit({ notes })`;
  `AppointmentListResponseSchema` `{ appointments, nextCursor }`.
- `errors.ts`: the §6 keys: `appointmentClient.required|invalid`, `appointmentService.required|invalid`,
  `appointmentStart.required|invalid`, `appointmentEnd.required|invalid`, `appointmentDuration.invalid`,
  `appointmentNotes.invalid`, `appointmentFrom.required|invalid`, `appointmentTo.required|invalid`,
  `appointmentRange.invalid`, `appointment.conflict`, `appointment.not-found`, and the new `client.inactive` and
  `service.inactive` (no schema exports them today). Existing: `client.not-found`,
  `service.not-found`, `limit.invalid`, `cursor.invalid`.
- Form-only keys (`appointmentEnd.sameAsStart`, `appointmentDate.required`, `appointmentTime.required`,
  `appointment.conflictWith`) are web validation only; the dialog's form schema lives with the dialog, and its
  submit type is `AppointmentCreateRequest`.

### Persistence

Skill `drizzle-migration`. Two migrations, both additive; generated, never hand-written meta.

1. `0009_appointments` (generated from `schema/appointments.ts`):
   - enum `appointment_status` (`scheduled`, `confirmed`). Later specs add values with `ALTER TYPE … ADD VALUE`.
   - table `appointments`: `id uuid pk` (set by the app before insert, so the notes ciphertext can bind it);
     `tenant_id text not null` FK `tenants.id` on delete cascade; `client_id uuid not null` FK `clients.id`;
     `service_id uuid not null` FK `services.id` (both `no action`, so a client or service with an appointment can
     never be deleted, backing R13, while a tenant delete still cascades); `starts_at`, `ends_at` `timestamptz not
     null`; `status appointment_status not null default 'scheduled'`; `notes_ciphertext bytea null`,
     `notes_key_version smallint null`; `created_at`, `updated_at`.
   - checks: `ck_appointments_duration` (`ends_at > starts_at and ends_at - starts_at <= interval '24 hours'`),
     `ck_appointments_whole_minutes` (`date_trunc('minute', starts_at at time zone 'UTC') = starts_at at time zone
     'UTC'`, the same for `ends_at`; in UTC so the session time zone cannot change the result),
     `ck_appointments_notes` (ciphertext and key version both null or both set).
   - indexes: `idx_appointments_tenant_starts (tenant_id, starts_at, id)` (list order and keyset),
     `idx_appointments_tenant_client (tenant_id, client_id)`, `idx_appointments_tenant_service (tenant_id,
     service_id)` (history readers).
2. `0010_appointments_no_overlap` (`drizzle-kit generate --custom`; Drizzle cannot express it): `create extension if
   not exists btree_gist;` and `alter table appointments add constraint ex_appointments_no_overlap exclude using gist
   (tenant_id with =, tstzrange(starts_at, ends_at, '[)') with &&);`. This is R6's guarantee, including two requests at
   the same moment (AC-0014-18); `[)` makes back-to-back appointments legal (AC-0014-95).
- No `source`, `plan_id`, guest or cancellation columns: no requirement in this slice. Not storing a professional id
  follows §9 Q6.
- Mirror in `docs/schema.dbml`: `tenant_id` text, `appointment_status` values, notes as ciphertext, the exclusion
  constraint and indexes; the rest of the dbml table stays marked as future.
- Rollback: dropping both migrations loses every appointment and its notes, and makes clients and services with
  history deletable again. The rollback drops the constraint and the table but leaves the `btree_gist` extension
  installed: it holds no data, and another object may come to use it. Nothing else is touched.

### API (`apps/api/src/modules/appointments/`)

Skill `cqrs-command`. Guards on every route: `JwtAccessGuard`, `ActiveTenantGuard` (400 `tenant.required`, 404
`tenant.not-found`, 403 `tenant.inactive`); `membership.assertCanManage()` in each handler (owner only, §5).
Route root `appointments` in `routesV1`.

| Method and path | Status codes | Handler | ACs |
| --- | --- | --- | --- |
| `POST /v1/appointments` | 201, 401, 400, 403, 404, 409, 422 | `CreateAppointmentHandler` | 01, 03–20, 44, 88, 89, 94–98, 106–108, 137, 141–147, 150, 151, 177 |
| `GET /v1/appointments?from&to&limit&after` | 200, 401, 400, 403, 404, 422 | `ListAppointmentsHandler` | 02, 21–36, 43, 100, 110, 140, 148, 174 |
| `GET /v1/appointments/:appointmentId` | 200, 401, 400, 403, 404 | `GetAppointmentHandler` | 37–39, 105, 109, 148, 149, 177 |

- **Create**, in one transaction: parse the body (§6 step 1, `parseOrThrow`); load the client of the tenant
  (`client.not-found`, then `client.inactive`), the service (`service.not-found`, then `service.inactive`); generate
  the id; encrypt notes if any; insert with `status` from `initialStatus()` (one function, R7); a `23P01` exclusion
  violation on `ex_appointments_no_overlap` becomes 409 `{ error: "appointment.conflict", field: "startsAt" }`.
  No pre-select for conflicts: the constraint is the only check, so there is no race window. Returns the presented
  read model.
- **List**: overlap query `tenant_id = $t and starts_at < $to and ends_at > $from`, with `starts_at >= $from − 24h`
  added so `idx_appointments_tenant_starts` bounds the scan (R5 caps a length at 24h); order `starts_at, id`; keyset
  cursor signed with a key derived from `JWT_SECRET` as `planici:appointments-cursor:v1` (`deriveCursorKey`, as the
  client and service lists). The shared `encodeCursor`/`decodeCursor` are typed to those lists' keys, so the
  appointments cursor has its own encode/decode in `modules/appointments/`, reusing only `deriveCursorKey`. It carries the last
  `(starts_at, id)` and a hash of `(from, to)` so a cursor of another range is `cursor.invalid` (AC-0014-36).
  Joins clients and services for names, statuses and duration; no notes.
- **Read**: by id within the tenant, else 404 `appointment.not-found`; decrypts notes.
- **Notes cipher**: `shared/crypto/appointment-notes.cipher.ts`, AES-256-GCM with its own key, derived from
  `FIELD_VALUES_KEY` with HMAC-SHA-256 and the context `planici:appointment-notes:v1` (as `deriveCursorKey` derives
  cursor keys), the same byte layout as `FieldValueCipher`, and associated data `{ keyVersion, tenantId,
  appointmentId }`. No new secret to provision; rotating `FIELD_VALUES_KEY` (post-MVP) must re-encrypt appointment
  notes too, and the cipher's header comment says so. A separate class keeps `FieldValueContext` unchanged. Provided by the
  appointments module under `APPOINTMENT_NOTES_CIPHER`.
- **Privacy (R15)**: no log line carries the body; error bodies are `{ error, field }` only (AC-0014-44, -151 use
  `captureProcessOutput`, as AC-0004-32).
- **History readers**: replace the zero readers with Drizzle readers over `appointments`:
  `clients/infrastructure/appointment-client-history.reader.ts`,
  `services/infrastructure/appointment-service-history.reader.ts` (both `exists` for one id, `select distinct` for a
  page), and the forms `RecordHistoryReader` (count of the template's records whose client or service has an
  appointment). Each reads the table directly, so no module imports the appointments module. The three zero readers are
  deleted, and the `ZeroRecordHistoryReader` case leaves `zero-adapters.spec.ts`; the e2e stand-ins (`history.setHistory`) keep working because `test-app.ts` overrides a provider only when a
  fake is passed. The comments of its `clientHistory` and `serviceHistory` options ("the zero adapter runs when
  omitted") become "the appointments adapter runs when omitted"; the `systemFieldPresence` and `recordHistory`
  comments stay as they are.
- **Status**: the server alone writes `status`; a `status` or `source` key in the body is stripped by the schema.

### Web

Skills `figma-to-component` (frames in §9 Q16 and §4) and `ui-verify`. No date library: the device time zone is
the runtime's, so `Intl.DateTimeFormat` and `Date` cover R10 and §8 (see New dependencies).

- **Route** `apps/web/src/app/[lang]/(private)/orgs/[tenant]/agenda/page.tsx` (the spec's `/agenda` is this path).
  Search params `view`, `date`, `appointment`; unreadable values fall back (4.1 step 2).
- **Components** in `agenda/_components/`: `agenda-page.tsx` (layout, wide/narrow via the existing `use-layout`),
  `agenda-header.tsx` (Hoje, previous/next, heading, Dia/Semana `segmented-control`, Novo agendamento),
  `week-strip.tsx` (narrow, dots, day count), `time-grid.tsx` (00:00–24:00, initial scroll 4.1 step 4),
  `day-column.tsx` (empty half-hour buttons, blocks), `appointment-block.tsx` (link, label, short-block form),
  `now-line.tsx`, `preview-block.tsx`, `agenda-state-card.tsx` (empty, error), `new-appointment-dialog.tsx`
  (`dialog`, react-hook-form, Fim auto-fill until edited, conflict check, submit), `client-picker.tsx`,
  `service-picker.tsx` (`combobox`, reuse `/api/clients` and `/api/services` with `status=active`), and
  `appointment-popover.tsx` (`popover`, reads one appointment).
- **Hooks**: `use-agenda-period.ts` (loads every page of the period, R12; one TanStack Query key per period),
  `use-conflict-check.ts` (loads the appointments overlapping the dialog's start-to-end range that are not already
  loaded, R18; returns the earliest-starting overlap).
- **Pure helpers** in `apps/web/src/lib/agenda/`: `period.ts` (day/week bounds, Sunday start, half-hours,
  midnight split), `headings.ts` (§8 period headings, popover date), `time-format.ts` (`useTimeFormat()` returns
  12/24-hour from the interface language now; SPEC-0011 later supplies the setting through the same hook),
  `instants.ts` (local Data/Início/Fim ↔ UTC instants, "(dia seguinte)").
- **Client**: `apps/web/src/lib/api/appointments.ts` (`list`, `get`, `create`) on `createSessionClient("/api/appointments")`,
  parsing responses with the contract schemas, as `lib/api/services.ts`. The agenda, the conflict check, the popover
  and the dialog call only this client; the pickers keep using `lib/api/clients.ts` and `services.ts` unchanged.
- **BFF**: `apps/web/src/app/api/appointments/route.ts` (GET list forwarding `from,to,limit,after`; POST forwarding the
  body), `[appointmentId]/route.ts` (GET), `_lib/appointments.ts`; add `"appointments"` to the `resource` union in
  `api/_lib/http.ts`. Responses parsed with the contract schemas.
- **Navigation**: `sidebar/content.tsx` gives "Agenda Rápida" `path: "agenda"`; the narrow sheet reuses it.
- **i18n**: every key of §8 in both message files; `common.back`, `common.close`, `validation.client.not-found`,
  `validation.service.not-found`, `clients.list.inactiveBadge` and `services.list.inactiveBadge` already exist.
- **Test clock and zone**: `apps/web/vitest.config.mts` sets `TZ=America/Sao_Paulo` for the unit project; tests set
  the clock with fake timers (§10 preamble).

### Tests

Test names start with the AC id. API e2e run on Testcontainers; web tests on vitest + Testing Library with the
BFF mocked through `agenda-harness.tsx`.

| File | ACs |
| --- | --- |
| `apps/api/src/modules/appointments/domain/appointment-requests.spec.ts` (unit, contract order) | 03–10, 98, 141–144, 147 (also run in e2e) |
| `apps/api/test/e2e/appointments.e2e-spec.ts` (create) | 01, 03–20, 88, 89, 94–98, 137, 141–147 |
| `apps/api/test/e2e/appointments-list.e2e-spec.ts` (list, read) | 02, 25–28, 30–39, 43, 100, 140, 148, 149, 174, 177 |
| `apps/api/test/e2e/appointments-tenancy.e2e-spec.ts` | 21–24, 29, 105–110 |
| `apps/api/test/e2e/appointments-privacy.e2e-spec.ts` | 44, 150, 151 |
| `apps/api/test/e2e/appointments-history.e2e-spec.ts` (real appointments; API side of re-verified checks) | 40, 41, 42, 126, 130, 132, 134; API part of 123, 124, 125, 127, 128, 129, 131, 133, 139; plus a tenant-isolation case: an appointment of "studio-bia" sets no `hasHistory` or `recordsWithHistory` in "studio-ana" (RN-02) |
| `apps/api/src/shared/crypto/appointment-notes.cipher.spec.ts` | 150 (wrong context fails) |
| `apps/web/tests/agenda-dates.test.ts` (pure helpers) | 51, 53, 72, 90, 91, 92, 154, 175 (formatting parts) |
| `apps/web/tests/agenda-view.test.tsx` | 45–56, 58–60, 90, 91, 93, 99, 103, 138, 166–171, 175 |
| `apps/web/tests/agenda-dialog.test.tsx` | 61–79, 92, 101, 111–121, 135, 152–163, 172, 173, 176 |
| `apps/web/tests/agenda-popover.test.tsx` | 57, 80–85, 122, 136, 164, 165, 178, 179 |
| `apps/web/tests/nav-sheet.test.tsx` | 102 (AC-0008-40 kept) |
| `apps/web/tests/clients-view.test.tsx` | 123, 124 |
| `apps/web/tests/services-view.test.tsx` | 125, 127, 139 |
| `apps/web/tests/services-narrow.test.tsx` | 128, 129, 131 |
| `apps/web/tests/form-dialogs.test.tsx` | 133 |
| `apps/web/tests/bff-appointments-routes.test.ts` | none directly; forwarding, malformed-id handling and schema parsing of the BFF |

Re-verified deferred checks (§2): AC-0004-15, -33, -71; AC-0005-15, -55, -58, -84, -99, -101, -111, -114; AC-0001-34,
-57, -58; AC-0017-09, as AC-0014-40, -41, -123 to -134, -139. The API half runs against appointments created by
`POST /v1/appointments` in `appointments-history.e2e-spec.ts`: that is the part the stand-ins could not prove. The
web half is unchanged UI behaviour on `hasHistory: true`, already tested with the existing fixtures; those tests get
the AC-0014 id added to their names in the four web test files listed in scope, with no new fixture file. The
earlier "partly" / "(partial, see Deferred checks)" API tests in `forms*.e2e-spec.ts`, `clients-lifecycle`,
`services-lifecycle` and `services-list` are left as they are (they still test the stand-in path) and are not in
scope. `/done` marks each re-verified check in the §11 "Deferred checks" of SPEC-0001, SPEC-0004, SPEC-0005 and
SPEC-0017, naming the AC-0014 test that now proves it.

Deferred from this spec: none of its ACs. Outside its ACs: SPEC-0010 R1/R7 list entries for appointments wait for
SPEC-0010 (§2); the time-format setting itself is verified by SPEC-0011 (AC-0014-175 covers the fallback only).

### Sequence

1. Contracts: `packages/schemas/src/appointments/*`, with their unit spec in
   `apps/api/src/modules/appointments/domain/appointment-requests.spec.ts` (no test file under `packages/schemas`);
   `pnpm --filter @planici/schemas build && pnpm --filter api typecheck && pnpm --filter web typecheck`.
2. Schema and migrations: `schema/appointments.ts`, enum, `0009_appointments`, custom `0010_appointments_no_overlap`;
   `docs/schema.dbml`.
3. Failing tests: API e2e files and fixtures, web test files and harness (test-author).
4. API: appointments module (create, list, read, cipher, cursor), routes, app module; history readers in clients,
   services and forms. `pnpm --filter api test && pnpm --filter api test:e2e`.
5. Web, part 1: API client, BFF routes, `lib/agenda` helpers, i18n keys, sidebar link.
6. Web, part 2: agenda page, grid, header, strip, states.
7. Web, part 3: dialog, pickers, conflict check, popover; re-verified web tests; `ui-verify` in both themes and
   locales, wide and narrow.

Steps 5, 6 and 7 each end with `pnpm --filter web test && pnpm --filter web typecheck && pnpm --filter web lint`.

### Risks

- **`btree_gist` availability.** The exclusion constraint needs it on Neon and in the Testcontainers image. Cheapest
  check: the first e2e run, at the start of step 4 (Testcontainers applies every migration), and `select * from pg_available_extensions where name = 'btree_gist'` on
  the Neon branch (owner, read-only) before deploy.
- **Exclusion violation mapping.** Drizzle/pg must surface SQLSTATE `23P01` and the constraint name through the
  driver error. Check with AC-0014-16 and -18 first in step 4.
- **Tenant cascade vs `no action` FKs.** Deleting a tenant cascades to clients, services and appointments in one
  statement; `no action` defers the check to the statement's end, so it should pass. Check with the existing tenant
  deletion e2e (if any) in step 4.
- **A delete racing a create.** A client or service delete that runs while a create for it is in flight can pass
  its history check and then hit the `no action` foreign key (SQLSTATE `23503`), answering 500 instead of
  `client.has-history` / `service.has-history`. Accepted for the MVP: one professional per tenant makes it unlikely,
  no data is lost (the delete is refused), and mapping `23503` would change the client and service delete handlers,
  outside this scope. Recorded as a follow-up.
- **Device time zone in tests.** Setting `TZ` in the vitest config must apply before `Date` is used. Check with one
  heading test in step 5; fallback is `TZ=America/Sao_Paulo` in the `test` script (would need the owner, since it
  edits `package.json`).
- **Figma vs spec.** The spec is the authority where it differs (no Editar/Cancelar, no month view, no pending
  style). Any other gap found while building goes to the owner, not guessed (§9 Q16, Q23).
- **Large week (AC-0014-59).** 60 blocks across two pages; check render time in the test and with `ui-verify`.

### New dependencies

None. `date-fns`/`@date-fns/tz` were considered: the device time zone is the runtime zone, so native `Date` and
`Intl` suffice. They become worth adding if a tenant time zone arrives (§9 Q1).

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-11-27 | Draft |
| 0.2 | 2026-11-27 | Spec review fixes, all required changes applied; `status` stays Draft. SPEC-0010 removed from `depends_on`; §2 states that appointments join SPEC-0010's R1 and R7 under SPEC-0010 §2's rule; AC-0014-104 withdrawn (§9 Q19). §2 commits to re-verifying with real appointments the criteria deferred to the first scheduling spec (AC-0004-15, -33, -71; AC-0005-15, -55, -58, -84, -99, -101, -111, -114) and SPEC-0001's AC-0001-34, -57, -58 (AC-0014-123 to -134). R6, R11, R12 marked `assumption`. 4.1 step 6 defines an empty half-hour (`assumption`, Q14); 4.1 step 7 and §8 give the empty state its own "Novo agendamento" button; 4.3 step 1, §7 and AC-0014-80: the duration shown is `endsAt` − `startsAt`; §7: extra create keys (`endsAt`, `status`, `source`) are ignored, as in the client and service create requests; §8: `common.save` / `common.cancel` for [Salvar] / Cancelar and the period-heading rule with en-US and cross-year forms. §9: Q1 and Q12 Blocks extended, Q12 names its conflict with RN-25 and RFC §4.2; Q3, Q4, Q7, Q9, Q14 Blocks completed; §10 preamble sets a test clock. AC-0014-21 split (AC-0014-105, -106); AC-0014-36, -46, -64 corrected; AC-0014-105 to -122 added (tenant context, suspended tenant, non-member, picker and Salvar UI states, empty Data, "Arquivado" badge); provisional AC-0014-135 (Q12), -136 (Q4), -137 (Q3, Q4), -138 (Q14). Pending on the owner: §9 Q1 (time zone) and Q2 (slice order), both blocking, and Q12 (RN-25 / RFC §4.2 conflict); no §9 question is decided |
| 0.3 | 2026-12-11 | Amended by SPEC-0017 (approved by Joao Izidoro, 2026-12-11): the view page of a record with history shows "Excluir" disabled (§2, AC-0014-123, -124, -125, -127). `status` stays Draft |
| 0.4 | 2026-12-14 | Spec review fixes 2–4 applied; `status` stays Draft. AC-0014-123, -124, -125, -127 and the §2 bullets rewritten to the SPEC-0017 R4 behavior ("Excluir" shown disabled with the hint) in place of the contradicting notes. AC-0014-139 added: AC-0017-09 re-verified with a real linked appointment (SPEC-0017 §11 deferred check); §2 lists it; SPEC-0017 added to `depends_on`. AC-0014-140 added for `appointmentTo.invalid`. Still pending on the owner: §9 Q1, Q2 and Q12 |
| 0.5 | 2026-12-14 | Owner decisions (Joao Izidoro, 2026-12-14): §9 Q1 device time zone, Q2 slice order confirmed, Q12 no confirmation dialog on create. R10, §2 and 4.2 updated; AC-0014-90 to -93 and AC-0014-135 moved from provisional to "Criteria from decided questions". `status` stays Draft |
| 0.6 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q3, a professional-created appointment starts as `scheduled` (waiting for confirmation); `confirmed` stays a valid status; choosing the initial status in settings is post-MVP. R7, §2 out of scope, §7 contract and data notes, AC-0014-94 and AC-0014-137 updated and moved to "Criteria from decided questions". `status` stays Draft |
| 0.7 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q4 decided as proposed. AC-0014-87, AC-0014-88, AC-0014-89, AC-0014-136 moved to "Criteria from decided questions". `status` stays Draft |
| 0.8 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q5 decided as proposed. AC-0014-95, AC-0014-96 moved to "Criteria from decided questions". `status` stays Draft |
| 0.9 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q6 decided as proposed. `status` stays Draft |
| 0.10 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q7 decided as proposed. AC-0014-97 moved to "Criteria from decided questions". `status` stays Draft |
| 0.11 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q8 decided as proposed. AC-0014-98 moved to "Criteria from decided questions". `status` stays Draft |
| 0.12 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q9 decided as proposed. AC-0014-99 moved to "Criteria from decided questions". `status` stays Draft |
| 0.13 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q10 decided as proposed. AC-0014-100 moved to "Criteria from decided questions". `status` stays Draft |
| 0.14 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q11 decided as proposed. `status` stays Draft |
| 0.15 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q13 decided as proposed. `status` stays Draft |
| 0.16 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q14 decided as proposed. AC-0014-101, AC-0014-138 moved to "Criteria from decided questions". `status` stays Draft |
| 0.17 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q15 decided as proposed. AC-0014-102 moved to "Criteria from decided questions". `status` stays Draft |
| 0.18 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q16, the Figma file is the design base; frame ids recorded. New §9 Q23 names the conflicts between the Figma "calendar flow" and this spec (dialog form, end time, notes, month view, button labels, pending style). `status` stays Draft |
| 0.19 | 2026-12-14 | Revised to the Figma "calendar flow" (owner decisions §9 Q16 and Q23, Joao Izidoro, 2026-12-14). The new appointment form is a dialog over the agenda and the appointment screen a details popover (`appointment=<id>` in the address); no `/agenda/new` or `/agenda/<id>` pages. The professional sets the end: filled in from the service's duration, editable, later than the start and at most 24 hours after it (R5, supersedes Q4). Optional notes, at most 2000 characters, encrypted at rest, returned only on a read (R17, supersedes Q13). The dialog names the appointment in the way by service and time before sending (R18); 409 bodies unchanged. Preview block, narrow week strip with dots and day count, floating "Novo agendamento", current-time line, Figma empty and error cards, week heading "6 – 12 de dezembro de 2026", time ranges "10:00 – 11:00", labels "Início", "Fim", "Observações", "Agendar", "Voltar". No month view (own spec). §1, §2, R2, R5, R9, R15, R17, R18, §4, §6, §7, §8 updated. AC-0014-46, -47, -53, -57, -61, -62, -71 to -85, -88, -89, -92, -101, -111 to -113, -121, -122, -135 to -137 rewritten; AC-0014-86 and -87 withdrawn; AC-0014-141 to -171 added. `status` stays Draft |
| 0.20 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q17, a manual appointment outside availability is not refused; a dialog warns and the professional confirms; blocked times stay refused. Recorded for the availability spec in §2 and R16. `status` stays Draft |
| 0.21 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q18 decided as proposed. `status` stays Draft |
| 0.22 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q19 decided as proposed. `status` stays Draft |
| 0.23 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q20 decided as proposed. `status` stays Draft |
| 0.24 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q21 decided as proposed. `status` stays Draft |
| 0.25 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q21 revised, the 24/12-hour time format is a user setting (requirement), built in SPEC-0011; until set, times follow the interface language. 4.1 step 5 and §2 Dependencies updated. `status` stays Draft |
| 0.26 | 2026-12-14 | Owner decision (Joao Izidoro, 2026-12-14): §9 Q22 decided as proposed. AC-0014-103 moved to "Criteria from decided questions". `status` stays Draft |
| 0.27 | 2026-12-14 | Spec re-check suggestions applied (owner, 2026-12-14); `status` stays Draft. AC-0014-107, -108 send a valid end too. R18, 4.2 steps 8 and 12: the web conflict check covers the time from start to end, including the next day after midnight. §9 Q12 text names [Agendar] and 4.2 steps 10 and 11. §5 splits reading an appointment by a non-member (`tenant.not-found`) from naming another tenant's appointment (`appointment.not-found`) and defines the "Other tenant" column. AC-0014-172 to -179 added (409 fallback message, conflict after midnight, 31-day range accepted, en-US 12-hour default, Data set to today, empty notes stored as null, popover closed by Escape and by selecting outside) |
| 0.28 | 2026-12-14 | 0.28 — approved by Joao Izidoro, 2026-12-14 |
| 0.29 | 2026-12-14 | Implementation plan written (§11); waiting for the owner's approval |
| 0.30 | 2026-12-14 | Plan review fixes (owner chose the 3 blocking items and suggestions 1–7): scope globs for `[lang]`/`[tenant]` written as `*`, `drizzle/meta/*` added, migrations narrowed to 0009 and 0010, `test-app.ts` added; re-verified checks need no file renames and no new fixture (existing web test titles gain the AC-0014 id); `client.inactive` and `service.inactive` named as new keys; cross-tenant history case; rollback keeps `btree_gist`; notes key derived from `FIELD_VALUES_KEY`; whole-minute check in UTC. `plan_status` stays Draft |
| 0.31 | 2026-12-14 | Plan re-check fixes (owner chose the blocking item and suggestions 1–7): `lib/api/appointments.ts` client added to Web and scope; 0.30 row reworded on renames; `btree_gist` risk checked in step 4; web checks after steps 5–7 and typecheck after step 1; `test-app.ts` comment fix limited to the client and service history options; appointments cursor has its own encode/decode, key from `JWT_SECRET`; contract unit spec location named; delete racing a create (500 on `23503`) accepted as a risk and follow-up. `plan_status` stays Draft |
| 0.32 | 2026-12-14 | 0.32 — plan approved by Joao Izidoro, 2026-12-14, after the plan review and its re-check (both 2026-12-14) |
| 0.33 | 2026-12-14 | Implemented per §11: appointment contracts, `appointments` table with the no-overlap exclusion constraint (migrations 0009, 0010), create/list/read API, encrypted notes, real client/service/template history readers, the agenda page, new appointment dialog and details popover. AC-0014-01 to -179 (except withdrawn -86, -87, -104) each tested and passing; review PASS on re-check (2026-12-14). No deferred ACs. `status` stays Approved until the owner accepts the behavior on a running system; ui-verify (screenshots) and the Figma comparison not yet done |
| 0.34 | 2026-12-15 | Status Implemented: Joao Izidoro accepted the agenda, 2026-12-15. Still open: ui-verify (screenshots) and the Figma comparison were not done |
| 0.35 | 2026-12-16 | Amended by SPEC-0020 (approved by Joao Izidoro, 2026-12-15): §4.2 step 15, the close control and Escape with a list open. The dialog is 384 px wide and uses the shared frame |
| 0.36 | 2026-12-16 | Owner decisions (Joao Izidoro, 2026-12-16): Data on its own row, as in Figma, because "(dia seguinte)" did not fit three columns at 384 px (§4.2 step 4); a date picker like JollyUI's for Data, in its own spec (§9 Q24) |
| 0.37 | 2026-12-16 | Amended by SPEC-0023 (approved by Joao Izidoro, 2026-12-16): Data is a date picker (§2, §4.2 steps 4 and 15, §9 Q24) |
| 0.38 | 2026-12-16 | Owner request (Joao Izidoro, 2026-12-16): Início and Fim show "HH:mm" and format the time as it is typed (§4.2 step 4; AC-0014-180 to -182) |
