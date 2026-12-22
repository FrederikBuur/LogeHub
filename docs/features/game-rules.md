# Feature: Game rules

**Status:** ✅ Done

## Purpose
One place for the rules of the games the lodge plays at its evenings: card games, dice games and beer pong. When a game starts and someone asks "how did we play this again?", the answer, including the lodge's own house rules, is on the site.

## User stories
- As a member, I want to see a list of the games we play, so I can find one quickly on my phone.
- As a member, I want to read the rules of a game, including our house rules.
- As a member, I want to add a game and write its rules.
- As a member, I want to edit the rules when we change or agree on a rule.
- As a member, I want to delete a game that was added by mistake.

## Prerequisite: Foundation
Sign-in, member check and the 401/403/`name_required` behaviour from [foundation.md](foundation.md).

## Data model
**Game**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK |
| Name | text | Required, max 60 characters. Unique (case-insensitive) |
| Players | text | Optional, max 30 characters, free text, e.g. "2-6" |
| Rules | text | Required, max 10,000 characters. Plain text; line breaks are kept |
| CreatedAt / UpdatedAt | timestamptz | Set by the backend |
| CreatedByMemberId / UpdatedByMemberId | uuid | FK → Member |

The rules are plain text with line breaks, not Markdown, so no Markdown package is needed. Lines starting with "- " are shown as they are. The unique name is a unique index on `lower(name)`, created in the migration with SQL, since EF Core cannot model an index on an expression.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/games` | All games (without rules text), sorted by name |
| GET | `/api/games/{id}` | One game with its rules |
| POST | `/api/games` | Create a game |
| PUT | `/api/games/{id}` | Update a game |
| DELETE | `/api/games/{id}` | Delete a game |

All endpoints require a signed-in member with a name. Invalid input returns 400 with errors per field (codes `required`, `max_length`). A name that is already taken returns `409` with `code: name_taken`. An unknown game returns 404. Any member can create, edit and delete any game.

Game response: `{ "id": "…", "name": "Beer pong", "players": "4", "rules": "…", "updatedAt": "…", "updatedBy": { "id": "…", "name": "Frederik Buur" } }`. The list leaves out `rules`.

## Pages
UI text is in Danish. The beer pong table stays at the top, as on the other pages. The dark board below it gets two tabs, "Aftener" (the evening lists, selected by default) and "Spilleregler" (the games; a third, now "Minder", came with [photo-upload.md](photo-upload.md)), so the header keeps only "Logen", the name and "Log ud" (changed 2026-12-21; "Log ud" is now in a menu under the name). Since 2026-12-22 the tab is called "Spil", with "Regler" as one of its two views.

| Route | Page |
|---|---|
| `/spil/regler` | List of games (at `/spil` until [playable-games.md](playable-games.md) took it over) |
| `/spil/ny` | Create form in a popup over the list |
| `/spil/{id}` | Rules popup over the list |
| `/spil/{id}/rediger` | Edit form in the popup |

- **List** ("Regler" in the "Spil" tab): the heading "Spilleregler" and the number of games ("{n} spil"), then one plain list of all games, sorted by name, one line per game with the number of players, if set, on the right. No grouping or types: there will only be a handful of games. "Nye regler" is the floating button in the bottom right corner, where "Ny aften" sits on the "Aftener" tab (changed 2026-12-21). No games: "Ingen spil endnu."
- **Rules popup:** name, players, the rules with line breaks kept, "Sidst rettet {date} af {name}", and "Rediger" and "Slet". Deleting asks for confirmation, which takes over the popup and names the game ("Slet spillet?", "Ja, slet" / "Fortryd").
- **Create / edit:** "Navn", "Antal spillere", "Regler" (a text field that takes the height left on the screen), "Gem" and "Fortryd", which always stay in view. Both close the popup and go back to the list. Errors: "Skriv et navn.", "Navnet må højst være 60 tegn.", "Der findes allerede et spil med det navn.", "Skriv reglerne.", "Reglerne må højst være 10.000 tegn."

Mobile-friendly, since the rules will mostly be read on a phone at the table.

## Acceptance criteria
- [x] A member can see the list of games and open a game's rules.
- [x] A member can create, edit and delete a game.
- [x] Two games cannot have the same name.
- [x] Missing or too long fields are rejected with clear Danish error messages.
- [x] Integration tests (Testcontainers) cover CRUD, validation, the unique name, 401, 403 and 404.
- [x] The pages work on mobile.

## Out of scope (later, see backlog)
- Which games were played on an evening, and who won ("Games and activities" in the backlog).
- Scores and the leaderboard.
- Images, videos or diagrams in the rules (e.g. cup formations).
- Markdown or rich text formatting.
- Edit history of the rules.
- Seeding games: the members write the rules themselves through the UI.

## Decided questions
- Editable on the site or written once in the repository? Editable on the site by every member, since house rules change (decided 2026-12-21).
- Group the games by type? No, one plain list sorted by name: there will only be a handful of games (decided 2026-12-21).
- Edit history? No, "last edited by" is enough (decided 2026-12-21).
