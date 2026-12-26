# Feature: Side-runner ("Hjem fra Logen")

**Status:** 🔨 Built, waiting for a try on a real phone

## Purpose
A small game a member can play alone at any time, with a highscore list shared by all six. It gives a reason to open the site between evenings.

You are the pong ball, rolling home from an evening along an endless row of wooden tables. The course is made up as you go and gets faster, until you hit something.

## User stories
- As a member, I want to start a run with one tap, and start again right after I crash.
- As a member, I want a new course every time, so it cannot be learned by heart.
- As a member, I want my best distance saved, and to see everyone else's.
- As a member, I want to see during the run when I pass another member's record.

## The game
- **Rolling:** the ball rolls by itself, and the speed never stops rising: 8 metres a second at the start, 11 after 100 m, 16 after 1 km and 20 after 2 km.
- **Jumping:** the only control. A tap gives a short jump, holding gives a higher one. Tap anywhere on the screen, or click on the game, or use space or arrow up. No double jump. The ball is heavy: the longest jump is 2.4 m high and lasts two thirds of a second. It bounces a little when it lands, only for show.
- **The score is the distance** in whole metres, and nothing else.

| Obstacle | What it does |
|---|---|
| Red cup, alone or up to three in a row | Jump over |
| Gap between two tables | Jump over |
| Beer crate, alone or up to three in a row | Jump up and roll across it. Hitting the front ends the run. From 60 m |
| Low lamp, alone or up to three in a row | Roll under it. Jumping into it ends the run. From 100 m |
| Die tumbling towards the ball | Jump over. From 160 m |
| Orange ball bouncing towards the ball | Roll under it or jump over it, depending on how high it is when they meet. From 230 m |
| Puddle of beer | The ball gets sticky, so jumps are lower for a second. From 320 m |

Hitting an obstacle or falling into a gap ends the run.

**The course**
- It is generated during the run from a random seed. The same seed always gives the same course, so a course can be repeated when testing, and a daily course can be added later.
- The spacing is uneven: some obstacles come right after each other, and others after a long wait. The same kind seldom comes twice in a row.
- It can always be passed. The distance between obstacles follows the speed, and only a single cup or a small gap comes right after a puddle.
- It gets harder all the way: the obstacles come closer together, and more of them need a held jump (three cups and wide gaps). Puddles become more common too.
- The first 30 m are empty.

**Fair on every device**
- Everyone sees the same distance ahead, on a phone and on a wide screen. Only the size of the drawing differs.
- The game moves in fixed time steps, so a 120 Hz screen gives neither a faster nor an easier game.

**Flags:** a small flag with the name stands where each member's record ended, your own included. Names are never shortened. Flags close to each other are put at different heights.

**Pause:** when the page is hidden, for example by a locked phone, the run pauses. "Tryk for at fortsætte" starts it again. A run is lost if the page is reloaded.

## Highscores
- One record per member: the best distance. Other runs are not stored.
- A worse or equal run never replaces the record. The backend enforces this, also when two devices send at the same time.
- Members are listed by distance, longest first. On a tie, whoever got there first is on top. Members without a record are not listed.
- **The distance comes from the browser and is trusted.** A member who knows how could send a made-up one. Preventing that means replaying every run on the server, which is not worth it for six friends. A wrong record can only be corrected in the database.

## Data model
**Highscore** (new table `highscores`, with row level security on and no policies, like the other tables)

| Field | Type | Notes |
|---|---|---|
| Game | varchar(30) | PK, part 1. `runner` for this game |
| MemberId | uuid | PK, part 2. FK → Member |
| Score | integer | 1 to 1,000,000. Metres for this game |
| AchievedAt | timestamptz | Set by the backend |

`Game` is there because more highscore games are likely, and it saves a table for each. The migration only adds this table. Existing data is not touched.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/highscores/{game}` | The records for a game, best first |
| PUT | `/api/highscores/{game}` | Send your own score. Saved only if it beats your record |

- Both require a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`).
- PUT request: `{ "score": 412 }`.
- Both return 200 with the list: `[{ "member": { "id": "…", "name": "…" }, "score": 412, "achievedAt": "…" }]`. PUT returns it as it is after saving.
- Errors: 404 for an unknown game, and 400 `score` with `required`, `min` or `max` (a new validation code).

