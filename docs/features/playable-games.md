# Feature: Playable games

**Status:** 📝 Draft (not approved)

## Purpose
A place on the site where the lodge can play games together, not only read their rules. The first game is the lodge's extended version of the dice game Meyer, played with open dice: everyone sees every roll, so there is no bluffing.

## User stories
- As a member, I want to find the games we can play on the site.
- As a member, I want to start a game of Meyer and pick who is playing and in which order.
- As a player, I want to roll the dice, see what the roll is worth, and choose to hold it or roll again.
- As a player, I want to be told what to pour, so nobody forgets.
- As a player, I want to see who lost the round and what they have to drink.

## Meyer: the rules
**Rank of a roll**, from highest to lowest (two dice, the higher die read first, except Meyer and Lille Meyer):

1. 21, Meyer
2. 31, Lille Meyer
3. Pairs, from 66 down to 11
4. Other rolls by number, from 65 down to 32

**A round**
1. The starting player pours some beer or another drink into the shared cup.
2. The starting player rolls up to 3 times and can stop after any roll. Only the latest roll counts, so rolling again gives up the previous one.
3. The others follow in turn order. Each rolls at least once and at most as many times as the starting player did, and can hold any roll. After the last allowed roll the turn ends by itself.
4. When everyone has had a turn, the lowest roll loses.
5. The loser drinks the shared cup and the shots in the losers' pool, if any. Both are then empty.
6. The loser starts the next round.

**Drinks added.** Every roll counts, also one the player does not hold:

| Roll | Added |
|---|---|
| Pair | A sip to the shared cup |
| Lille Meyer (31) | A bigger sip to the shared cup |
| Meyer (21) | A shot to the losers' pool |

**Tie for lowest** (proposed): the tied players roll once each, and the lowest of them loses. If the lowest are tied again, those players roll again. These rolls add drinks like any other.

There are no lives and no final winner. The game goes on until the players end it.

## How it runs
- **One shared screen.** One phone or computer is passed around or placed on the table, and the site rolls the dice. With open dice nobody has anything to hide.
- **Only in the browser.** No database changes, new endpoints or new packages. The players come from the existing `GET /api/members`.
- **An exception to "all business logic goes through the backend"** in `CLAUDE.md`: the rules of the game run in the frontend. Nothing is stored or shared between devices, so the API would only add a cold start and a wait on every roll. Recorded in `docs/decisions.md` when built.
- The game in progress is kept in `localStorage`, so a reload or a locked phone does not lose it.
- Dice are rolled with `crypto.getRandomValues`, with every face equally likely.

## Pages
UI text is in Danish. The "Spilleregler" tab becomes "Spil", with a choice between "Spil" and "Regler" at the top, like the "Minder" tab in the jokes feature. The number of tabs stays the same.

| Route | Page |
|---|---|
| `/spil` | Games to play, for now only Meyer |
| `/spil/meyer` | Meyer |
| `/spil/regler` | The list of rules, which is at `/spil` today |

The other rules pages (`/spil/ny`, `/spil/{id}`, `/spil/{id}/rediger`) keep their addresses. "Nyt spil" becomes "Nye regler" and shows only on "Regler".

**Meyer**
- **Start:** tap the players in turn order, at least 2. The first one starts. "Start spillet".
- **Before a round:** "{name} starter. Hæld op i den fælles kop.", "Der er hældt op".
- **A turn:** whose turn it is, the two dice, the name of the roll, rolls used and allowed, "Slå" / "Slå igen" and "Behold". A roll that adds a drink says so clearly, e.g. "Par! Hæld en tår i koppen."
- **Always in view:** each player's held roll, and what has been added to the cup and the losers' pool this round.
- **After a round:** "{name} taber", what they have to drink, and "Næste runde".
- **"Afslut spillet"** asks first, then goes back to picking players.

Works on phones, with large buttons. The dice animation is short and is skipped when the device asks for reduced motion.

## Acceptance criteria
- [ ] A member can start a game with 2 to 6 members in a chosen order.
- [ ] The starting player has up to 3 rolls, and the others at most as many as the starting player used.
- [ ] Only the latest roll counts.
- [ ] Pairs, Lille Meyer and Meyer add the right drink on every roll.
- [ ] The lowest roll loses, a tie for lowest is settled as described, and the loser starts the next round.
- [ ] The game survives a reload.
- [ ] The rules can still be read, added, edited and deleted.
- [ ] The pages work on mobile.

There is no new API, so there are no new integration tests. The frontend has no test setup (see `docs/decisions.md`), so the game is checked in a browser with fixed dice rolls.

## Plan
- `features/play/meyer.ts`: the rules as plain functions, without React.
- `features/play/MeyerGame.tsx`, `PlayList.tsx`, `play.css`: the pages.
- `lib/router.tsx`, `features/home/HomePage.tsx`, `features/games/*`: the new routes and the "Spil" tab.
- `docs/decisions.md`, `BACKLOG.md`, `game-rules.md`: updated to match.

The jokes feature changes the same tabs in `HomePage.tsx`, so whichever is merged last is adjusted to the other.

## Out of scope
- Bluffing and hidden dice.
- Playing from separate phones.
- Guests who are not members.
- Saved results and a leaderboard (see "Games and activities" and "Leaderboard" in the backlog).
- Other games than Meyer.
