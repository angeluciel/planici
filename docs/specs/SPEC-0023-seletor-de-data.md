---
id: SPEC-0023
title: Seletor de data
status: Implemented # Draft | Review | Approved | Implemented | Superseded
plan_status: Approved # Draft | Approved
version: 1.6
owner: Joao Izidoro
satisfies: [RF-20, RNF-16, RNF-18]
depends_on: [SPEC-0014, SPEC-0020]
phase: MVP
ticket: -
---

# SPEC-0023 — Seletor de data

## 1. Purpose

In "Novo agendamento", the professional chooses a date (RF-20, RFC §2.2.5). Today Data is a plain text field: the whole date must be typed with its slashes, and there is no calendar, although Figma draws a calendar icon in the field. This spec makes Data a date picker: the date is typed or chosen in a calendar, on a phone and on a computer (RNF-16), with the keyboard too (RNF-18).

The owner chose JollyUI's date picker as the model (SPEC-0014 §9 Q24).

Figma file `rWWne0gLS6YsVEuz4c7Amg`: wide `1267:2596`, narrow `1340:4158`. Both show the field with its icon. The open calendar is not drawn in them: it follows §4 steps 5 and 13, with the look of the existing popovers (§9 Q2).

## 2. Scope

**In scope**
- The field Data of "Novo agendamento": typing, the calendar, and its messages.

**Out of scope**
- Início and Fim. Figma draws a clock icon in them; they stay typed (§9 Q4).
- Date fields of client and service records, which use the browser's own picker (SPEC-0003) (§9 Q3).
- Choosing the agenda's day from a calendar in its header.
- Choosing a range of dates.
- Showing free or busy days in the calendar.

**Amends** (notes added when this one is implemented)
- SPEC-0014 §2, §4.2 step 4 and Q24: Data is this date picker.
- SPEC-0014 §4.2 step 15: with the calendar open, Escape closes only the calendar (SPEC-0020 R12).

## 3. Domain rules

- **R1.** A date has one value, whether it was typed or chosen in the calendar. The field and the calendar always agree.
- **R2.** Any real date with a four-digit year is accepted, past dates included (SPEC-0014 R8). A year with fewer than four digits is an incomplete date, not a year such as 202.
- **R3.** A complete date that does not exist becomes the last day of its month when the user leaves the field: 31/02/2026 becomes 28/02/2026 (§9 Q6). An incomplete date is never completed. One exception, accepted by the owner: the correction also runs when the year has fewer than four digits, so 29/02/202 becomes 28/02/202 on leaving the field, and stays on day 28 if the year is then completed.
- **R4.** The week starts on Sunday in both languages (SPEC-0014 R11).
- **R5.** "Today" is the current day in the device's time zone (SPEC-0014 R10).
- **R6.** What is sent to the API does not change.

## 4. Behavior

