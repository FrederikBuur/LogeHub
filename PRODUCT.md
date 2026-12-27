# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The six members of Logen ("the lodge"), a fixed group of friends: Frederik Buur, Frederik Bæk, Frederik Bøye, Frederik Larsen, Martin Jensen and Andreas Kahlke. They open the site mostly on their phones, often around an evening: before one, to see what is coming, or after one, to look back. Nobody else ever uses it.

## Product Purpose
LogeHub is the lodge's shared hub for its evenings. A few times a year a member hosts an evening with food, drinks and games around a theme they pick in advance. The site keeps track of who hosts, when, and the theme, and holds the rules of the games the lodge plays. Members answer there whether they are coming. It will grow features such as voting and a leaderboard (see `BACKLOG.md`).

Members can sign in, see and edit evenings and events, answer whether they are coming, follow the host rotation, look up and edit game rules, play games with shared highscores, write down jokes, and add and delete photos. Success for the home page: members see at a glance what is coming and who hosts, and enjoy the photos from previous evenings.

## Positioning
It is made by and for six specific friends. Its content is their own: their photos, their inside jokes, their themes, their names. No other product could carry it.

## Operating Context
The evenings revolve around competitive drinking games, funny themes and a lot of inside jokes. Photos and memes from previous evenings are shared among the members, and the home page shows them.

## Capabilities and Constraints
- Invite-only sign-in with a magic link, or a passkey added after the first sign-in; members enter their name on first sign-in.
- Members choose the name the others see, which can be a nickname, and can change it. Four are called Frederik, so the form asks for a name the others can recognise.
- All UI text is Danish; code and documentation are English.
- Home page: the lodge's beer pong table with a changing selection of its photos, each opens large in a popup, the next evening or event, and the host rotation. Below the table are three tabs: "Aftener" (evenings and events), "Spil" (games to play, and the rules) and "Minder" (jokes and all the photos). "Profilindstillinger" and "Log ud" are in a menu under the member's name in the header.
- An evening's theme is secret to everyone but the host until the day after.
- Photos live in a private Supabase Storage bucket and are served through signed URLs. Members add and delete them on the site. The repository is public, so photos are never committed.
- Stack: React + TypeScript (Vite) frontend, no UI library. New packages need approval.

## Brand Commitments
The name "Logen". There is no logo, motto or other brand asset. The colours below come from the lodge's own beer pong table, set in a dark room.

## Colours
Defined once, as CSS variables in `src/LogeHub.Web/src/index.css`. Component CSS uses the variables, never hex values. The exceptions are shadows (black with transparency) and the beer and ball gradients in `pong.css` and the effects in Meyer (`features/play/`), and the ball and the beer in the side-runner (`features/runner/draw.ts`), and the sea, the ice and the like in the grappling hook game (`features/hook/draw.ts`), which are drawings of real things.

Buttons: the main action is `.pong-button` (`--green-dark` with `--on-color`), a destructive action adds `.pong-button-danger` (`--cup-red-dark`), a second choice in a popup or in a bar at the bottom of the screen adds `.pong-button-secondary` (outlined), and a quiet second choice on the table is `.pong-link` (underlined `--ink`).

| Variable | Value | Use |
|---|---|---|
| `--wood` | #d29b62 | The table's oak plywood |
| `--wood-light` | #f1d3a2 | The logo, the name in the header, the dates in the list, the touch highlight (35%) |
| `--green` | #1f8a3b | The table's edge, the thin border on buttons |
| `--green-dark` | #17672c | Buttons, the next-evening card, rotation checks, input borders on the wood |
| `--cup-red` | #d3262e | The cups |
| `--cup-red-dark` | #8c1219 | Inside the cups, errors, the delete button |
| `--paint` | #17110b | The table's black paint: band, triangle, outlines, text on the wood |
| `--ink` | `--paint` | Text and lines. Turns into `--card-ink` on the dark cards |
| `--cream` | #fbf3e4 | Inputs, the season card and light fills on the wood |
| `--floor` | #161d19 | The page: a very dark green-grey, never pure black |
| `--card` | #212a25 | Cards below the table and popups |
| `--card-ink` | #ece6da | Text on the page and on cards |
| `--on-color` | #fff | Text and marks on green and red: buttons, errors, the next-evening card |
| `--line` | `--card-ink` at 15% | Separators and card borders on the dark cards |
| `--line-strong` | `--card-ink` at 35% | Input borders on the dark cards |
| `--backdrop` | #0a0e0c at 80% | The dimmed page behind popups |
| `--warning` | #f6dc8b | Warnings, e.g. a host hosting twice in a season |
| `--upcoming` | #7fd394 | "Kommende", the selected tab and icons on the dark cards |
| `--event` | #f2ab5c | Events ("Arrangement" and the name) on the dark cards |

## Text and spacing
Text uses the seven sizes in `src/LogeHub.Web/src/index.css`, `--text-xs` (12px) to `--text-3xl` (36px), and three weights: 400 for text, 500 for labels, buttons and names in lists, 600 for headings. The logo and the effects in Meyer are heavier, and the effects have their own sizes.

Padding, margins and gaps follow a 4px grid (0.25rem steps), with 2px (0.125rem) for the smallest nudges. The drawing of the table has its own measures.

A list has no visible heading when its tab already names it, and no count of its items. Screen readers still get the heading.

## Evidence on Hand
About 54 photos and memes from previous evenings, uploaded to the `photos` bucket (not in the repository). Portrait and landscape, phone photos, a scanned instant photo, screenshots and memes with Danish captions.

## Product Principles
- The members' own content leads; the interface stays out of its way.
- Built for six people: simple over scalable, personal over generic.
- Phone first.
- Names as the members chose them, never shortened. The two exceptions are the season card and the menu in the header, where a name that does not fit on one line ends in "…".
