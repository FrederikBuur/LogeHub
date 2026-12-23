# Feature: RSVP

**Status:** ✅ Done

## Purpose
The host needs to know how many to buy food and drinks for, and everyone wants to know who is coming. Each member answers on the site instead of in a chat thread.

## User stories
- As a member, I want to answer whether I am coming to an upcoming evening or event, and change my answer.
- As a member, I want to see who is coming, who is not, and who has not answered.
- As a member, I want to see on the front page whether I still need to answer for the next one.
- As a member, I want to be asked for the answers I am missing, so I do not forget them.
- As a member, I want to look back at who said yes to a past evening.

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
- **Open through the date itself** (Danish time). After that, answers cannot be given or changed. They are still shown, worded as what people answered, since that is not the same as who was there (changed 2026-12-23; they were hidden at first).
- **Changing the date clears the answers**, since a yes to one date is not a yes to another. Changing anything else keeps them.
- **Answers never block deletion.** They are deleted with the evening or event.
- Answers are visible to every member. Members who have not entered a name are not listed.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/rsvps` | Every member's status for each evening and event from today onwards, and for the past ones that someone answered, ordered by date |
| PUT | `/api/rsvps/{eveningId}` | Set your own answer |

- Both require a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`).
- GET response: `[{ "eveningId": "…", "members": [{ "id": "…", "name": "…", "status": "coming" }] }]`, members sorted by name. `status` is `host`, `coming`, `not_coming` or `no_answer`.
- PUT request: `{ "coming": true }`. Returns 204. Sending the same answer again is fine.
- PUT errors: 400 `coming: ["required"]`, 404 for an unknown evening, `409 evening_in_past`, and `409 host_is_coming` if you are the host.
- The evening endpoints keep their requests and responses. Updating an evening's date also clears its answers.

No new packages.

## Pages
UI text is in Danish.

- **Popup:** one card below the host or place, with your own answer on top and the other members below.
  - *No answer yet:* the top is green, with "Kommer du?", the number coming ("{n} kommer") and the buttons "Ja, jeg kommer" and "Nej".
  - *Answered:* the top shrinks to "Du kommer" (green) or "Du kommer ikke" (grey), with the number coming and "Skift", which brings the question back. The host sees "Du er vært", without "Skift".
  - *The other members:* one row each, with a filled green check (coming), a dashed circle ("Mangler svar") or a red cross ("Kommer ikke"). The host is first ("Vært"), then those coming, those without an answer and those not coming. Names are never shortened.
  - *After the date:* the top is grey with "{n} sagde ja", and all members are listed, you too, with "Sagde nej" and "Svarede ikke". Nothing can be changed. Past ones that nobody answered have no card.
  - A new answer shows once it is saved. The buttons are disabled meanwhile.
- **Reminder:** a bar along the bottom of the screen, like the one that offers a passkey, for the first evening or event ahead that is missing your answer: "Kommer du?", a link to it ("Aften hos {host}" or the event's name) and the date, with "Ja, jeg kommer", "Nej" and "Ikke nu". After an answer it shows "Du kommer" or "Du kommer ikke" for about a second, so a double tap does not answer twice, and then asks about the next one that is missing.
  - "Ikke nu" hides it until the next visit (kept in the browser's session storage).
  - Only one bar shows at a time. This one goes before the passkey offer, which then waits until the page is loaded again.
- **Table:** the next evening or event's card shows "Kommer du?" on its bottom line, next to the arrow, until you have answered. After that, and for the host, it shows the number coming, "{n} kommer". The card keeps its height, so the table keeps its size: a long theme or place ends in "…" on the card, and is shown in full in the popup.
- **Edit form:** when the date is changed and someone has answered, a note by the date field says "Svarene nulstilles, når datoen ændres."
- Errors: "Dit svar kunne ikke gemmes. Prøv igen.", "Datoen er gået, så du kan ikke svare længere." and "Svarene kunne ikke hentes." If the answers cannot be fetched, the evenings still show.

## Out of scope
- "Måske", comments, guests and dietary needs.
- Answering for another member.
- A deadline, and reminders by email ("Notifications" in `BACKLOG.md`).
- Start time, dress code and practical info ("Invitation" in `BACKLOG.md`).
- Who actually attended past evenings, and statistics.
- Numbers in the list of evenings.

## Acceptance criteria
- [x] A member can answer for an upcoming evening or event, and change the answer.
- [x] The popup shows who is coming, who is not and who has not answered.
- [x] A bar on the page asks for missing answers, one at a time, and can be put off.
- [x] The card on the table asks for an answer until there is one, then shows how many are coming, without changing the table's size.
- [x] The host counts as coming without answering, also after the host is changed.
- [x] Past evenings and events show the answers that were given, and accept no new ones.
- [x] Changing the date clears the answers, and other edits keep them.
- [x] An evening or event with answers can be deleted.
- [x] Integration tests cover both endpoints, the rules, validation, 401, 403 and 404.
- [x] The pages work on mobile.

## Decided questions
- "Måske" as a third answer? No, two answers give the host a clear number (decided 2026-12-23).
- The look of the popup? One card with the question on top and a row per member, picked from 20 mock-ups (decided 2026-12-23).