1. Data shows the date and a button with a calendar icon. It opens filled in as SPEC-0014 §4.2 step 1 says.
2. **Typing.** The date has three parts: day, month and year, with the slashes always in place. Each empty part shows its placeholder: "dd/mm/aaaa" in pt-BR. Typing digits fills a part and moves to the next one when no further digit can fit. Left and right arrows move between parts, up and down arrows change the part by one, and Backspace erases it. After the last value of the day or the month, the up arrow goes to the first, and the down arrow does the opposite. On an empty part, both arrows start from today's value. A phone shows its numeric keyboard. Enter does what "Agendar" does, as today.
3. The order of the parts follows the page's language: day, month, year in pt-BR; month, day, year in en-US (§9 Q5).
4. **Calendar.** The button opens it next to the field, and so does Alt + down arrow. It shows the month of the date in the field or, without a valid date, the current month. Opening the calendar counts as leaving the field (R3), so it opens on the corrected date.
5. The calendar shows the month and year, a button for the previous month and one for the next, the weekdays from Sunday to Saturday, and the days. Today has an outline and the chosen date a filled background; a screen reader is told which day is the current date and which is selected, in the words of the page's language.
6. Choosing a day fills the field, closes the calendar and returns focus to the button.
7. In the calendar, the arrow keys move by day and week, Page Up and Page Down by month, Home and End to the start and end of the week, and Enter or Space chooses. Focus starts on the chosen date, or on today.
8. Escape, or a press outside, closes the calendar and changes nothing. After Escape, focus returns to what opened the calendar: the button, or the part of the date where Alt + down arrow was pressed. After a press outside, focus goes to what was pressed or, if that cannot receive focus, to the button. Escape closes only the calendar; the dialog stays open, as with the client and service lists (SPEC-0020 R12).
9. Every change to a valid date has the effects it has today: the preview in the grid and the conflict check (SPEC-0014 §4.2 steps 7 and 8). While the date is empty, incomplete or not yet corrected (R3), there is no preview and no check, and a preview or "Horário ocupado" message already showing goes away.
10. "Agendar" with Data empty shows "Informe a data."; with it incomplete, "Data ou início inválido.", as today. A date that does not exist is corrected first (R3), and the corrected date is sent. The message goes away at the first change to the date, even if the date is still not valid, and no message shows under Data again until the next "Agendar".
11. While the appointment is being sent, the field and its button cannot be used.
12. The calendar opens and closes with the shared timing for popovers, and only fades with reduced motion (`docs/architecture/motion.md`).
13. On a narrow screen the calendar fits the width without sideways scrolling, and each day can be pressed in an area of at least 40 × 40 px. If it does not fit below the field, it opens above it. If it fits in neither place, it stays inside the screen and scrolls, so that every day can be reached.

## 5. Permissions and tenant isolation

Unchanged from SPEC-0014 §5. This spec changes how a date is entered, reads no new data and adds no request.

## 6. Errors

No new key. `appointmentDate.required` and `appointmentStart.invalid` show under Data as today (SPEC-0014 §6, §8).

## 7. Contract impact

None. Breaking: no.

## 8. UI states

| State | What shows | Copy key |
| --- | --- | --- |
| Loading | Never: nothing is loaded | — |
| Empty | Placeholders of the three parts | `common.date-picker.placeholder.*` (new) |
| Filled in | The date | — |
| Calendar open | Month, weekdays, days, today and the chosen date marked | below |
| Error | Red border and the message under the field, announced; a screen reader is told that Data is invalid and reads the message as its description | `validation.appointmentDate.required`, `validation.appointmentStart.invalid` |
| Disabled | The field and button dimmed while sending | — |

| Key (new, under `common.date-picker`) | pt-BR | en-US |
| --- | --- | --- |
| `open` | Escolher data no calendário | Choose date from calendar |
| `previous-month` | Mês anterior | Previous month |
| `next-month` | Próximo mês | Next month |
| `placeholder.day` | dd | dd |
| `placeholder.month` | mm | mm |
| `placeholder.year` | aaaa | yyyy |

The names of the parts read by screen readers ("dia", "mês", "ano"; "day", "month", "year"), month and weekday names, and the words for the current and the selected day, come from the language's own conventions.

## 9. Open questions

| # | Question | Proposed answer | Blocks |
| --- | --- | --- | --- |
| 1 | ~~What is it built on? JollyUI's site now says "This project is archived" and sends people to shadcn/ui, which supports the same base, React Aria.~~ | **Decided (owner, 2026-12-16):** React Aria, with shadcn/ui's version as the starting point and Planici's own look. It adds `react-aria-components` and `@internationalized/date`, which the owner installs. The bundle size is measured in the plan. | — |
| 2 | ~~Figma shows the field, but no open calendar was found in its frames.~~ | **Decided (owner, 2026-12-16):** no drawing. The description of §4 steps 5 and 13 applies, with the look of the existing popovers. | — |
| 3 | ~~Do the date fields of client and service records get the same picker now?~~ | **Decided (owner, 2026-12-16):** no. They need an easy way to reach a birth year, and a limit of 1900 to 2100. A later spec can reuse this one. | — |
| 4 | ~~Figma draws a clock icon in Início and Fim. Is a time picker part of this?~~ | **Decided (owner, 2026-12-16):** no. They stay typed, without the icon, until a spec of their own. | — |
| 5 | ~~In en-US the date is typed as day/month/year today, as in Portuguese. Should it follow the language?~~ | **Decided (owner, 2026-12-16):** yes, month/day/year in en-US. The placeholders show the order. | — |
| 6 | ~~What happens with a date that does not exist, such as 31/02? Some date fields change it to the closest real date.~~ | **Decided (owner, 2026-12-16), replacing the first answer (keep it and show an error):** it becomes the last day of its month on leaving the field, as the chosen base does (R3). | — |
| 7 | ~~Today a whole date can be pasted into the field. Does that have to keep working?~~ | **Decided (owner, 2026-12-16):** not required. | — |
| 8 | ~~Is there a "Hoje" button in the calendar?~~ | **Decided (owner, 2026-12-16):** no. Today is marked, and the agenda already has "Hoje". | — |