No new packages. The game is drawn on a canvas, as the effects in Meyer are.

**An exception to "all business logic goes through the backend"** in `CLAUDE.md`, like Meyer: the game runs in the browser, since it has to react at once. The records are in the backend.

## Pages
UI text is in Danish.

| Route | Page |
|---|---|
| `/spil` | Gets a second row: "Hjem fra Logen", "1 spiller" |
| `/spil/hjem-fra-logen` | The game, on a page of its own like Meyer |

- **Start:** the ball on the table, "Hjem fra Logen", "Tryk for at hoppe. Hold for at hoppe højere." and the button "Start". The list "Rekorder" is below.
- **During a run:** the distance, and your own record in the corner. The page does not scroll or zoom when tapping.
- **On a phone held upright,** the bottom of the screen is a large thumb area during a run, and the buttons "Start", "Fortsæt" and "Kør igen" are there too, instead of in the game. A finger works anywhere on the screen, and with two thumbs the last one down is the one that holds.
- **After a crash:** the distance, "Ny rekord!" if it is one, the list with your own row marked, and "Kør igen". The button ignores taps for the first half second, so a late jump does not start a new run.
- **Look:** the lodge's table in a dark room, with the colours from `PRODUCT.md`, red cups and white dice. No sound.
- **Reduced motion:** the background stands still and nothing shakes. The course itself still moves, since that is the game.

**When the API is slow or away**
- The game can start before the records have arrived. The flags and the list show up when they do.
- A new record is kept in the browser until it is saved. If saving fails: "Din rekord kunne ikke gemmes." and "Prøv igen". It is also sent the next time the page is opened by the same member.
- If the list cannot be fetched: "Rekorderne kunne ikke hentes." The game can still be played.

## Plan
| Part | Files |
|---|---|
| Data | `Shared/Highscores/Highscore.cs` and `HighscoreRepository.cs` (saving is one upsert), `AppDbContext`, migration `AddHighscores` |
| API | `Features/Highscores/`: `HighscoresEndpoints.cs`, `GetHighscores.cs`, `SetHighscore.cs` |
| Tests | `tests/LogeHub.Api.Tests/Features/`: tests for both endpoints |
| Game | `src/features/runner/`: `course.ts` (generating), `runner.ts` (movement and collisions), `draw.ts` (canvas), `RunnerPage.tsx`, `useHighscores.ts`, `runner.css` |
| Around it | `api/highscores.ts`, a route in `lib/router.tsx`, a row in `PlayList.tsx`, the page in `HomePage.tsx` |

Built in this order: the game, then the records and flags. `useHighscores.ts`, the styles and the page around the game have since moved to `src/features/highscores/`, shared with [grappling-hook.md](grappling-hook.md).

## Acceptance criteria
- [x] A member can start, jump, jump higher by holding, crash and run again, by touch, mouse and keyboard.
- [x] Each run has a new course that gets faster and can always be passed.
- [x] The obstacles work as described.
- [x] The view ahead and the speed are the same on a phone and a wide screen, and at 60 and 120 Hz.
- [x] The best distance is saved, and a worse or equal one never replaces it.
- [x] The list shows every member's record, and flags show them on the course.
- [x] The game works while the API starts, and a record that could not be saved is sent later.
- [x] A hidden page pauses the run.
- [x] Integration tests cover both endpoints, the rules, validation, 401, 403 and 404.
- [ ] The page works on mobile (checked in a phone-sized browser, not yet on a real phone).

The frontend has no test setup (see `docs/decisions.md`). The game is checked in a browser with fixed seeds, and a throwaway script checks that many generated courses can be passed.

## Out of scope
Possible next steps, each with its own spec or an addition to this one:
- **Scenery from past themes**, such as Mafia, Spion and Mexico. It may only use themes that are no longer secret.
- **A daily course**, the same for all six, with its own list.
- **Pick-ups:** bottle caps, and a full beer that makes the screen sway. If caps gave points, the longest run would no longer be the best score, and the flags would not match the list. They need another purpose first, for example that ten caps save you from one crash.

Not planned: sound, playing against each other live, a history of runs, and protection against made-up scores.
