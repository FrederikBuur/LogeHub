# Feature: Home page

**Status:** ✅ Done

## Purpose
A temporary, signed-in home page while the real features are being built. It says the site is under construction and shows the lodge's photos on a beer pong table, so there is something fun to look at from day one. Evenings will later take over the home page.

## User stories
- As a member, I want to see that LogeHub is under construction when I sign in.
- As a member, I want to see a changing selection of the lodge's photos.

## Prerequisite: Foundation
Sign-in, the member check and the name requirement from [foundation.md](foundation.md).

## Photos
- Stored in a **private** Supabase Storage bucket named `photos`. The repository is public, so the photos are never committed.
- Members add and delete photos in the "Billeder" tab, see [photo-upload.md](photo-upload.md).
- Production: the bucket is created by hand in the Supabase dashboard (Storage), and the first photos were uploaded there. This is content, not schema, so it does not conflict with "EF Core migrations own the schema".
- Local: the bucket is declared in `supabase/config.jsonc`, so `supabase start` creates it empty. See `README.md`.
- Only files at the root of the bucket are shown. Supabase's `.emptyFolderPlaceholder` files and folders are skipped.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/photos` | All photos in the bucket, newest first, each with a signed URL valid for 1 hour |

Response: `{ "photos": [{ "name": "a.jpg", "url": "https://<project>.supabase.co/storage/v1/object/sign/photos/a.jpg?token=..." }] }`. Each photo also has a `smallUrl` since [photo-browsing.md](photo-browsing.md).

Requires a signed-in member who has entered a name (401 / 403 `not_invited` / 403 `name_required`).

The API talks to Supabase Storage's REST API with the Supabase secret key (`Supabase:SecretKey`), which never leaves the backend. The browser loads the images directly from Supabase through the signed URLs; see `docs/decisions.md`.

## Page
Replaces the placeholder home page shown after sign-in. UI text is in Danish. The page is the lodge's own beer pong table seen from above, on a dark floor: oak plywood, a green edge, a black band inside it and a black triangle around the cups (design brief in `.impeccable/surfaces/`, product context in `PRODUCT.md`):
- **Rack:** 6 red cups in the classic 3-2-1 triangle, each showing a round crop of a photo. On phones the table runs down the screen with the rack at the top; on wide screens it lies across the screen with the rack at the far right.
- **Near end:** now shows the evening pages, see [evenings.md](evenings.md). Before Evenings it showed the heading "Det der sker i Logen, bliver i Logen", "…undtagen billederne. Hej {name}! Siden er under opbygning, så kig imens på dem her." and the "Log ud" button.
- Every 4 seconds a ball is thrown from the near end into a random cup, and that cup gets a random photo that is not already showing. The new photo is loaded before the throw. With "reduce motion" turned on there is no ball and the photo changes without animation.
- Until its photo has loaded, a cup is full of the same moving beer as on the [sign-in page](sign-in-page.md), and the rack has the same size on every page.
- Hovering a cup lifts it slightly, to show that it can be clicked. Clicking a cup opens the whole photo, in its original aspect ratio, in a popup (a modal dialog). The popup keeps showing that photo even if its cup gets a new one in the meantime. It closes with a cross, Escape or a click outside the photo.
- Fewer photos than cups: the remaining cups keep their beer, with no swapping. No photos: "Ingen billeder endnu." Error: "Billederne kunne ikke hentes."
- The signed URLs are fetched again every 45 minutes, before they expire.

## Out of scope
- Captioning photos. Uploading and deleting came later, see [photo-upload.md](photo-upload.md).
- Photos per evening (that is the "Photo gallery" idea in `BACKLOG.md`).
- Image resizing or thumbnails (Supabase's image transformations need a paid plan; ~50 photos of a few hundred KB each are fine). The cups now use small versions made in the browser: [photo-browsing.md](photo-browsing.md).
- Browsing between photos in the popup. Added later, but only from "Billeder": [photo-browsing.md](photo-browsing.md).

## Acceptance criteria
- [x] A signed-in member with a name sees the home page with heading, greeting, "Log ud" and the cups with photos.
- [x] One cup changes every 4 seconds, and the same photo is never shown in two cups at once.
- [x] `GET /api/photos` returns signed URLs for the photos in the private bucket, and 401 / 403 for users who are not signed in, not invited or have no name yet.
- [x] The photos are not in the repository, and the bucket is private.
- [x] Integration tests cover the happy path and access; the Supabase Storage client is tested against recorded responses.