## 10. Acceptance criteria

Unless stated otherwise: the dialog "Novo agendamento" is open in pt-BR on a page 1280 px wide, and today is 2026-12-16.

```gherkin
AC-0023-01
Given Data is empty
When  the user types "01122026" in it
Then  Data reads 01/12/2026
```

```gherkin
AC-0023-02
Given Data is empty
Then  it shows "dd/mm/aaaa"
```

```gherkin
AC-0023-03
Given the page is in en-US and Data is empty
When  the user types "12012026" in it
Then  Data reads 12/01/2026 and the preview is on 2026-12-01 once Início and Fim are valid
```

```gherkin
AC-0023-04
Given Data reads 01/12/2026 and focus is on the day
When  the user presses the up arrow
Then  Data reads 02/12/2026
```

```gherkin
AC-0023-05
Given Data reads 01/12/2026
When  the user presses the calendar button
Then  a calendar of "dezembro de 2026" opens, where day 1 has a filled background and is exposed as selected
And   day 16 has an outline and is exposed as the current date
And   its weekdays go from Sunday to Saturday
```

```gherkin
AC-0023-06
Given Data is empty
When  the user opens the calendar
Then  it shows "dezembro de 2026" with no chosen day and focus on day 16
```

```gherkin
AC-0023-07
Given the calendar of December 2026 is open
When  the user presses day 20
Then  Data reads 20/12/2026, the calendar is closed and focus is on the calendar button
```

```gherkin
AC-0023-08
Given the calendar of December 2026 is open
When  the user presses "Próximo mês"
Then  it shows "janeiro de 2027" and Data is unchanged
```

```gherkin
AC-0023-09
Given the calendar is open with focus on 2026-12-16
When  the user presses <key>
Then  focus is on <date>

Examples:
  | key         | date       |
  | Left arrow  | 2026-12-15 |
  | Right arrow | 2026-12-17 |
  | Up arrow    | 2026-12-09 |
  | Down arrow  | 2026-12-23 |
  | Home        | 2026-12-13 |
  | End         | 2026-12-19 |
  | Page Up     | 2026-11-16 |
  | Page Down   | 2027-01-16 |
```

```gherkin
AC-0023-10
Given the calendar is open with focus on 2026-12-17
When  the user presses Enter or, in a second case, Space
Then  Data reads 17/12/2026 and the calendar is closed
```

```gherkin
AC-0023-11
Given focus is in Data
When  the user presses Alt + down arrow
Then  the calendar opens with focus on the chosen date
```

```gherkin
AC-0023-12
Given Data reads 01/12/2026 and the calendar was opened with its button
When  the user presses Escape
Then  the calendar closes, the dialog stays open, Data still reads 01/12/2026 and focus is on the calendar button
```

```gherkin
AC-0023-13
Given Data reads 01/12/2026 and the calendar is open
When  the user presses the field Observações
Then  the calendar closes, Data still reads 01/12/2026 and focus is in Observações
```

```gherkin
AC-0023-14
Given an appointment "Consulta de retorno" on 2026-12-20 from 09:00 to 10:00, Início 09:30 and Fim 10:30
When  the user chooses day 20 in the calendar
Then  "Horário ocupado: Consulta de retorno, 09:00 – 10:00." shows under Início and Fim
```

```gherkin
AC-0023-15
Given the other required fields are filled in and Data is empty
When  the user presses "Agendar"
Then  "Informe a data." shows under Data and no request is sent
```

