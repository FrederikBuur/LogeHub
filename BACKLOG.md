# Backlog

One feature per branch and pull request. The top item under "Next" is what we work on next.
Status: 💡 idea · 📋 next · 🔨 in progress · ✅ done

## 🔨 In progress
- **Foundation:** project skeleton (API, web, tests), Supabase magic link sign-in, member check and deployment to Azure.
  Part 1 (local skeleton, sign-in, member check) ✅ done. Part 2 (deployment to Azure) is deployed and working; waiting for one week of 0 cost (check around 26 December 2026). Completed together with Evenings. Spec: [docs/features/foundation.md](docs/features/foundation.md)
- **Photo browsing:** swipe from one large photo to the next, and small versions of the photos so "Billeder" and the cups load faster. Spec: [docs/features/photo-browsing.md](docs/features/photo-browsing.md) Built, waiting for a try on a real phone.
- **Side-runner:** "Hjem fra Logen", a single-player game where the pong ball rolls home from an evening, with a highscore list shared by all members. Spec: [docs/features/side-runner.md](docs/features/side-runner.md) Built, waiting for a try on a real phone.
- **Grappling hook game:** "ThaiTanic", a single-player game based on the past theme, where a passenger full of chili swings over a sinking ship looking for ice cream but finds only milk and creme fraiche, with the shared highscores. Spec: [docs/features/grappling-hook.md](docs/features/grappling-hook.md) Built, waiting for a try on a real phone.

## 📋 Next
Pick the next feature from the ideas below.

## 💡 Ideas
- **Voting:** best evening, food and game of the year
- **Invitation:** the host's description, dress code and practical info
- **Theme archive:** all past themes, so nobody repeats one
- **Games and activities:** which games were played, and who won?
- **Leaderboard:** overall standings from the games across the year
- **Photo gallery:** photos for each evening
- **Multiple hosts per evening:** co-hosted evenings, like Bøye and Kahlke's "tour de loge pt3" in season 8
- **Notes and joke of the evening:** pick the evening's best joke ("dagens joke") and write funny notes from the evening, like in the old spreadsheet
- **More for the side-runner:** scenery from past themes, a daily course that is the same for everyone, and pick-ups
- **Calendar:** .ics invitation for the next evening
- **Notifications:** email when a new evening is created

## ✅ Done
- **RSVP:** members answer whether they are coming to an upcoming evening or event, and everyone sees who is. Spec: [docs/features/rsvp.md](docs/features/rsvp.md)
- **Playable games:** a "Spil" tab with games to play on the site, next to the rules. The first is the lodge's Meyer with open dice, on one shared screen. Spec: [docs/features/playable-games.md](docs/features/playable-games.md)
- **Jokes:** the jokes said during an evening or event, in a "Minder" tab together with the photos and in the evening's popup. Spec: [docs/features/jokes.md](docs/features/jokes.md)
- **Photo upload:** a "Billeder" tab with all the photos from the cups, where every member can add and delete them. Spec: [docs/features/photo-upload.md](docs/features/photo-upload.md)
- **Events:** things the lodge does outside the seasons, such as the yearly Christmas dinner, with a name, date and place, in the same list as the evenings. Spec: [docs/features/events.md](docs/features/events.md)
- **Passkey sign-in:** sign in with Face ID, a fingerprint or a PIN, with the magic link as backup. Spec: [docs/features/passkeys.md](docs/features/passkeys.md)
- **Choose your own name:** members enter any name, such as a nickname, and can change it from the menu in the header. Spec: [docs/features/foundation.md](docs/features/foundation.md)
- **Game rules:** a list of the games the lodge plays (card games, dice games, beer pong) with their rules and house rules, which every member can add, edit and delete. Spec: [docs/features/game-rules.md](docs/features/game-rules.md)
- **Host rotation:** a season number on each evening, and the current season's held, planned and missing hosts on the table. Spec: [docs/features/host-rotation.md](docs/features/host-rotation.md)
- **Evenings:** overview, evening page, create, edit and delete evenings (date, host, theme) at the near end of the beer pong table. One evening per date, and past evenings cannot be deleted. Spec: [docs/features/evenings.md](docs/features/evenings.md)
- **Sign-in page:** sign-in, "check your mail", name and error pages on the beer pong table, with clearer errors and states. Spec: [docs/features/sign-in-page.md](docs/features/sign-in-page.md)
- **Home page:** temporary "under construction" home page styled as the lodge's own beer pong table, with photos from a private Supabase Storage bucket in the cups. Spec: [docs/features/home-page.md](docs/features/home-page.md)
