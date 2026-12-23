# Feature: Events

**Status:** ✅ Done

## Purpose
The lodge also does things that are not an evening in a season, such as the yearly Christmas dinner: they go out to eat, and nobody hosts, picks a theme or plans activities. Events put these in the same list as the evenings, without affecting the seasons.

## User stories
- As a member, I want to add an event with a name, a date and a place, so everyone knows when and where it is.
- As a member, I want to see events together with the evenings, and tell them apart at a glance.
- As a member, I want events left out of the seasons and the host rotation.

## Prerequisites
[Evenings](evenings.md) and [host rotation](host-rotation.md).

## Data model
Events are rows in the `evenings` table with their own type.

| Field | Type | Evening | Event |
|---|---|---|---|
| Type | text | `evening` | `event` |
| Date | date | Required | Required |
| Name | text | Empty | Required, max 100 characters |
| Place | text | Empty | Optional, max 100 characters |
| HostMemberId | uuid | Required | Empty |
| Season | int | Required | Empty |
| Theme | text | Optional | Empty |

A check constraint enforces this. Evenings from before this feature got the type `evening`.

## Rules
- **The type is chosen on creation** and cannot be changed.
- **One per date**, across both types: an event and an evening cannot share a date.
- **Past events cannot be deleted**, like past evenings. An event can be deleted on its own date. Past events can be created and edited.
- **Nothing about an event is secret.** Every member can see, create, edit and delete events.
- **Events never count** in the current season, the host rotation or a season's number of evenings.
- **Nothing repeats by itself.** Each year's event is added by hand, since the date and place change.

## API
The endpoints are the ones for evenings, `/api/evenings`, with `type`, `name` and `place` added to the request and response.

- **Create:** `type` is `evening` or `event`. Left out, it is `evening`. Any other value returns 400 with `type: ["not_allowed"]`.
- **Update:** `type` may be left out. A type other than the existing one returns 400 with `type: ["not_allowed"]`.
- **Validation of events:** `date` and `name` are `required`; `name` and `place` have a `max_length`. Fields that belong to the other type are ignored.
- `409 date_taken` and `409 evening_in_past` apply to both types.

Event in a response: `{ "id": "…", "type": "event", "date": "2026-12-18", "name": "Julefrokost", "place": "Tivoli", "theme": null, "themeHidden": false, "season": null, "host": null }`. Evenings have `name` and `place` set to null.

## Pages
UI text is in Danish. Events use the same routes and popup as evenings.

- **List** (the "Aftener" tab): an event is listed by date among the season's evenings. It goes with the season of the latest evening before it, or of the first evening if there is none before it. It has the text "Arrangement" and its name in the event colour, and the place where an evening shows its host ("Arrangement · {place}").
- **Table:** the card shows the next evening or event, whichever is first. For an event the heading is "Næste arrangement", with the date, name and place.
- **Popup:** date, "Arrangement", name and place, with "Rediger" and "Slet" ("Slet arrangementet?").
- **Create:** "Ny aften" opens the form with a choice at the top, "Logeaften" (selected) or "Arrangement". An event has "Navn", "Dato" and "Sted (valgfrit)".
- **Edit:** the same fields, without the choice of type.
- Errors: "Skriv et navn.", "Navnet må højst være 100 tegn.", "Stedet må højst være 100 tegn.", "Der er allerede en aften eller et arrangement den dato."

## Acceptance criteria
- [x] A member can create, edit and delete an event with a name, a date and an optional place.
- [x] Events are shown among the evenings by date and look different from them.
- [x] The card on the table shows the next evening or event.
- [x] Events do not affect the current season, the rotation or the number of evenings in a season.
- [x] An event and an evening cannot share a date, and past events cannot be deleted.
- [x] Existing evenings are kept unchanged by the migration.
- [x] Integration tests cover create, update, delete, validation, the type rules and the rotation. Access (401, 403) is covered by the tests for evenings, since the endpoints are the same.
- [x] The pages work on mobile.

## Out of scope
- Events that repeat automatically.
- Descriptions and practical info (see the backlog). RSVP came later, see [rsvp.md](rsvp.md).
- Changing an evening into an event, or the other way around.

## Decided questions
- Own table, or a type on evenings? A type on evenings (decided 2026-12-22, see [decisions.md](../decisions.md)).
- Where in the list? By date among the season's evenings, not in a group of their own (decided 2026-12-22).
