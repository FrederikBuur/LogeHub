# Feature: Playable games

**Status:** 📝 Draft (not approved). The rules of the extended Meyer are missing, see "Open questions".

## Purpose
A place on the site where the lodge can play games together, not only read their rules. The first game is an extended version of the dice game Meyer, played with open dice: everyone sees every roll, so there is no bluffing.

## User stories
- As a member, I want to find the games we can play on the site.
- As a member, I want to start a game of Meyer and pick who is playing.
- As a player, I want to roll the dice and see at once what the roll is worth and what happens.
- As a player, I want to see whose turn it is and how everyone is doing.

## Proposal: one shared screen
The game runs on one phone or computer that is passed around or placed on the table. With open dice nobody has anything to hide, so players do not need a screen each.

- The game runs in the browser: no database changes, no new endpoints, no new packages. The players are picked from the existing `GET /api/members`.
- The game in progress is kept in `localStorage`, so a reload or a locked phone does not lose it.
- Playing from separate phones would need stored games, new endpoints and live updates between the phones.

## Pages
UI text is in Danish. The "Spilleregler" tab becomes "Spil", with a switch between "Spil" (games to play) and "Regler" (today's list), so there is no extra tab on a phone.

| Route | Page |
|---|---|
| `/spil` | The "Spil" tab |
| `/spil/meyer` | Meyer: pick players, play, result |

Existing links to rules (`/spil/{id}`) keep working.

## Meyer: what is assumed so far
Two dice, with the higher die read first. From highest to lowest:

1. 21, Meyer
2. 31, Lille Meyer
3. Pairs, from 66 down to 11
4. Other rolls by number, from 65 down to 32

What a roll leads to (when a player loses a round, lives or sips, special rolls) is not decided. It is not guessed at here.

## Out of scope
- Bluffing and hidden dice.
- Playing from separate phones.
- Saved results and a leaderboard (see "Games and activities" and "Leaderboard" in the backlog).
- Other games than Meyer.

## Open questions
- What are the rules of the extended Meyer?
- One shared screen, or everyone on their own phone?

Acceptance criteria are written when these are answered.
