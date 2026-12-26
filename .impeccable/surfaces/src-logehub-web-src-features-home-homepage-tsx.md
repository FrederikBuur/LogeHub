---
version: 1
slug: "src-logehub-web-src-features-home-homepage-tsx"
primary_target: "src/LogeHub.Web/src/features/home/HomePage.tsx"
related_targets: ["src/LogeHub.Web/src/features/home/PhotoTable.tsx", "src/LogeHub.Web/src/components/pong/PongTable.tsx"]
---

# Home page (signed in)

Scope: `src/LogeHub.Web/src/features/home/` (HomePage, PhotoTable, PhotoDialog, home.css; the table itself is in `src/LogeHub.Web/src/components/pong/`). Mode: experience. Audience and job: the six members, mostly on phones, seeing what is coming and who hosts, and enjoying photos from past evenings.

## Direction contract

- **THESIS:** The page is the lodge's beer pong table; photos from past evenings sit in the cups. It refuses the generic photo-gallery grid.
- **OWN-WORLD:** The lodge's own table: oak plywood grain, a green edge, a sprayed black band and a black triangle around red cups with a white rim, a white ball; geometric lettering (Jost) like the letters on the real table, but no banner (removed 2026-12-22, see `docs/decisions.md`); dark room floor lit by one lamp.
- **STORY:** A member sees the rack of photos, watches a ball land in a cup and its photo change, taps a cup to see the photo large, and reads when the next evening is and who has hosted this season.
- **FIRST VIEWPORT:** Phone: the table fills the width, rack of 3-2-1 cups at the top, the next evening and the season's rotation on two cards at the near end. Desktop: table lies across the screen, near end left, rack at the far right. The name and "Log ud" are in the header, and the lists are on a board below the table.
- **FORM:** Grounded candidate 6 of 7 (beer pong table), re-roll 1, degraded roll without challengers; seed:7a5ce5dfe0e44f52.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
