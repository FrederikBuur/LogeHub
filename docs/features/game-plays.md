# Feature: Game plays

**Status:** 📋 Waiting for approval

## Purpose
Keep count of how many times each member has played each game on the site.

## What counts as a play
A play is counted when it starts, whether or not it is finished.

| Game | One play | Counted for |
|---|---|---|
| Hjem fra Logen (`runner`) | A run: "Start" or "Kør igen" | The signed-in member |
| ThaiTanic (`hook`) | A run: "Start" or its play again button | The signed-in member |
| Psyko Majer (`meyer`) | A round: "Start spillet" or "Næste runde" | Every member picked as a player |

- Continuing after a pause, or reloading a round of Psyko Majer, is not a new play.
- Counting starts when this is released. Earlier plays were never stored, so everyone starts at 0.
- **The count comes from the browser and is trusted,** like the highscores. Any member can count a play for the others, which Psyko Majer needs since the players share one screen.
- **The game never waits for the count.** It is sent in the background. If that fails, that play is not counted, and no error is shown.

## Data model
**GamePlays** (new table `game_plays`, with row level security on and no policies, like the other tables)

| Field | Type | Notes |
|---|---|---|
| Game | varchar(30) | PK, part 1. `runner`, `hook` or `meyer` |
| MemberId | uuid | PK, part 2. FK → Member |
| Count | integer | Goes up by one per play. No row means 0 |

The migration only adds this table. Existing data is not touched. Only the total is stored, not when each play happened, so plays per month or season cannot be worked out later.

## API
| Method | Route | Description |
|---|---|---|
| POST | `/api/game-plays/{game}` | Count one play for each of the given members |

- Requires a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`).
- Request: `{ "memberIds": ["…"] }`. Returns 204.
- Errors: 404 for an unknown game, and 400 `memberIds` with `required` (missing or empty) or `not_found` (an unknown member). A member listed twice is counted once.

There is no endpoint to read the counts, since no page shows them yet.

## Plan
| Part | Files |
|---|---|
| Data | `Shared/GamePlays/GamePlays.cs` and `GamePlaysRepository.cs` (one upsert, so two devices at once both count), `AppDbContext`, migration `AddGamePlays` |
| API | `Features/GamePlays/`: `GamePlaysEndpoints.cs`, `CountGamePlay.cs`, and registration in `Program.cs` |
| Tests | `tests/LogeHub.Api.Tests/Features/GamePlays/` |
| Web | `api/gamePlays.ts`, called when a run starts in `HighscoreGamePage.tsx` and when a round starts in `MeyerPage.tsx` |

No new packages.

## Acceptance criteria
- [ ] Starting a game and playing again each add one to the member's count for that game.
- [ ] A round of Psyko Majer adds one for every player in it.
- [ ] Continuing after a pause or a reload adds nothing.
- [ ] Plays sent at the same time are all counted.
- [ ] The games work as before when the API is slow or away.
- [ ] Integration tests cover counting, validation, 401, 403 and 404.

## Out of scope
- Showing the counts on the site.
- When each play happened, how long it lasted and who won.
- Games played away from the site, such as beer pong.
