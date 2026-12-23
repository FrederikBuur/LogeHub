# Feature: Grappling hook game ("ThaiTanic")

**Status:** 🔨 Built, waiting for a try on a real phone

## Purpose
A second highscore game to play alone, next to "Hjem fra Logen". It is based on one of the lodge's past themes: **ThaiTanic** (season 3), the Titanic mixed with Thailand.

You have just eaten a chili, and your mouth is on fire. The ship is going down in a Thai bay, and you swing across what still sticks up from the sea with a grappling hook, looking for ice cream to cool down. But all there is to find is milk and creme fraiche.

The theme is long past, so nothing secret is revealed.

## User stories
- As a member, I want to swing across the bay with one finger, and start again right after a run ends.
- As a member, I want a new course every time, so it cannot be learned by heart.
- As a member, I want the game to get harder the longer I last.
- As a member, I want my best distance saved, and to see and pass everyone else's.

## The game
**The hook** is the only control. Press and hold anywhere on the screen (with a mouse, on the game), or hold space or arrow up:
- **Hold:** the hook flies to the marked anchor, and the passenger swings from it. The rope shortens a little while held, which gives speed.
- **Let go:** the passenger flies on with the speed and direction of the swing. Letting go on the way up gives the longest flight.
- **The marked anchor** is the one the hook will take: the nearest within reach that is above and ahead. It is marked before you press, so a press is never a guess. With none in reach, nothing happens until one comes into reach while you hold.

**The heat** from the chili rises slowly at first, and then faster and faster. The bar below the distance shows it, the passenger's head turns red, and from 60 % the edges of the screen glow. The passenger breathes fire at random, every 1 to 3 seconds, with bigger flames the hotter it gets. The fire is only for show. **Milk and creme fraiche** each take 65 % of the heat away. They mostly hang 35 to 75 metres apart, at different heights.

**A run ends** when the passenger
- falls into the sea,
- burns up before finding something to cool down with, or
- hits something in the way.

**The score is the distance** in whole metres, the furthest the passenger has been. Swinging back does not lower it, and milk and creme fraiche give no points: they are only needed to get further.

| On the course | What it does |
|---|---|
| Anchor (ship's mast, funnel, temple or lanterns) | What the hook takes hold of. Only the looks differ, and it is safe to touch |
| Milk carton or tub of creme fraiche | Cools you down. Only the looks differ. There is no ice cream anywhere |
| Iceberg | Stands in the sea: fly over it. The only ice there is. Comes after 120 m |
| String of chilies | Hangs from the sky: swing under it. Comes after 120 m |
| Flying bowl of noodles | Moves up and down. Comes after 300 m |
| Seagull | Flies in a circle. Comes after 300 m |
| Iceberg below a string of chilies | The opening between them glides up and down. Comes after 500 m |

What flies always follows the same path, so it can be timed.

**Weight:** gravity is strong, so the passenger swings and falls with weight instead of floating.

**It gets harder all the way,** without levelling off:
- The heat rises faster the longer the run lasts: at a pace that goes from cool to burnt in 40 seconds at the start, 20 after half a minute and 8 after two minutes.
- The ship sinks, so the sea rises, up to 1.8 metres.
- The anchors come further apart, and at more uneven heights.
- The openings get smaller, and more is in the way.
- The sea, the distances and the openings approach a limit that can still be passed. The heat does not, so every run ends at some point.

**The course**
- It is generated during the run from a random seed, and the same seed always gives the same course.
- Nothing is evenly spaced: the distance between anchors varies, now and then two stand close together, and what is in the way stands anywhere between them.
- There is always a way through. A throwaway script that plays many courses checks this.
- The run starts on a swing from the first anchor, and the heat does not rise until the first press.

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
| `/spil` | Gets a row: "ThaiTanic", "1 spiller" |
| `/spil/thaitanic` | The game, on a page of its own |

- **Start:** the passenger on the rope, "ThaiTanic", the story and the controls in two sentences, and the button "Start". The list "Rekorder" is below.
- **During a run:** the distance and the heat, and your own record in the corner.
- **On a phone held upright,** the bottom of the screen is a large thumb area during a run, and the buttons "Start", "Fortsæt" and "Prøv igen" are there too, instead of in the game. A finger works anywhere on the screen, and with two thumbs the last one down is the one that holds.
- **After a run:** the distance, how it ended, for example "Chilien vandt. Og du fik aldrig din is.", "Ny rekord!" if it is one, the list, and "Prøv igen".
- **Look:** a bay at night in the site's dark colours, with steep islands, rising paper lanterns, and the sinking ship far out. The passenger wears a life vest and elephant trousers. No sound.
- **Reduced motion:** the background stands still, and nothing flashes or shakes.
- Slow or missing API: as in the side-runner.

## Files
| Part | Files |
|---|---|
| API | `HighscoreGames` in `Shared/Highscores/Highscore.cs`: the new key |
| Tests | `HighscoresEndpointsTests.cs`: the new game is accepted, and the two games' records are kept apart |
| Shared with the side-runner | Moved out of `features/runner/` to `features/highscores/`: the page around the game (`HighscoreGamePage.tsx`), `useHighscores.ts` (takes the game), the flags, the colours and the random numbers |
| Game | `features/hook/`: `course.ts` (generating), `hook.ts` (rope, movement, heat and collisions), `draw.ts` (canvas), `HookPage.tsx` |
| Around it | `api/highscores.ts`, a route in `lib/router.tsx`, a row in `PlayList.tsx`, the page in `HomePage.tsx` |

## Acceptance criteria
- [x] A member can start, swing, let go, fail and try again, by touch, mouse and keyboard.
- [x] The marked anchor is always the one the hook takes.
- [x] Each run has a new course that keeps getting harder, and it can always be passed.
- [x] The heat, the milk and creme fraiche, and everything in the way work as described, and the page says how the run ended.
- [x] The view ahead and the speed are the same on a phone and a wide screen, and at 60 and 120 Hz.
- [x] The best distance is saved per game, and the list and the flags show every member's.
- [x] The side-runner works as before.
- [x] A hidden page pauses the run.
- [x] Integration tests cover the new game.
- [ ] The page works on a real phone (so far checked in a phone-sized browser).

The frontend has no test setup (see `docs/decisions.md`). The game is checked in a browser, and a throwaway script checks that many courses can be passed.

## Out of scope
- Other pick-ups, and points for anything but distance
- Scenery from other themes, and a daily course
- Free aiming, and controlling the rope's length
- Sound, playing live against each other, and protection against made-up scores