```gherkin
AC-0023-16
Given the other required fields are filled in and Data has only the day and the month
When  the user presses "Agendar"
Then  "Data ou início inválido." shows under Data and no request is sent
```

```gherkin
AC-0023-17
Given the other required fields are valid and the user typed "31022026" in Data
When  they leave the field
Then  Data reads 28/02/2026 and the preview is on 2026-02-28
```

```gherkin
AC-0023-18
Given the device is in America/Manaus
When  the user sends the dialog with 01/12/2026 chosen in the calendar, Início 10:00 and Fim 11:00
Then  the request carries startsAt "2026-12-01T14:00:00Z"
```

```gherkin
AC-0023-19
Given the user chooses 2026-12-01, a past date, in the calendar and fills in the rest
When  they press "Agendar" and the API answers 201
Then  the toast "Agendamento criado" shows
```

```gherkin
AC-0023-20
Given the request to create the appointment is running
Then  Data and its calendar button cannot be used
```

```gherkin
AC-0023-21
Given a page 360 px wide and 640 px high
When  the user opens the calendar
Then  all of it is inside the screen, without sideways scrolling, and every day of the month can be reached
And   each day has an area of at least 40 × 40 px
```

```gherkin
AC-0023-22
Given a screen reader
When  focus enters Data
Then  the label "Data", the part's name and its value are read
And   the calendar button reads "Escolher data no calendário"
```

```gherkin
AC-0023-23
Given the device asks for reduced motion
When  the user opens the calendar
Then  it fades in without changing size or place
```

```gherkin
AC-0023-24
Given "Informe a data." shows under Data
When  the user chooses a date
Then  the message goes away
```

```gherkin
AC-0023-25
Given "Informe a data." shows under Data
When  the user types one digit in it
Then  no message shows under Data
```

```gherkin
AC-0023-26
Given "Data ou início inválido." shows under Data, which has only the day and the month
When  the user types the year
Then  the message goes away
```

```gherkin
AC-0023-27
Given Início and Fim are valid and Data reads 01/12/202, with a three-digit year
Then  there is no preview and no conflict check
And   "Agendar" shows "Data ou início inválido." under Data and sends no request
```

```gherkin
AC-0023-28
Given the preview and a "Horário ocupado" message show for a valid date
When  the user erases the day with Backspace
Then  the day shows "dd" and both the preview and the message go away
```

```gherkin
AC-0023-29
Given focus is on the day of Data
When  the user presses the right arrow, and then the left arrow
Then  focus is on the month, and then on the day again
```

```gherkin
AC-0023-30
Given Data reads 31/12/2026 and focus is on the day
When  the user presses the up arrow
Then  Data reads 01/12/2026
```

```gherkin
AC-0023-31
Given Data is empty and focus is on the day
When  the user presses the up arrow
Then  the day reads 16, and the month and year are still empty
```

```gherkin
AC-0023-32
Given the calendar was opened with Alt + down arrow from the month of Data
When  the user presses Escape
Then  the calendar closes and focus is on the month
```

```gherkin
AC-0023-33
Given a page where the calendar fits above Data but not below it
When  the user opens the calendar
Then  it opens above Data, inside the screen
```

```gherkin
AC-0023-34
Given the user presses "Agendar" with Data empty
Then  Data is exposed as invalid and "Informe a data." as its description
```

```gherkin
AC-0023-35
Given a phone
When  the user presses a part of Data
Then  the numeric keyboard shows
```

```gherkin
AC-0023-36
Given the user typed "31022026" in Data
When  they open the calendar, with the button or with Alt + down arrow
Then  Data reads 28/02/2026 and the calendar shows "fevereiro de 2026" with focus on day 28
```

```gherkin
AC-0023-37
Given the other required fields are valid and the user typed "31022026" in Data
When  they press Enter in it, or "Agendar"
Then  one request is sent, for 2026-02-28
```

```gherkin
AC-0023-38
Given Data reads 01/12/202, with a three-digit year
When  the user opens the calendar
Then  it shows "dezembro de 2026" with no chosen day and focus on day 16
```

