# Feature: Jokes

**Status:** ✅ Done

## Purpose
Keep the jokes said during an evening or an event, so they are not forgotten. The jokes share a tab with the photos: both are memories from what the lodge has done together.

## User stories
- As a member, I want to write down a joke during or after an evening or event, so we can laugh at it later.
- As a member, I want to see all jokes in one place, grouped by the evening or event they come from.
- As a member, I want to see an evening's jokes when I open that evening.
- As a member, I want to correct or delete a joke.

## Prerequisites
[Evenings](evenings.md), [events](events.md) and [photo upload](photo-upload.md).

## Data model
**Joke** (new table `jokes`, with row level security on and no policies, like the other tables)

| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK |
| EveningId | uuid | FK → Evening, required. Covers events too, since they share a table |
| Text | text | Required, max 500 characters. Line breaks are kept |
| SaidByMemberId | uuid | FK → Member, optional |
| CreatedByMemberId | uuid | FK → Member |
| CreatedAt / UpdatedAt | timestamptz | Set by the backend |

The migration only adds this table. Existing data is not touched.

## Rules
- A joke belongs to exactly one evening or event, which must be today or earlier in Danish time.
- An evening or event can have any number of jokes.
- Every member can add, edit and delete any joke.
- An evening or event with jokes cannot be deleted (`409 evening_has_jokes`), so jokes never disappear by accident. This only matters on the date itself, since past ones cannot be deleted anyway.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/jokes` | All jokes, oldest first |
| POST | `/api/jokes` | Add a joke |
| PUT | `/api/jokes/{id}` | Update a joke |
| DELETE | `/api/jokes/{id}` | Delete a joke |

- All require a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`).
- Request: `{ "eveningId": "…", "text": "…", "saidByMemberId": null }`.
- Response: `{ "id": "…", "eveningId": "…", "text": "…", "saidBy": { "id": "…", "name": "…" } }`, with `saidBy` null when not set.
- Invalid input returns 400 with errors per field: `text` (`required`, `max_length`), `eveningId` (`required`, `not_found`, `in_future`), `saidByMemberId` (`not_found`). An unknown joke returns 404.
- The response has no theme or date. The page takes those from the evenings it already has, so a secret theme stays secret.

No new packages.

## Pages
UI text is in Danish.

- **Tab:** "Billeder" is renamed "Minder". At the top is a choice between "Jokes" (`/jokes`) and "Billeder" (`/billeder`, unchanged). The tab opens on "Jokes".
- **Jokes:** the heading "Jokes" and "{n} jokes", then one box per evening or event that has jokes, newest first, with its theme or name and its date. Each joke shows its text and, if set, who said it. No jokes: "Ingen jokes endnu." Error: "Jokes kunne ikke hentes."
- **Floating button:** "Ny joke" on "Jokes", "Tilføj billeder" on "Billeder".
- **Form** (`/jokes/ny`, `/jokes/ny/{eveningId}` from an evening's popup, `/jokes/{id}/rediger`), in the usual popup: "Joke", "Aften eller arrangement" (the latest held is selected), "Sagt af (valgfrit)", "Gem" and "Fortryd".
- **Edit and delete:** clicking a joke opens the form, which also has "Slet". Deleting asks first ("Slet joken?").
- **Evening popup:** an evening or event that is today or earlier lists its jokes, with "Tilføj joke", which opens the form with it selected and goes back to the popup afterwards. Jokes are edited from the tab, not from here.
- Errors: "Skriv en joke.", "Joken må højst være 500 tegn.", "Vælg en aften eller et arrangement.", "Der er jokes fra aftenen, så den kan ikke slettes."

## Out of scope
- Linking photos to an evening or event ("Photo gallery" in `BACKLOG.md`).
- Voting for the best joke, reactions and comments.
- Marking one joke as "dagens joke", and other notes from the evening.
- Importing jokes from the old spreadsheet.

## Acceptance criteria
- [x] A member can add, edit and delete a joke on a held evening or event.
- [x] All jokes are listed by evening or event under "Minder", and in that evening's popup.
- [x] Photos work as before under "Minder".
- [x] Future evenings and events cannot get jokes, and secret themes stay secret.
- [x] An evening or event with jokes cannot be deleted.
- [x] Integration tests cover CRUD, validation, the rules, 401, 403 and 404.
- [x] The pages work on mobile.

## Decided questions
- Together with the photos, or a tab of their own? One tab, "Minder", with a switch between jokes and photos (decided 2026-12-22, see [decisions.md](../decisions.md)).
