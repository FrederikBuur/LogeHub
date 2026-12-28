# Feature: Evenings

**Status:** ✅ Done

Evenings share their table, API and list with events, such as a Christmas dinner. This spec describes evenings; see [events.md](events.md) for events and the fields and rules they add.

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
- A `members` table, created on a member's first sign-in and linked to the Supabase user id. Members enter their name on first sign-in.
- The API rejects users who are not signed in (401), users who were not invited (403) and members who have not entered a name yet (403 `name_required`).

## Data model
**Member:** defined in [foundation.md](foundation.md).

**Evening**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK |
| Date | date | Required. Unique: two evenings cannot fall on the same date |
| HostMemberId | uuid | FK → Member, required |
| Theme | text | Optional, max 100 characters. Secret until the day after the evening, see "Secret themes" |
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

All endpoints require a signed-in member who has entered a name. Validation: date, host and season are required. The host must be an existing member with a name. The theme is optional (empty means none) and may be at most 100 characters. Invalid input returns 400 with errors per field (validation problem details, e.g. `errors: { "date": ["required"] }`; codes `required`, `max_length`, `not_found`, `min` and `not_allowed`). An unknown evening returns 404.

Rules:
- **One evening per date.** Creating or moving an evening to a date that already has one returns `409` with `code: date_taken`. Saving an evening without changing its date is fine. A unique index on `date` backs this up.
- **Past evenings cannot be deleted.** Deleting an evening whose date is before today (in Danish time, Europe/Copenhagen) returns `409` with `code: evening_in_past`. An evening can still be deleted on its own date. Past evenings can still be edited.
- **An evening with jokes cannot be deleted** (`409` with `code: evening_has_jokes`, see [jokes.md](jokes.md)).
- **Changing the date clears the answers** to who is coming (see [rsvp.md](rsvp.md)).
- Evenings can be created with a date in the past, to record earlier evenings.
- **Secret themes** (added 2026-12-21). The host picks the theme and keeps it secret until the evening. The theme is revealed to everyone the day after the evening (date before today, Danish time), when the evening counts as held. Until then:
  - The API returns `"theme": null, "themeHidden": true` to everyone but the host. The UI shows "Hemmeligt tema".
  - Only the host can set or change the theme. Sending a theme for a secret evening you do not host returns 400 with `theme: ["not_allowed"]`. Without a theme, an update keeps the existing one, so others can still change the date, host and season.
  - Anyone can create an evening for another host, without a theme. The host sees "Intet tema endnu" until they set one.
  - Changing the host of an evening that has not been held clears its theme, so the old host's theme cannot leak to the new host. A theme sent along with the host change returns 400 `not_allowed`; the new host sets their own.
  - Moving a secret evening you do not host to a past date returns 400 with `date: ["not_allowed"]`, because it would reveal the theme to you.
  Whether a member may see and set the theme is decided by the evening's stored host and date on update, and by the requested host and date on create.

Evening response: `{ "id": "…", "date": "2026-03-14", "theme": "…", "themeHidden": false, "season": 2, "host": { "id": "…", "name": "Frederik Buur" } }`. Members response: `[{ "id": "…", "name": "…" }]`, sorted by name.

## Pages
UI text is in Danish; the Danish strings to use are shown in quotes.

The page has three parts on a very dark green-grey background, never pure black (changed 2026-12-21):
- **Header:** "Logen" on the left (links home), the member's name on the right. Clicking the name opens a menu with "Profilindstillinger" (see [foundation.md](foundation.md)) and "Log ud" (changed 2026-12-22; "Log ud" was next to the name before). Until the member has entered a name, "Log ud" is there on its own.
- **The beer pong table:** the photos in the cups, and at the near end two cards: the next evening ("Næste aften") with season, date, host and theme ("Hemmeligt tema" with a lock while it is secret) and who is coming (see [rsvp.md](rsvp.md)), and the current season's host rotation (see [host-rotation.md](host-rotation.md)) (changed 2026-12-22). While the "Aftener" tab is selected, "Ny aften" is a floating button in the bottom right corner (changed 2026-12-21). On phones it stays within the card below the table, so it comes into view with the list and never covers the table (changed 2026-12-27).
- **Below the table:** a plain dark card with light text, with the tabs across the top and the evenings grouped by season.
- **Popup:** clicking an evening (the "Næste aften" card or a row) opens it in a popup (a plain dark card), and editing happens in the same popup. "Ny aften" opens the create form in a popup too. It has "Aftener" and the heading above a line, and closes with a cross in the corner (named "Luk" for screen readers), Escape or a click outside it, and the lists stay behind it. Once something is typed in a form, a click outside no longer closes it, so the text is not lost.