```gherkin
AC-0023-39
Given Início and Fim are valid
When  the user types "31022026" in Data and does not leave it
Then  there is no preview and no conflict check
```

## 11. Implementation plan

Web and message files only.

```scope
apps/web/src/components/ui/inputs/date-picker.tsx
apps/web/src/components/ui/inputs/date-picker-calendar.tsx
apps/web/src/components/ui/inputs/date-picker.stories.tsx
apps/web/src/lib/date-parts.ts
apps/web/src/lib/agenda/instants.ts
apps/web/src/app/*/agenda/_components/new-appointment-dialog.tsx
apps/web/tests/date-parts.test.ts
apps/web/tests/date-picker.test.tsx
apps/web/tests/agenda-dates.test.ts
apps/web/tests/agenda-dialog.test.tsx
apps/web/tests/agenda-harness.tsx
packages/i18n/messages/pt-BR.json
packages/i18n/messages/en-US.json
docs/specs/SPEC-0014-*.md
docs/specs/SPEC-0023-seletor-de-data.md
```

### What was checked first

A throwaway prototype, outside the repository, ran in Chromium with React Aria 3.54 inside Base UI 1.8's dialog and popover.

| Question | Result |
| --- | --- |
| What happens to 31/02 (Q6)? | It stays as typed inside the field and becomes 28/02 on leaving it, also when leaving by "Agendar", by the calendar button or with Alt + down arrow. A date with an empty part is left alone; one with a short year is not (R3). |
| Can we see an incomplete date? | Not through `onChange`, which is silent for incomplete dates and reports years such as 20 and 202 as real. The parts shown can be read from the field's state, which the library shares through `DateFieldStateContext`, so we read those. |
| Enter | Nothing happens in the parts, so we handle it. Today it sends the form. |
| Home and End | React Aria goes to the start and end of the month. §4 step 7 asks for the week; handling the two keys ourselves gave 13 and 19 December. |
| Typing, order in en-US, arrows, empty part, day 31 up | As the spec says. |
| Escape, press outside, choosing a day | As the spec says; the dialog stays open and focus goes where §4 asks. |

### Dependencies

`react-aria-components` and `@internationalized/date`, as decided in Q1, installed by the owner. The pieces used are about 63 KB minified and gzipped, without React, added to the agenda page. shadcn/ui's version is a reference for structure. No other dependency.

### Contracts, persistence, API

None.

### Web

1. **`lib/date-parts.ts`** (new): `DateParts`, a day, month and year that can each be `null`. Functions: parts from "2026-12-01"; the date of some parts, or `null` when one is missing, the year has fewer than four digits or the date is not real (`isCalendarDate`); and whether all are empty.
2. **`date-picker.tsx`** (new): the field, shared and free of agenda code. Props: `label`, `defaultValue` and `onChange` (`DateParts`), `error`, `disabled`, and a `ref` with `focus()`.
   - `DateField`, `DateInput` and `DateSegment`, inside `I18nProvider`. `shouldForceLeadingZeros` keeps 01/12; `placeholderValue` is today, for the arrows on an empty part. Locale from next-intl.
   - A small child reads the parts shown from `DateFieldStateContext`, and reports each change. The field holds its own state and `defaultValue` only starts it: nothing in the dialog changes Data from outside. `onChange` of the library is not used. A date chosen in the calendar is written through the state's `setValue`.
   - Enter in a part first applies the correction (`confirmPlaceholder` of the same state), then presses the form's submit button, once the form has the corrected date. A disabled button does nothing, as with Enter today.
   - Looks: the slots of `inputVariants`, so it matches Início and Fim. The label, the error's `role="alert"` and its id work as in `TextField`. Each part gets `aria-invalid` and is described by the message.
   - Alt + down arrow is caught before the part sees it, so the part does not also go down by one.
