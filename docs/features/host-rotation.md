# Feature: Host rotation

**Status:** ✅ Done

## Purpose
The lodge hosts in rounds: in each season, every member hosts one evening before a new season begins. The overview shows where the current season stands, so everyone can see whose turn is left.

## User stories
- As a member, I want to see who has hosted, who has an evening planned and who is still missing in the current season.
- As a member, I want to choose the season when I create an evening, with the right season picked for me.
- As a member, I want a warning if I pick a host who already hosts in that season.

## Prerequisite: Evenings
See [evenings.md](evenings.md).

## Data model
**Evening** gets one field:
| Field | Type | Notes |
|---|---|---|
| Season | int | Required, 1 or more. Existing evenings get season 1. Empty for events, which never count in the rotation (see [events.md](events.md)) |

Seasons are stored on each evening rather than worked out from the dates, so a season can end and start whenever the lodge decides.

## Rules
- **The current season** is the highest season on any evening, or 1 if there are none.
- **Status per member** in the current season, for every member who has entered a name:
  - `held`: hosts an evening in the season whose date is before today (Danish time).
  - `planned`: hosts an evening in the season from today onwards. An evening counts as planned on its own date.
  - `not_held`: hosts no evening in the season.
  A member with both a held and a planned evening in the season is `held`.
- **Default season for a new evening:** the current season, or the next one if every member already has an evening (held or planned) in the current season.
- **Hosting twice in a season** is allowed. The form warns ("{name} er allerede vært i sæson {n}.") but still saves.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/rotation` | The current season and each member's status |

Response: `{ "season": 3, "nextEveningSeason": 3, "members": [{ "id": "…", "name": "…", "status": "planned" }] }`, members sorted by name. `nextEveningSeason` is the default season for a new evening.

`season` is added to the evening request and response. A missing season returns 400 `required`, and a season below 1 returns 400 `min`.

Requires a signed-in member who has entered a name (401 / 403 like the other endpoints).

## Pages
- **On the table:** a light card below "Næste aften" (on the "Aftener" tab for part of 2026-12-22, then moved back), "Sæson {n}", one line of counts that doubles as the legend ("2 holdt · 2 planlagt · 2 mangler", each with its mark), and the members' names in two columns, sorted by held, planned and not held, then by name, each with a mark: a filled green check for held, an outlined check for planned and a dashed circle for not held. A name stays on one line and ends in "…" if it is too long. The marks have text labels for screen readers.
- **Create / edit:** a "Sæson" number field, defaulting to `nextEveningSeason` on create. The hosting-twice warning shows next to the host field.
- The list groups the evenings under "Sæson {n}", and the evening's popup shows it.

## Out of scope
- Suggesting or enforcing whose turn it is.
- Statistics across seasons.

## Acceptance criteria
- [x] Evenings have a season, chosen in the form and defaulting to the right season.
- [x] The table shows the current season with held, planned and not-held marks per member.
- [x] Picking a host who already hosts in the season shows a warning but still saves.
- [x] Integration tests cover the rotation statuses, the default season, season validation and access.
