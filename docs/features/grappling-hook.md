# Feature: Grappling hook game ("Agent på krogen")

**Status:** 📋 Spec, waiting for approval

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

The rooftops and the anchors are safe to touch: they are scenery.

**The score is the distance** in whole metres, the furthest the agent has been. Swinging back does not lower it.

| In the city | What it does |
|---|---|
| Anchor (crane, water tower, sign or lamp) | What the hook takes hold of. Only the looks differ |
| Helicopter | Follows from the left from the start, with its searchlight in front. Never stops getting faster |
| Laser across the way, from above or below | Leaves an opening to swing through. Comes after 150 m |
| Drone moving up and down | Its path is always the same, so it can be timed. Comes after 400 m |

**It gets harder all the way,** without levelling off:
- The helicopter speeds up. If you are far ahead, it stays at most one screen behind, so a good start cannot be saved up.
- The anchors come further apart, and at more uneven heights.
- The openings between lasers get smaller, and lasers and drones more common.
- The distances and openings approach a limit that can still be passed. The helicopter does not, so every run ends at some point.

**The city**
- It is generated during the run from a random seed, and the same seed always gives the same city.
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
| Shared with the side-runner | Moved out of `features/runner/` to `features/highscores/`: `useHighscores.ts` (takes the game), the list of records, the flags and the stage's CSS |
| Game | `features/hook/`: `city.ts` (generating), `hook.ts` (rope, movement and collisions), `draw.ts` (canvas), `HookPage.tsx` |
| Around it | `api/highscores.ts`, a route in `lib/router.tsx`, a row in `PlayList.tsx`, the page in `HomePage.tsx` |

A record in the side-runner that is waiting in a browser to be saved keeps its storage key, so the move does not lose it.

Built in this order: the swing, then the city and the helicopter, then the records.

## Acceptance criteria
- [ ] A member can start, swing, let go, fail and try again, by touch, mouse and keyboard.
- [ ] The marked anchor is always the one the hook takes.
- [ ] Each run has a new city that keeps getting harder, and the anchors can always be reached.
- [ ] The helicopter, lasers and drones work as described, and the page says how the run ended.
- [ ] The view ahead and the speed are the same on a phone and a wide screen, and at 60 and 120 Hz.
- [ ] The best distance is saved per game, and the list and the flags show every member's.
- [ ] The side-runner works as before.
- [ ] A hidden page pauses the run.
- [ ] Integration tests cover the new game.
- [ ] The page works on a real phone.

## Out of scope
- Pick-ups, gadgets and points for style
- Cities from other themes, and a daily city
- Free aiming, and controlling the rope's length
- Sound, playing live against each other, and protection against made-up scores