3. **`date-picker-calendar.tsx`** (new): the calendar, with `Calendar`, `CalendarGrid` and `CalendarCell`, `firstDayOfWeek="sun"`. Home and End are handled as above, through `focusedValue`. It opens after the correction, so it starts on the corrected date; in the prototype it started on today. Its value and first month come from `date-parts.ts`, not from the field's state: with a short year the value is `null` and it starts on today.
   - It opens in Base UI's `Popover`, used directly. The shared `popover.tsx` has a title, a close button and a backdrop that takes the press, so focus could not go to the field pressed (AC-13). React Aria's own popover is not used, because the dialog must know that the calendar is inside it.
   - `finalFocus` returns to what opened it, or to the button after a day is chosen.
   - Placed below Data and flipped above when needed; `max-h-(--available-height)` with its own scroll. Cells are 40 × 40 px.
   - Surface, border and shadow of the existing popovers. Today: outline. Chosen: brand fill.
   - Enters and leaves with Motion, `durations.normal`, from 96%; with reduced motion only a fade, `durations.instant`.
4. **`new-appointment-dialog.tsx`**: `date` becomes `DateParts`, in a `Controller`, whose `ref` keeps today's behavior of focusing the first field with an error.
   - A change uses `setValue` without validation plus `clearErrors("date")`. The form's own `onChange` would validate again and swap one message for the other (§4 step 10).
   - Preview and conflict check already stop without a valid date; they now receive `null` from the parts.
   - `disabled` while sending. `TextField` stays for Início and Fim.
5. **`instants.ts`**: `formatDateInput` and `parseDateInput` are removed; the dialog was their only user.
6. **Messages**: the keys of §8 under `common.date-picker`, in both files.

### Tests

P = `tests/date-picker.test.tsx`; D = `tests/agenda-dialog.test.tsx`; L = `tests/date-parts.test.ts`; S = `date-picker.stories.tsx` (Chromium). Every name starts with its AC.

| AC | File | Test |
| --- | --- | --- |
| 01 | P | typing 01122026 reads 01/12/2026 |
| 02 | P | empty shows dd/mm/aaaa |
| 03 | D | en-US: typing 12012026 puts the preview on 2026-12-01 |
| 04 | P | up arrow on the day |
| 05 | P | month, chosen day, today and Sunday-first weekdays |
| 06 | P | empty: current month, no chosen day, focus on today |
| 07 | S | choosing day 20 fills, closes and focuses the button |
| 08 | P | next month leaves the date unchanged |
| 09 | S | each key of the table |
| 10 | S | Enter and Space choose |
| 11 | S | Alt + down arrow opens on the chosen date and does not change it |
| 12 | S | Escape closes only the calendar, inside a dialog |
| 13 | S | pressing another field closes it and focuses that field |
| 14 | D | a day chosen in the calendar shows the conflict |
| 15 | D | empty: Informe a data., no request |
| 16 | D | only day and month: the invalid message, no request |
| 17 | S, D | 31/02/2026 becomes 28/02/2026 on leaving the field (S), and the preview follows (D) |
| 18 | D | Manaus: startsAt 2026-12-01T14:00:00Z |
| 19 | D | a past date is created |
| 20 | D | field and button disabled while sending |
| 21 | S | 360 × 640: inside the screen, all days reachable, 40 px cells |
| 22 | P | names of the parts; name of the button |
| 23 | P | reduced motion: fade only, with `useReducedMotion` mocked as in `dialog.test.tsx` |
| 24 | D | choosing a date clears the message |
| 25 | D | the first digit clears the message and shows no other |
| 26 | D | typing the missing year clears the message |
| 27 | D, L | year 202: no preview, no check, refused |
| 28 | D | erasing the day removes preview and conflict |
| 29 | P | left and right arrows |
| 30 | P | day 31 up goes to 1 |
| 31 | P | up on an empty day gives today's, the rest stays empty |
| 32 | S | Escape returns to the part that opened it |
| 33 | S | opens above when only that fits |
| 34 | P | invalid, described by its message |
| 35 | P | the parts ask for the numeric keyboard (`inputmode`) |
| 36 | S | 31/02, then the button or Alt + down arrow: February 2026, focus on 28 |
| 37 | S, D | Enter and "Agendar" with 31/02: the field corrects first (S); one request, for 2026-02-28 (D) |
| 38 | P | year 202: the calendar shows the current month, no chosen day |
| 39 | D | 31/02/2026 before leaving the field: no preview, no check |

