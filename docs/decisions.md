# Decisions

Decisions that shape LogeHub, with the reason for each. The details live in the feature specs; this file records *what* was decided and *why*.

Add a new entry when a decision is made. If a decision is reversed, mark the old entry as superseded and link to the new one, rather than deleting it.

Format: **Decision** (date). Reason. Link to details, if any.

## Process and code structure

- **Start over with a pragmatic vertical slice** (2026-12-18). The first skeleton had separate Domain/Application/Infrastructure layers. It was removed ("no layers for their own sake"), and the backend is now organized by feature with shared per-entity repositories. See "Backend design" in [`CLAUDE.md`](../CLAUDE.md).
- **No frontend tests for now** (2026-12-18). Backend integration tests against a real PostgreSQL cover the business logic, and the frontend is thin. See [foundation.md](features/foundation.md), "Out of scope".
- **Approval only for what matters** (2026-12-22). Approval is needed for new features, database changes, new packages and anything hard to undo. Fixes and small changes go straight to a pull request, which the user merges. This replaces "plan first, always", which made a one-line fix wait as long as a new feature. Spec approval stays, since it has caught real changes of direction. See "How Claude should work" in [`CLAUDE.md`](../CLAUDE.md).
- **One feature per branch, instead of one feature at a time** (2026-12-22). Several features were already being built in parallel, each in its own pull request.

## Membership and auth

- **Membership is invite only, through Supabase** (2026-12-18). Being invited in Supabase is what makes someone a member, with the same flow locally and in production. This replaced an earlier plan of seeding the members (name and email) from configuration: invites avoid keeping a member list in sync, and the public repository never holds member data. See [foundation.md](features/foundation.md), "Membership".
- **The API only creates a member row for invited users** (2026-12-18). It checks `auth.users.invited_at` and returns `403 not_invited` otherwise. This is a second line of defense in case public sign-up is ever enabled by mistake.
- **A member has its own id, separate from the Supabase user id** (2026-12-21). Deleting a user in Supabase and inviting the same email again gives a new Supabase user id, which used to create a second member. Now `members.user_id` holds the Supabase user id, emails are unique, and a re-invited email is linked to its existing member, so the name and evenings are kept. See [foundation.md](features/foundation.md), "Authentication and member check".
- **Members choose their own name and can change it** (2026-12-22). They wanted to be shown by nickname. One `name` that may be a nickname is simpler than a separate nickname with a fallback, and needs no schema change. Names do not have to be unique; the form asks for one the others can recognise. This replaces "full name, set once" below. See [foundation.md](features/foundation.md).
- **Members enter their full name on first sign-in** (2026-12-18, superseded on 2026-12-22: any name, and it can be changed). Since there is no seed data, the name has to come from the member. Other endpoints return `403 name_required` until it is set, so every member shown in the UI has a full name (four of them are called Frederik).
- **Row level security on `members`, without policies** (2026-12-18). The table lives in Supabase, whose REST API could otherwise expose it. RLS without policies blocks that access, while the API connects as the table owner and is not affected.
- **Passkeys as a second way to sign in, next to the magic link** (2026-12-22). Safari deletes a stored sign-in after 7 days of browser use without a visit, so members often had to wait for a new email. Supabase Auth has passkeys built in, so it needs no new package and no API change. The magic link stays as the way in on a new device and as the backup, since Supabase's passkeys are in beta. Passkeys are tied to the web address, so moving the site to another address means adding them again. See [passkeys.md](features/passkeys.md).

## Data

- **EF Core migrations own the schema** (2026-12-18). All data access goes through the backend, so the schema lives with the backend code. Supabase CLI migrations and seed are disabled; the CLI only runs Supabase locally.
- **Migrations run at API startup** (2026-12-18). Simple, and safe because the API runs with at most one replica, so migrations never run in parallel.
- **The first migrations were squashed into one `InitialCreate`** (2026-12-21). Five migrations in four days had piled up while there was no real evening data in production. Production kept its member rows: its migration history was rewritten by hand to the new migration, since the schema is the same.

## Photos

