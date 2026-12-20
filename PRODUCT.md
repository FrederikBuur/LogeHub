# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The six members of Logen ("the lodge"), a fixed group of friends: Frederik Buur, Frederik Bæk, Frederik Bøye, Frederik Larsen, Martin Jensen and Andreas Kahlke. They open the site mostly on their phones, often around an evening: before one, to see what is coming, or after one, to look back. Nobody else ever uses it.

## Product Purpose
LogeHub is the lodge's shared hub for its evenings. A few times a year a member hosts an evening with food, drinks and games around a theme they pick in advance. The site keeps track of who hosts, when, and the theme, and will grow features such as RSVP, voting, games and a leaderboard (see `BACKLOG.md`).

Right now only sign-in exists, so the signed-in home is a temporary landing page. Success for that page: members enjoy the photos from previous evenings and are excited for the site to be built out.

## Positioning
It is made by and for six specific friends. Its content is their own: their photos, their inside jokes, their themes, their names. No other product could carry it.

## Operating Context
The evenings revolve around competitive drinking games, funny themes and a lot of inside jokes. Photos and memes from previous evenings are shared among the members, and the landing page shows them.

## Capabilities and Constraints
- Invite-only sign-in with a magic link; members enter their full name on first sign-in.
- Four members are called Frederik, so full names are always shown.
- All UI text is Danish; code and documentation are English.
- Landing page (temporary): a changing selection of the lodge's photos, each opens large in a popup, and "Log ud". These behaviours must stay; the look is open.
- Photos live in a private Supabase Storage bucket and are served through signed URLs. The repository is public, so photos are never committed.
- Stack: React + TypeScript (Vite) frontend, no UI library. New packages need approval.

## Brand Commitments
The name "Logen". There is no logo, colour, motto or other brand asset.

## Evidence on Hand
About 54 photos and memes from previous evenings, uploaded to the `photos` bucket (not in the repository). Portrait and landscape, phone photos, a scanned instant photo, screenshots and memes with Danish captions.

## Product Principles
- The members' own content leads; the interface stays out of its way.
- Built for six people: simple over scalable, personal over generic.
- Phone first.
- Full names, always.