No deferred checks, except that P proves only `inputmode` for AC-35: the keyboard itself is checked on a real phone by the owner.

**Existing tests that change**, because Data is no longer one text input:
- `agenda-harness.tsx`: its header contract and the helper that fills Data, which focuses the parts, types into them and can leave the field, so that the correction runs; a new helper reads the date shown.
- `agenda-dialog.test.tsx`: the lines that read or type Data use those helpers. No expected value changes.
- `agenda-dates.test.ts`: cases for the two removed functions move to L.

**Manual check** with skill `ui-verify`: both themes and languages, 1280 and 360 px, keyboard only, reduced motion, against the two Figma frames.

CI does not run Storybook, so AC-07, -09 to -13, -21, -32, -33 and -36, and the browser half of AC-17 and -37, are only checked by a local run.

### Sequence

1. The owner creates the branch, commits the approved spec, installs the dependencies with pnpm and commits that. Nothing starts before it.
2. Gate: the harness helper types a date in jsdom. If it cannot, stop and go back to the owner, because D cannot run in Storybook. Then the failing tests (`test-author`), committed with the code that makes them pass.
3. Parts and field, with messages, L, and P except AC-05, -06, -08, -23, -38 and the button of -22. Commit: `feat(web): add a date field typed by parts [SPEC-0023]`.
4. Calendar and its button, with S and the rest of P. Commit: `feat(web): add the calendar to the date field [SPEC-0023]`.
5. Dialog, harness, D. Commit: `feat(web): choose the appointment date in a date picker [SPEC-0023]`.
6. Checks, `/review`, the notes in SPEC-0014 and this spec's status. Commit: `docs(specs): mark SPEC-0023 implemented [SPEC-0023]`.

### Risks

- **The order between the correction and what follows** (opening the calendar, sending with Enter). Build AC-17, -36 and -37 first; they decide how the field reports its parts.
- **Typing in jsdom.** The parts listen to `beforeinput`, not to a change of value. Step 2 checks this before anything is built.

## 12. Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-16 | Draft, from SPEC-0014 §9 Q24, the Figma frames of "Novo agendamento", the current dialog and the documentation of JollyUI and React Aria. |
| 0.2 | 2026-12-16 | Owner decisions on Q1 to Q8, all as proposed. No open question left. |
| 0.3 | 2026-12-16 | Readiness review, all changes accepted by the owner: focus after closing (§4 step 8), when messages go away (step 10), short years (R2), preview and conflict message removed with an invalid date (step 9), calendar on a low screen (step 13), arrows and numeric keyboard (step 2), marks of today and the chosen date (step 5), invalid state for screen readers (§8). AC-05, -06, -09, -10, -12, -13 and -21 reworded; AC-25 to -35 added. |
| 1.0 | 2026-12-16 | 1.0 — approved by Joao Izidoro, 2026-12-16 |
| 1.1 | 2026-12-16 | Implementation plan drafted after a prototype. It proposes `react-aria` and `react-stately` in place of `react-aria-components` (Q1), because only the hooks can keep 31/02 as typed (Q6). |
| 1.2 | 2026-12-16 | Amended by the owner, 2026-12-16: a date that does not exist becomes the last day of its month on leaving the field (Q6, R3, §4 steps 2, 4, 9 and 10; AC-17 and -26 reworded, AC-36 and -37 added). Enter in Data keeps doing what it does today. The plan returns to `react-aria-components`, as in Q1. |
| 1.3 | 2026-12-16 | Plan review, all changes accepted by the owner: exception for a short year (R3), AC-38 and -39 added, test helper checked before any code, tests split by commit, AC-23 also run in CI. |
| 1.4 | 2026-12-16 | 1.4 — plan approved by Joao Izidoro, 2026-12-16 |
| 1.5 | 2026-12-16 | Amended by the owner, 2026-12-16, after the code review: the names of the parts come from the date library, in the page's language, instead of keys of our own (§8) |
| 1.6 | 2026-12-16 | Implemented: AC-0023-01 to -39, accepted by the owner, 2026-12-16. AC-35 is proven by `inputmode`; the keyboard on a real phone was not reported. |