- **Photos live in a private Supabase Storage bucket, never in the repository** (2026-12-20). The repository is public, and the photos are only for members. See [home-page.md](features/home-page.md).
- **The browser loads photos straight from Supabase through signed URLs** (2026-12-20). The API decides who gets a URL (members only) and signs it for 1 hour with the secret key, which stays in the backend. This is an exception to "the frontend talks to Supabase only for sign-in": sending every image through the API would be slower, hit the API's cold start and add code, for no gain in access control.
- **Supabase Storage is called through its REST API with `HttpClient`, not a Supabase SDK** (2026-12-20). Two calls (list and sign) do not justify a new package. Storage sits behind `IPhotoStorage` so integration tests can replace it, since Testcontainers only runs plain PostgreSQL.
- **Members add and delete photos through the API, not straight to Supabase** (2026-12-22). The browser shrinks each photo to a JPEG of at most 3000 pixels first, so the files are small enough to pass through the API. That keeps "the frontend never writes to Supabase" and needs no storage policies. Shrinking also saves room in the free 1 GB and removes the location a phone stores in the file. Any member can delete any photo, since there are only six. See [photo-upload.md](features/photo-upload.md).
- **The browser makes the small versions of the photos** (2026-12-23). They are stored as `small/{name}` in the same bucket and made for old photos when "Billeder" shows them, so there is no image library in the API, no paid Supabase plan and no script to run in production. See [photo-browsing.md](features/photo-browsing.md).
- **The swipes in the photo popup are written by hand** (2026-12-23). Pointer events and CSS transitions are enough for one popup, so a gesture library is not worth a new package.

- **The home page is the lodge's beer pong table** (2026-12-20). Picked from directions the Impeccable skill rolled (`PRODUCT.md`, `.impeccable/surfaces/`). It copies the lodge's own table (wood, green edge, black band and triangle, a curved green banner) with "LOGEN" instead of "CAMP PONG". Cups crop photos to circles; the popup shows the whole photo. The geometric font Jost (SIL Open Font License), close to the table's lettering, is self-hosted as font files in `src/LogeHub.Web/src/assets/fonts/`, not installed as a package. The wood grain is an SVG noise filter in CSS, not an image. The banner was removed on 2026-12-22, see below.
- **No "LOGEN" banner on the table** (2026-12-22). With the two cards on the table it looked cluttered, and the logo is already in the header. On phones the cups use the room. This replaces the banner in the entry above.
- **Names on the season card end in "…" when they are too long** (2026-12-22). The card stays the same height whatever nicknames members choose. Everywhere else names are never shortened, except in the header, see below.
- **Your own name in the header menu also ends in "…" when it is too long** (2026-12-26). The header has little room on a phone.

## Evenings

- **One evening per date** (2026-12-20). The lodge only holds one evening at a time. Enforced by the API (`409 date_taken`) and a unique index. See [evenings.md](features/evenings.md).
- **Past evenings cannot be deleted** (2026-12-20). They are the lodge's history. "Past" means before today in Danish time, so an evening can still be deleted on its own date. Past evenings can still be edited and created.
- **A small hand-rolled router instead of a routing package** (2026-12-20). Four routes do not justify a new dependency; a few lines on the History API cover them. Azure Static Web Apps falls back to `index.html` for deep links through `staticwebapp.config.json`.
- **The evenings live on the beer pong table** (2026-12-20). The home page's table and photos stay, and the near end shows the evening pages. The table stays mounted between pages, so the photos do not reload. *Changed 2026-12-21:* the table only shows overview data (next evening and rotation); lists and forms go on a board below it, and sign-out goes in a header.
- **Themes are secret until the day after the evening, enforced by the API** (2026-12-21). The host's theme is a surprise. Hiding it only in the UI would still leak it in the API response, so the API leaves it out for everyone but the host until the evening is held. See [evenings.md](features/evenings.md), "Secret themes".
- **Seasons are stored on each evening** (2026-12-21). Each member hosts once per season. A stored number is simpler and more flexible than working seasons out from dates or host order. Hosting twice in a season gives a warning, not an error. See [host-rotation.md](features/host-rotation.md).
- **A dark theme of very dark green-greys, with one palette** (2026-12-21). Pure black felt heavy and a light page felt off; very dark green-greys let the wood and green table stand out. The lists and popups sit on plain dark cards without wood grain. All colours are CSS variables in `index.css`, documented in [`PRODUCT.md`](../PRODUCT.md) under "Colours".
- **One floating add button that follows the selected tab** (2026-12-21). "Ny aften" was on the table and "Nyt spil" in the tab row, which felt inconsistent. Both now share one button in the bottom right corner, lined up with the board's edge on wide screens, so it is always in reach. Picked from six mock-ups (tab row, floating button, list row, header, bottom bar, table). *Changed 2026-12-27:* on phones the button stays within the board, so it comes into view with the list and no longer covers the cards on the table.
- **A fixed header on every page, and a table that keeps its size** (2026-12-21). The header shows on sign-in too (logo only when signed out) and stays at the top while scrolling. It has a fixed height, and the near end of the table has a minimum height, so the table does not move or resize between sign-in, loading and the signed-in page. *Changed 2026-12-22:* the table is lower on phones, so both ways to sign in fit without scrolling. To keep one size on every page, the rotation moved from the table to the "Aftener" tab, and the "Næste aften" card lost its theme, which is secret to everyone but the host anyway. *Changed again 2026-12-22:* both are back on the table. Smaller cups on phones make room for them, so the table still has one size on every page. The sign-in page has bigger cups instead of empty wood, and on very short phones a lower table, so it fits without scrolling. *Changed once more 2026-12-22:* the cups and the triangle have the same size on every page, sign-in too, since the jump on the way in was more noticeable than the empty wood. Cups without a photo are full of moving beer on every page, so nothing changes until the photos arrive.
- **Few text sizes, lighter text and no repeated headings** (2026-12-27). A review with the Unslop skill found about 20 text sizes, several under a pixel apart, mostly semi-bold text, and lists whose heading repeated their tab. There are now seven sizes, three weights and a 4px spacing grid. The moving beer, the Meyer effects and the uppercase logo stay, as they are deliberate. See [`PRODUCT.md`](../PRODUCT.md), "Text and spacing".
- **Line icons drawn in the code, in one file** (2026-12-22). The new layout uses nine small icons (`components/icons.tsx`). That is too few to add an icon package for.
- **Show a waiting state during the API's cold start** (2026-12-21). The API scales to zero, so the first request can take seconds. The table renders at once with "Henter…", and explains after 3 seconds that the server is waking up.

