# Feature: RSVP

**Status:** 📋 Spec awaiting approval

## Purpose
The host needs to know how many to buy food and drinks for, and everyone wants to know who is coming. Each member answers on the site instead of in a chat thread.

## User stories
- As a member, I want to answer whether I am coming to an upcoming evening or event, and change my answer.
- As a member, I want to see who is coming, who is not, and who has not answered.
- As a member, I want to see on the front page whether I still need to answer for the next one.

## Prerequisites
[Evenings](evenings.md) and [events](events.md).

## Data model
**Rsvp** (new table `rsvps`, with row level security on and no policies, like the other tables)

| Field | Type | Notes |
|---|---|---|
| EveningId | uuid | PK, part 1. FK → Evening, deleted with it. Covers events too, since they share a table |
| MemberId | uuid | PK, part 2. FK → Member |
| Coming | boolean | Required |
| UpdatedAt | timestamptz | Set by the backend |

No row means no answer. The migration only adds this table. Existing data is not touched.

## Rules
- **Two answers:** coming or not coming. An answer can be changed, but not taken back to "no answer".
- **Only your own answer.** Nobody can answer for another member.
- **The host is always coming** and does not answer. This follows the evening's current host: if the host changes, the new host counts as coming, and the old host goes back to the answer they gave before, or to no answer. Events have no host, so everyone answers.
- **Open through the date itself** (Danish time). After that, answers cannot be given or changed and are no longer shown: they say what people planned, not who was there.
- **Changing the date clears the answers**, since a yes to one date is not a yes to another. Changing anything else keeps them.
- **Answers never block deletion.** They are deleted with the evening or event.
- Answers are visible to every member. Members who have not entered a name are not listed.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/rsvps` | Every member's status for each evening and event from today onwards, ordered by date |
| PUT | `/api/rsvps/{eveningId}` | Set your own answer |

- Both require a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`).
- GET response: `[{ "eveningId": "…", "members": [{ "id": "…", "name": "…", "status": "coming" }] }]`, members sorted by name. `status` is `host`, `coming`, `not_coming` or `no_answer`.
- PUT request: `{ "coming": true }`. Returns 204. Sending the same answer again is fine.
- PUT errors: 400 `coming: ["required"]`, 404 for an unknown evening, `409 evening_in_past`, and `409 host_is_coming` if you are the host.
- The evening endpoints keep their requests and responses. Updating an evening's date also clears its answers.

No new packages.

## Pages
UI text is in Danish.

- **Popup** (evening or event from today onwards): a section "Hvem kommer?" below the host or place.
  - Two buttons, "Kommer" and "Kommer ikke", with your answer marked. The host sees "Du er vært, så du kommer." instead.
  - Below them, the members in up to three groups, each with its number: "Kommer (3)", "Kommer ikke (1)" and "Mangler svar (2)". Empty groups are left out. The host is in the first group, as "{name} (vært)". Names are never shortened.
  - A new answer shows once it is saved. The buttons are disabled meanwhile.
- **Table:** the next evening or event's card shows "Kommer du?" on its bottom line, next to the arrow, until you have answered. After that, and for the host, it shows the number coming, "{n} kommer". The card keeps its height, so the table keeps its size.
- **Edit form:** when the date is changed and someone has answered, a note by the date field says "Svarene nulstilles, når datoen ændres."
- Errors: "Dit svar kunne ikke gemmes. Prøv igen.", "Datoen er gået, så du kan ikke svare længere." and "Svarene kunne ikke hentes." If the answers cannot be fetched, the evenings still show.

## Out of scope
- "Måske", comments, guests and dietary needs.
- Answering for another member.
- A deadline, reminders and emails ("Notifications" in `BACKLOG.md`).
- Start time, dress code and practical info ("Invitation" in `BACKLOG.md`).
- Who actually attended past evenings, and statistics.
- Numbers in the list of evenings.

## Acceptance criteria
- [ ] A member can answer for an upcoming evening or event, and change the answer.
- [ ] The popup shows who is coming, who is not and who has not answered.
- [ ] The card on the table asks for an answer until there is one, then shows how many are coming, without changing the table's size.
- [ ] The host counts as coming without answering, also after the host is changed.
- [ ] Past evenings and events show no answers and accept none.
- [ ] Changing the date clears the answers, and other edits keep them.
- [ ] An evening or event with answers can be deleted.
- [ ] Integration tests cover both endpoints, the rules, validation, 401, 403 and 404.
- [ ] The pages work on mobile.

## Build plan
- **Shared:** `Shared/Rsvps/Rsvp.cs` and `RsvpRepository.cs`, the entity in `AppDbContext`, the migration `AddRsvps`, and the error code `host_is_coming`. Saving is one upsert, so a double tap cannot fail.
- **API:** `Features/Rsvps/` with `RsvpsEndpoints`, `GetRsvps` and `SetRsvp`. `UpdateEvening` clears the answers when the date changes, in the same transaction as the edit.
- **Web:** `api/rsvps.ts`, `features/rsvps/useRsvps.ts` and `RsvpSection.tsx`, plus changes to `HomePage`, `EveningPage`, `TableOverview` and `EveningForm`.
- **Tests:** `RsvpsEndpointsTests.cs`, and the date change and deletion in `EveningsEndpointsTests.cs`.
- **Docs:** `evenings.md`, `events.md`, `decisions.md` and `BACKLOG.md`.
