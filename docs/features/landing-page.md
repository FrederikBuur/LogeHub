# Feature: Landing page

**Status:** 🔨 In progress

## Purpose
A temporary, signed-in home page while the real features are being built. It says the site is under construction and shows a shifting mosaic of the lodge's photos, so there is something fun to look at from day one. Evenings will later take over the home page.

## User stories
- As a member, I want to see that LogeHub is under construction when I sign in.
- As a member, I want to see a changing selection of the lodge's photos.

## Prerequisite: Foundation
Sign-in, the member check and the name requirement from [foundation.md](foundation.md).

## Photos
- Stored in a **private** Supabase Storage bucket named `photos`. The repository is public, so the photos are never committed.
- Production: the bucket is created and the photos are uploaded once, by hand, in the Supabase dashboard (Storage). This is content, not schema, so it does not conflict with "EF Core migrations own the schema".
- Local: the bucket is declared in `supabase/config.jsonc`, so `supabase start` creates it empty. Photos are uploaded by hand in Studio, the same way as in production. See `README.md`.
- Only files at the root of the bucket are shown. Supabase's `.emptyFolderPlaceholder` files and folders are skipped.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/photos` | All photos in the bucket, sorted by name, each with a signed URL valid for 1 hour |

Response: `{ "photos": [{ "name": "a.jpg", "url": "https://<project>.supabase.co/storage/v1/object/sign/photos/a.jpg?token=..." }] }`.

Requires a signed-in member who has entered a name (401 / 403 `not_invited` / 403 `name_required`).

The API talks to Supabase Storage's REST API with the Supabase secret key (`Supabase:SecretKey`), which never leaves the backend. The browser loads the images directly from Supabase through the signed URLs; see `docs/decisions.md`.

## Page
Replaces the placeholder home page shown after sign-in. UI text is in Danish:
- Heading "Logen er under opbygning 🚧", followed by "Hej {name}! Her kommer snart aftener, temaer og alt det andet. Indtil da: billeder." and the "Log ud" button.
- A mosaic of 6 photos: 3 × 2 on wide screens, 2 × 3 on phones. Square tiles. Each photo is shown whole, in its own aspect ratio, centred in its tile, with a blurred copy of the same photo filling the space around it.
- Every 4 seconds one random tile fades to a random photo that is not already showing. The new photo is loaded before the fade starts.
- Hovering a photo lifts its tile and zooms the photo in slightly (only the shadow with "reduce motion"), to show that it can be clicked.
- Clicking a photo opens it large in a popup (a modal dialog) over a dark backdrop. The popup keeps showing that photo even if its tile swaps in the meantime. It closes with "Luk", Escape or a click outside the photo.
- With "reduce motion" turned on in the operating system, photos change without the fade.
- Fewer photos than tiles: show the photos there are, with no swapping. No photos: "Ingen billeder endnu." Error: "Billederne kunne ikke hentes."
- The signed URLs are fetched again every 45 minutes, before they expire.

## Out of scope
- Uploading, deleting or captioning photos from the site.
- Photos per evening (that is the "Photo gallery" idea in `BACKLOG.md`).
- Image resizing or thumbnails (Supabase's image transformations need a paid plan; ~50 photos of a few hundred KB each are fine).
- Browsing between photos in the popup.

## Acceptance criteria
- [x] A signed-in member with a name sees the landing page with heading, greeting, "Log ud" and the photo mosaic.
- [x] One tile changes every 4 seconds, and the same photo is never shown in two tiles at once.
- [x] `GET /api/photos` returns signed URLs for the photos in the private bucket, and 401 / 403 for users who are not signed in, not invited or have no name yet.
- [x] The photos are not in the repository, and the bucket is private.
- [x] Integration tests cover the happy path and access; the Supabase Storage client is tested against recorded responses.
