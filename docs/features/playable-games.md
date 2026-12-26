# Feature: Playable games

**Status:** ✅ Done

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
3. The others follow in turn order. Each rolls at least once and at most as many times as the starting player did, and can hold any roll. The last allowed roll is always held.
4. When everyone has had a turn, the lowest roll loses.
5. The loser drinks the shared cup and the shots in the losers' pool, if any. Both are then empty.
6. The loser starts the next round.

**Drinks added.** Every roll counts, also one the player does not hold:

| Roll | Added |
|---|---|
| Pair | A sip to the shared cup |
| Lille Meyer (31) | A bigger sip to the shared cup |
| Meyer (21) | A shot to the losers' pool |

**Tie for lowest:** the latest roll takes over the losing position, so of the tied players the last one in turn order loses.

There are no lives and no final winner. The game goes on until the players end it.

## How it runs
- **One shared screen.** One phone or computer is passed around or placed on the table, and the site rolls the dice. With open dice nobody has anything to hide.
- **Only in the browser.** No database changes, new endpoints or new packages. The players come from the existing `GET /api/members`.
- **An exception to "all business logic goes through the backend"** in `CLAUDE.md`: the rules of the game run in the frontend. Nothing is stored or shared between devices, so the API would only add a cold start and a wait on every roll. See `docs/decisions.md`.
- The game in progress is kept in `localStorage`, so a reload or a locked phone does not lose it.
- Dice are rolled with `crypto.getRandomValues`, with every face equally likely.

## Pages
UI text is in Danish. The "Spilleregler" tab becomes "Spil", with a choice between "Spil" and "Regler" at the top, like "Minder", so the number of tabs stays the same.

| Route | Page |
|---|---|
| `/spil` | Games to play: Meyer, which is called "Psyko Majer" on the site, and since then "Hjem fra Logen" ([side-runner.md](side-runner.md)) and "ThaiTanic" ([grappling-hook.md](grappling-hook.md)) |
| `/spil/meyer` | Meyer, on a page of its own without the beer pong table and the tabs |
| `/spil/regler` | The list of rules, which was at `/spil` before |

The other rules pages (`/spil/ny`, `/spil/{id}`, `/spil/{id}/rediger`) keep their addresses. "Nyt spil" becomes "Nye regler" and shows only on "Regler".

**Meyer**
- **Start:** tap the players in turn order, at least 2. The first one starts. "Start spillet".
- **Before a round:** the starting player's name, "Du starter runden. Hæld op i den fælles kop." and "Der er hældt op".
- **A turn:** whose turn it is, the two dice, the name of the roll, rolls used and allowed, "Slå" / "Slå igen" and "Behold". After the last allowed roll there is only "Videre til næste" or "Se hvem der taber". A roll that adds a drink says so, e.g. "Hæld en tår i koppen."
- **Below the buttons**, or beside the table on wide screens: what has been added to the cup, "Shots" with e.g. "1 shot" under it, each player's held roll and who is losing right now ("Taber lige nu").
- **After a round:** "{name} taber", what they have to drink, and "Næste runde".
- **Leaving the page** keeps the game, and the list shows "I gang".
- **"Afslut spillet"** asks first, then goes back to picking players.

Works on phones, with large buttons.

**Dice and effects**

The dice are thrown across the lodge's table, tumble, bounce and land on the roll. After some rolls there is an effect over the whole page. Clicks go through it, so nobody has to wait, and the next roll stops it.

| Roll | Effect |
|---|---|
| 32, the lowest | "Bøh-hø!": the page turns blue, the dice cry and it rains tears |
| Pair | "Power up!": energy and rings around glowing dice |
| Lille Meyer | "Lille Meyer!": lightning, sparks, a shaking table, and beer that fills half the screen |
| Meyer | "Meyer!": the page goes dark, then fireworks, confetti, turning rays, falling shot glasses and dancing dice |
| The roll is now the lowest | "Panik! Du taber lige nu": a red alarm and trembling dice, until the player rolls again or holds. Comes on top of the effects above |

The starting player never gets the panic, since there is nobody to lose to yet. Ties count as the lowest, as in the rules.

Drawn with CSS and a canvas, without packages. When the device asks for reduced motion, the dice land at once and only the texts are shown. Lightning stays under three flashes a second, for people with photosensitive epilepsy.

## Acceptance criteria
- [x] A member can start a game with 2 to 6 members in a chosen order.
- [x] The starting player has up to 3 rolls, and the others at most as many as the starting player used.
- [x] Only the latest roll counts.
- [x] Pairs, Lille Meyer and Meyer add the right drink on every roll.
- [x] The lowest roll loses, the latest of tied players loses, and the loser starts the next round.
- [x] The dice tumble before they land, and 32, pairs, Lille Meyer, Meyer and being the lowest each have their own effect.
- [x] The game survives a reload.
- [x] The rules can still be read, added, edited and deleted.
- [x] The pages work on mobile.

There is no new API, so there are no new integration tests. The frontend has no test setup (see `docs/decisions.md`), so the game is checked in a browser with fixed dice rolls.

## Out of scope
- Bluffing and hidden dice.
- Playing from separate phones.
- Guests who are not members.
- Saved results and a leaderboard (see "Games and activities" and "Leaderboard" in the backlog).
- Other games than Meyer. Two came later: [side-runner.md](side-runner.md) and [grappling-hook.md](grappling-hook.md).
