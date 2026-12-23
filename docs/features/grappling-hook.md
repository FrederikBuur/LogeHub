# Feature: Grappling hook game ("Agent på krogen")

**Status:** 🔨 Built, waiting for a try on a real phone

## Purpose
A second highscore game to play alone, next to "Hjem fra Logen". It is based on one of the lodge's past themes: **Spion** (season 4).

You are a secret agent escaping across the rooftops at night with a grappling hook. A helicopter is after you, and it only gets faster. The name is a pun: "på krogen" means both "on the hook" and "at the pub".

Spion fits the hook best of the past themes: the agent has a reason to carry one, and something to flee from. The theme is long past, so nothing secret is revealed.

## User stories
- As a member, I want to swing through the city with one finger, and start again right after I am caught.
- As a member, I want a new city every time, so it cannot be learned by heart.
- As a member, I want the game to get harder and faster the longer I last.
- As a member, I want my best distance saved, and to see and pass everyone else's.

## The game
**The hook** is the only control. Press and hold anywhere on the game, or hold space or arrow up:
- **Hold:** the hook flies to the marked anchor, and the agent swings from it. The rope shortens a little while held, which gives speed.
- **Let go:** the agent flies on with the speed and direction of the swing. Letting go on the way up gives the longest flight.
- **The marked anchor** is the one the hook will take: the nearest within reach that is above and ahead of the agent. It is marked before you press, so a press is never a guess. With none in reach, nothing happens until one comes into reach while you hold.

**A run ends** when the agent
- falls to the street,
- touches a laser or a drone, or
- is caught by the helicopter.

**Weight:** gravity is strong, so the agent swings and falls with weight instead of floating.

The buildings and the anchors are safe to touch: they are scenery.

**The score is the distance** in whole metres, the furthest the agent has been. Swinging back does not lower it.

| In the city | What it does |
|---|---|
| Anchor (crane, water tower, sign or lamp) | What the hook takes hold of. Only the looks differ |
| Helicopter | Follows from the left from the start, with its searchlight in front. Never stops getting faster |
| Laser from the sky or from the street | Swing under it or fly over it. Comes after 120 m |
| Drone flying up and down, or in a circle | Its path is always the same, so it can be timed. Comes after 300 m |
| Laser gate, from both the sky and the street | The opening between them glides up and down. Comes after 500 m |

**It gets harder all the way,** without levelling off:
- The helicopter speeds up: 7 metres a second at the start, 11 after 500 m and 16 after 2 km. If you are far ahead, it stays at most one screen behind, so a good start cannot be saved up.
- The anchors come further apart, and at more uneven heights.
- The openings past the lasers get smaller, and lasers and drones more common.
- The distances and openings approach a limit that can still be passed. The helicopter does not, so every run ends at some point.

**The city**
- It is generated during the run from a random seed, and the same seed always gives the same city.
- Nothing is evenly spaced: the distance between anchors varies, now and then two stand close together, and obstacles stand anywhere between them.
- There is always a way through: the next anchor can be reached from the one before it. A throwaway script that plays many cities checks this.
- The run starts on a swing from the first anchor, above an empty stretch, and the helicopter waits until the first press.

**The same as in the side-runner:**
- Everyone sees the same distance ahead on any screen, and the game moves in fixed time steps.
- Flags with names show where each member's record ended.
- A hidden page pauses the run.

## Highscores
The rules, the API and the table from [side-runner.md](side-runner.md) are used as they are: one record per member, only a better one replaces it, and the browser's distance is trusted.

- The game's key is `hook`. The API accepts it in `GET` and `PUT /api/highscores/{game}`.
- **No database change.** The `highscores` table already holds a game per row.
- No new packages.

## Pages
UI text is in Danish.

| Route | Page |
|---|---|
| `/spil` | Gets a row: "Agent på krogen", "1 spiller" |
| `/spil/agent-paa-krogen` | The game, on a page of its own |

- **Start:** the agent on the rope, "Agent på krogen", "Hold for at skyde krogen af sted. Slip for at flyve." and the button "Start". The list "Rekorder" is below.
- **During a run:** the distance, and your own record in the corner. The edge of the screen glows red when the helicopter is close.
- **After a run:** the distance, how it ended ("Du ramte gaden.", "Du ramte en laser.", "Du ramte en drone." or "Helikopteren fangede dig."), "Ny rekord!" if it is one, the list, and "Prøv igen".
- **Look:** a night city in the site's dark colours, with lit windows and a moon. The agent wears a black suit and a bow tie. No sound.
- **Reduced motion:** the background stands still, and nothing flashes or shakes.
- Slow or missing API: as in the side-runner.

## Plan
This builds on the side-runner's branch, and is merged after it.

| Part | Files |
|---|---|
| API | `HighscoreGames` in `Shared/Highscores/Highscore.cs`: the new key |
| Tests | `HighscoresEndpointsTests.cs`: the new game is accepted, and the two games' records are kept apart |
| Shared with the side-runner | Moved out of `features/runner/` to `features/highscores/`: the page around the game (`HighscoreGamePage.tsx`), `useHighscores.ts` (takes the game), the flags, the colours and the random numbers |
| Game | `features/hook/`: `city.ts` (generating), `hook.ts` (rope, movement and collisions), `draw.ts` (canvas), `HookPage.tsx` |
| Around it | `api/highscores.ts`, a route in `lib/router.tsx`, a row in `PlayList.tsx`, the page in `HomePage.tsx` |

A record in the side-runner that is waiting in a browser to be saved keeps its storage key, so the move does not lose it.

Built in this order: the swing, then the city and the helicopter, then the records.

## Acceptance criteria
- [x] A member can start, swing, let go, fail and try again, by touch, mouse and keyboard.
- [x] The marked anchor is always the one the hook takes.
- [x] Each run has a new city that keeps getting harder, and the anchors can always be reached.
- [x] The helicopter, lasers and drones work as described, and the page says how the run ended.
- [x] The view ahead and the speed are the same on a phone and a wide screen, and at 60 and 120 Hz.
- [x] The best distance is saved per game, and the list and the flags show every member's.
- [x] The side-runner works as before.
- [x] A hidden page pauses the run.
- [x] Integration tests cover the new game.
- [ ] The page works on a real phone (so far checked in a phone-sized browser).

The frontend has no test setup (see `docs/decisions.md`). The game is checked in a browser, and a throwaway script checks that many cities can be passed.

## Out of scope
- Pick-ups, gadgets and points for style
- Cities from other themes, and a daily city
- Free aiming, and controlling the rope's length
- Sound, playing live against each other, and protection against made-up scores