The header and table stay in place when moving between the pages below, so the photos do not reload. The header is on every page, signed in or not, and stays at the top while the page scrolls. The table has the same size and position on every page, including sign-in. On phones the cups shrink with the height of the screen, so the whole table fits below the header. On very short phones (iPhone SE) the sign-in table is lower than the others, so that page still fits without scrolling. A long error message can still make the table taller.

**Loading:** while the API answers (it can take several seconds to start from cold), the table shows straight away with "Henter…" and a small ball bouncing on the table, seen from above: it grows and shrinks. The table's own ball is hidden meanwhile. After 3 seconds the text changes to "Serveren vågner. Det tager lige et øjeblik…".

| Route | Page |
|---|---|
| `/` | Home / Evenings |
| `/aftener/ny` | Create form in a popup over the overview |
| `/aftener/{id}` | Evening popup over the overview |
| `/aftener/{id}/rediger` | Edit form in the evening popup |

Routing is a small hand-rolled router on the History API (no new package). `staticwebapp.config.json` sends unknown paths to `index.html`, so deep links work in Azure.

- **Home / Evenings:** the next evening highlighted on the table ("Næste aften"). Below the table, under the tabs: all evenings grouped by season, each season in its own box, newest season first, each season expandable and collapsible ("Sæson {n}", "{x} aftener"). The current season starts expanded, the others collapsed. Within a season, the latest evening is at the top, and upcoming ones are marked "Kommende". Each evening is one row that links to its page: a short date ("20. feb." with the year below) on the left, and the theme with the host below it right beside the date. The next evening is the first evening from today onwards. No evenings: "Ingen aftener endnu."
- **Evening popup:** date, season, theme, host, who is coming (see [rsvp.md](rsvp.md)), its jokes from the date itself onwards (see [jokes.md](jokes.md)) and the buttons "Rediger" (edit) and "Slet" (delete). "Slet" is only shown for evenings from today onwards. Deleting requires confirmation, which takes over the popup and names the evening ("Slet aftenen?", "Ja, slet" / "Fortryd").
- **Create / edit:** a form with date (date picker), host (dropdown with names) season and theme ("Dato", "Vært", "Sæson", "Tema"), "Gem" and "Fortryd". Both close the popup when editing; "Gem" on a new evening shows it in the popup. Error messages are shown next to the fields: "Vælg en dato.", "Vælg en vært.", "Temaet må højst være 100 tegn.", "Der er allerede en aften eller et arrangement den dato." The theme field is only shown to members who may set it; others see "Temaet er hemmeligt, indtil aftenen er holdt."
- **Sign-in:** defined in [foundation.md](foundation.md). After sign-in, members land on Home / Evenings.

Dates are displayed in Danish, e.g. "lørdag 14. marts 2026". The next evening's card leaves out the year when the date is less than a year away, so it fits on one line. Mobile-friendly, since the site is mostly used on phones.

## Acceptance criteria
- [x] A member can sign in with a magic link and land on the evenings overview.
- [x] A user who is not a member cannot see or change evenings (403 from the API and a message in the UI).
- [x] The overview shows the next evening highlighted, plus upcoming and past evenings in the correct order.
- [x] Every member can create, edit and delete an evening.
- [x] Two evenings cannot fall on the same date.
- [x] An evening cannot be deleted after its date has passed.
- [x] A missing date, host or season is rejected with a clear error message in Danish.
- [x] Integration tests (Testcontainers) cover CRUD, validation, the two rules, 401, 403 and 404.
- [x] The site works on mobile.

## Out of scope (later, see backlog)
Description and invitation, food and drinks, games, photos, notifications, host rotation, multiple hosts per evening.

## Decided questions
- Can there be two evenings on the same date? No (decided 2026-12-20).
- Can an evening be deleted after it has taken place? No, but it can on its own date (decided 2026-12-20).
- Can an evening be created with a past date? Yes, to record earlier evenings (decided 2026-12-20).