- **Events are evenings with a `type`, not a table of their own** (2026-12-22). The lodge also does things outside the seasons, such as a Christmas dinner, with no host, theme or season. They are shown in the same list as the evenings and follow the same rules on dates and deletion, and later features such as RSVP and photos fit both, so one table and one API is simpler than two of each. The cost is that host and season are nullable; a check constraint keeps each type to its own fields. See [events.md](features/events.md).

## RSVP

- **Only "Kommer" and "Kommer ikke", and the host always comes** (2026-12-23). With six members the host needs a clear number, and an answer can be changed at any time. The host is worked out from the evening rather than stored as an answer, so it stays right when the host changes. See [rsvp.md](features/rsvp.md).
- **Changing the date clears the answers** (2026-12-23). A yes to one date is not a yes to another.
- **Past answers are shown as answers, not attendance** (2026-12-23). "3 sagde ja" is always true, while "3 kom" is only a guess. They cannot be changed, and evenings from before RSVP show nothing.
- **The page asks for missing answers in a bar at the bottom** (2026-12-23). It shares its component with the passkey offer, and only one shows at a time, answers first. "Ikke nu" lasts for the visit only, since a reminder that can be turned off for good is soon off for everyone.

## Game rules

- **Game rules are stored in the database and every member can edit them** (2026-12-21). House rules change at the table, so all six should be able to fix them without a commit. One plain list sorted by name, no types or grouping, since there will only be a handful of games. Plain text with line breaks rather than Markdown, to avoid a package. "Last edited by" instead of an edit history. See [game-rules.md](features/game-rules.md).

## Playable games

- **Meyer runs only in the browser, on one shared screen** (2026-12-22). With open dice nobody has anything to hide, so the players do not need a phone each. Nothing is stored or shared between devices, so the rules of the game are in the frontend, as an exception to "all business logic goes through the backend": the API would only add a cold start and a wait on every roll. A game played from separate phones, or saved results, would move the rules to the API. See [playable-games.md](features/playable-games.md).
- **The dice and the effects are drawn with CSS and a small canvas engine** (2026-12-22). A 3D or animation library would be a new package for one page. They are left out when the device asks for reduced motion.
- **Games and their rules share the "Spil" tab** (2026-12-22). A fourth tab is too wide for a phone. The list of rules moved from `/spil` to `/spil/regler`; links to a single game's rules are unchanged.

## Highscores

- **The side-runner runs in the browser, and its scores are trusted** (2026-12-23). The game has to react at once, so its rules are in the frontend, like Meyer's. The API only keeps each member's best score. Checking a score would mean replaying the run on the server, which is not worth it for six friends. See [side-runner.md](features/side-runner.md).
- **The score is the distance only** (2026-12-23). Points for pick-ups would mean the longest run is not always the best, and the flags on the course would not match the list.
- **One `highscores` table for all games** (2026-12-23). A `game` column saves a table for each new highscore game.
- **The two highscore games share one page component** (2026-12-23). The controls, the pause, the frame loop and the records are the same, so a game only brings its own rules and drawing. See [grappling-hook.md](features/grappling-hook.md).

## Game plays

- **One total per member and game, not a row per play** (2026-12-28). The question is only how many times each member has played. The cost is that plays per month or season cannot be worked out later. See [game-plays.md](features/game-plays.md).
- **A play that cannot be sent is not counted** (2026-12-28). Unlike a record, one missing play does not matter, so nothing is kept in the browser and no error is shown.
- **One round of Meyer is one play, for every player in it** (2026-12-28). The players share one screen, so the member who is signed in counts for the others too.

## Jokes

