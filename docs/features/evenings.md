# Feature: Evenings

**Status:** 🔨 In progress

## Purpose
The core of LogeHub: a shared overview of the lodge's evenings with when they are, who is hosting and the theme.

## User stories
- As a member, I want to see upcoming evenings so I know when the next one is and who is hosting.
- As a member, I want to see past evenings so we can remember them and avoid repeating a theme.
- As a member, I want to create an evening with a date, host and theme.
- As a member, I want to edit an evening if the date or theme changes.
- As a member, I want to delete an upcoming evening that was created by mistake.

## Prerequisite: Foundation
This feature requires the following to be in place (see [foundation.md](foundation.md)):
- Magic link sign-in through Supabase, invite only.
- A `members` table, created on a member's first sign-in and linked to the Supabase user id. Members enter their full name on first sign-in.
- The API rejects users who are not signed in (401), users who were not invited (403) and members who have not entered a name yet (403 `name_required`).

## Data model
**Member:** defined in [foundation.md](foundation.md).

**Evening**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK |
| Date | date | Required. Unique: two evenings cannot fall on the same date |
| HostMemberId | uuid | FK → Member, required |
| Theme | text | Required, max 100 characters |
| CreatedAt / UpdatedAt | timestamptz | Set by the backend |
| CreatedByMemberId | uuid | FK → Member |

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/members` | List of members who have entered a name (for choosing a host) |
| GET | `/api/evenings` | All evenings, ordered by date |
| GET | `/api/evenings/{id}` | One evening |
| POST | `/api/evenings` | Create an evening |
| PUT | `/api/evenings/{id}` | Update an evening |
| DELETE | `/api/evenings/{id}` | Delete an evening |

All endpoints require a signed-in member who has entered a name. Validation: date, host and theme are required. The host must be an existing member with a name. The theme must not be empty and may be at most 100 characters. Invalid input returns 400 with errors per field (validation problem details, e.g. `errors: { "theme": ["required"] }`; codes `required`, `max_length`, `not_found`). An unknown evening returns 404.

Rules:
- **One evening per date.** Creating or moving an evening to a date that already has one returns `409` with `code: date_taken`. Saving an evening without changing its date is fine. A unique index on `date` backs this up.
- **Past evenings cannot be deleted.** Deleting an evening whose date is before today (in Danish time, Europe/Copenhagen) returns `409` with `code: evening_in_past`. An evening can still be deleted on its own date. Past evenings can still be edited.
- Evenings can be created with a date in the past, to record earlier evenings.

Evening response: `{ "id": "…", "date": "2026-03-14", "theme": "…", "host": { "id": "…", "name": "Frederik Buur" } }`. Members response: `[{ "id": "…", "name": "…" }]`, sorted by name.

## Pages
UI text is in Danish; the Danish strings to use are shown in quotes.

The evenings move onto the home page's beer pong table (see [home-page.md](home-page.md)): the cups keep showing photos, and the near end of the table, where the greeting was, shows the evening pages. The table stays in place when moving between the pages below, so the photos do not reload.

| Route | Page |
|---|---|
| `/` | Home / Evenings |
| `/aftener/ny` | Create an evening |
| `/aftener/{id}` | Evening page |
| `/aftener/{id}/rediger` | Edit an evening |

Routing is a small hand-rolled router on the History API (no new package). `staticwebapp.config.json` sends unknown paths to `index.html`, so deep links work in Azure.

- **Home / Evenings:** the next evening highlighted at the top ("Næste aften"), followed by upcoming evenings ("Kommende", ascending by date) and past evenings ("Tidligere", descending by date). Each evening shows date, theme and host, and links to its page. "Ny aften" opens the create form, and "Log ud" signs out. The next evening is the first evening from today onwards. No evenings: "Ingen aftener endnu."
- **Evening page:** date, theme, host and the buttons "Rediger" (edit) and "Slet" (delete), and a link back ("Alle aftener"). "Slet" is only shown for evenings from today onwards. Deleting requires confirmation ("Slet aftenen?", "Ja, slet" / "Fortryd").
- **Create / edit:** a form with date (date picker), host (dropdown with full names) and theme ("Dato", "Vært", "Tema"), "Gem" and "Fortryd". Error messages are shown next to the fields: "Vælg en dato.", "Vælg en vært.", "Skriv et tema.", "Temaet må højst være 100 tegn.", "Der er allerede en aften den dato."
- **Sign-in:** defined in [foundation.md](foundation.md). After sign-in, members land on Home / Evenings.

Dates are displayed in Danish, e.g. "lørdag 14. marts 2026". Mobile-friendly, since the site is mostly used on phones.

## Acceptance criteria
- [ ] A member can sign in with a magic link and land on the evenings overview.
- [ ] A user who is not a member cannot see or change evenings (403 from the API and a message in the UI).
- [ ] The overview shows the next evening highlighted, plus upcoming and past evenings in the correct order.
- [ ] Every member can create, edit and delete an evening.
- [ ] Two evenings cannot fall on the same date.
- [ ] An evening cannot be deleted after its date has passed.
- [ ] A missing date, host or theme is rejected with a clear error message in Danish.
- [ ] Integration tests (Testcontainers) cover CRUD, validation, the two rules, 401, 403 and 404.
- [ ] The site works on mobile.

## Out of scope (later, see backlog)
Description and invitation, RSVP, food and drinks, games, photos, notifications, host rotation, multiple hosts per evening.

## Decided questions
- Can there be two evenings on the same date? No (decided 2026-12-20).
- Can an evening be deleted after it has taken place? No, but it can on its own date (decided 2026-12-20).
- Can an evening be created with a past date? Yes, to record earlier evenings (decided 2026-12-20).