- **Jokes and photos share one tab, "Minder", with a switch** (2026-12-22). Both are memories, and a fourth tab does not fit on a phone. They are not mixed per evening, since photos are not linked to evenings. That can still come later. See [jokes.md](features/jokes.md).
- **An evening with jokes cannot be deleted** (2026-12-22). Enforced by the foreign key, so jokes never disappear with an evening by accident.

## Hosting and cost

- **Free tiers only, with a budget alert** (2026-12-18). It is a hobby site for six people. A budget on the resource group sends an email as soon as actual cost exceeds 0. See [foundation.md](features/foundation.md), Part 2.
- **Azure Container Apps (Consumption, 0 to 1 replicas) for the API, Static Web Apps (Free) for the web app, ghcr.io for images** (2026-12-18). All free at this scale. Scale to zero costs a cold start of a few seconds, which is acceptable. No custom domain.
- **Connect to Supabase through the Supavisor session pooler** (2026-12-18). Supabase's direct database connection is IPv6 only; the pooler also accepts IPv4.
- **No Log Analytics workspace** (2026-12-18). It is billed per GB. Console logs are still visible in the portal's log stream.
- **GitHub Actions signs in to Azure with OIDC** (2026-12-18). No Azure credentials are stored in GitHub.
- **Infrastructure as code in Bicep** (2026-12-18). `infra/bootstrap.bicep` is run once by hand; `infra/main.bicep` is deployed by the pipeline. No manual changes in the Azure portal.
- **Daily keep-alive call to `/health`** (2026-12-18). Supabase pauses free projects after a period without database activity, and `/health` queries the database.
- **Gmail SMTP for Supabase Auth emails** (2026-12-18). Supabase's built-in email only delivers to members of the Supabase organization and allows 2 emails per hour, so invites and magic links would not reach the other members.
- **Sign-in emails are kept in `supabase/templates/` and pasted into the Supabase dashboard** (2026-12-23). Local Supabase reads the files directly. Production is updated by hand, since two rarely changed emails do not justify a Supabase access token in the pipeline. There is no code to type, because the sign-in page only supports the link.
- **The pong table in the emails is a picture, and the text sets no colours** (2026-12-23). Outlook's dark mode recolours backgrounds and text set in HTML, also when they are gradients, but not pictures. Without its own colours the text is dark on light by default, and a mail program in dark mode turns it light itself. The emails do not declare support for dark mode (`color-scheme`), because that gives white text on white where the background stays white, as in the Supabase preview. The pictures are in `src/LogeHub.Web/public/email/`, loaded from the site's own address, and are decoration only: the emails work when a mail program blocks them.
- **Azure resources in North Europe, Static Web App in West Europe** (2026-12-18). North Europe (Ireland) is next to the Supabase project in `eu-west-1`. Static Web Apps is not offered in North Europe, and its content is served globally anyway.

## Tooling

- **Supabase CLI pinned as an npm dev dependency at the repository root** (2026-12-18). Everyone runs the same CLI version with `npm run supabase:start`, without a global install.
- **`dotnet test` runs on Microsoft Testing Platform** (2026-12-18). Set in `global.json`.
- **Pin `Microsoft.Bcl.Cryptography` to a patched version** (2026-12-18). JwtBearer pulled in 10.0.2 transitively, which has a known high severity vulnerability (GHSA-jhxf-6qff-p2jg).
- **Remove oxlint from the web app** (2026-12-18). It came with the Vite template, was not run in any build and cannot run on machines with Windows Application Control. TypeScript still checks types in `npm run build`. Linting can be reconsidered together with CI.
- **Public Claude Code skills copied into `.claude/skills/`** (2026-12-20). Impeccable for UI and design, Ponytail for keeping changes small, plus webapp-testing, dotnet-webapi, optimizing-ef-core-queries and azure-static-web-apps. They are copied and pinned rather than installed as plugins, so everyone gets the same versions from the repository. CLAUDE.md wins where a skill disagrees. See [`.claude/skills/SOURCES.md`](../.claude/skills/SOURCES.md).
- **Emil Kowalski's skills copied, not installed as a plugin** (2026-12-23). Skills for animation, gestures and UI polish. Claude Code cloud sessions do not load marketplaces listed in a repository's settings, so a plugin in `.claude/settings.json` would only work on a local machine. Copied skills work in both and are pinned like the others. See [`.claude/skills/SOURCES.md`](../.claude/skills/SOURCES.md).
- **The Unslop skill copied like the others** (2026-12-27). Removes the typical AI-generated look from a screen. Several projects share the name; [heydamir/unslop](https://github.com/heydamir/unslop) is the most used one for UI design. It overlaps with Impeccable, so `PRODUCT.md` and the choices in this file win over its default advice. See [`.claude/skills/SOURCES.md`](../.claude/skills/SOURCES.md).
