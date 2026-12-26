# Feature: Photo upload

**Status:** ✅ Done

## Purpose
Every member can see, add and delete the photos in the cups from the site. Until now they were uploaded by hand in the Supabase dashboard, which only the site's owner can do.

## User stories
- As a member, I want to add one or more photos from my phone or computer, so they show up in the cups for everyone.
- As a member, I want to see all the photos in one place.
- As a member, I want to delete a photo that should not be there.

## Prerequisite: Home page
The private `photos` bucket, the cups and `GET /api/photos` from [home-page.md](home-page.md).

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/photos` | As before, but newest first instead of sorted by name |
| POST | `/api/photos` | Add one photo. The body is the JPEG itself (`Content-Type: image/jpeg`) |
| DELETE | `/api/photos/{name}` | Delete a photo for good |

- All require a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`). Any member can delete any photo.
- `POST` returns `201` with the new photo, `{ "name": "…", "url": "…" }`, with a signed URL valid for 1 hour (and a `smallUrl` since [photo-browsing.md](photo-browsing.md)). Max 5 MB, otherwise `413` with `code: photo_too_large`. A body that does not start with the JPEG signature gives `400` with `code: photo_invalid`.
- `DELETE` returns `204`, or `404` if there is no such photo.
- The API picks the file name (`{UTC time}-{random}.jpg`), so the name from the member's device is never used and nothing is overwritten.
- The API changes the bucket with the Supabase secret key. The browser never writes to Supabase itself.

No database changes and no new packages.

## Page
UI text is in Danish. The board below the table gets a third tab, "Billeder" (`/billeder`), next to "Aftener" and "Spilleregler". The tab is now called "Minder" and shares its room with the jokes, see [jokes.md](jokes.md) (changed 2026-12-22).

- **Tab:** the heading "Billeder", the number of photos ("{n} billeder") and all photos in a grid of squares, newest first. No photos: "Ingen billeder endnu." Error: "Billederne kunne ikke hentes."
- **Large photo:** clicking a photo opens it in the same popup as the cups use, with a "Slet" button. Deleting asks first ("Slet billedet?", "Ja, slet" / "Fortryd"), since it cannot be undone. The popup from the cups has no "Slet".
- **Adding:** the floating button in the bottom right corner is "Tilføj billeder" on this tab. It opens the device's own photo picker, where several photos can be chosen.
  - The browser shrinks each photo to at most 3000 pixels on the longest side and saves it as a JPEG before sending it. This keeps uploads quick on mobile data, saves room in the free 1 GB of storage, and removes the location and other details a phone stores in the file.
  - Photos are sent one at a time, and the button shows "Tilføjer 2 af 5…". It carries on if the member changes tab. Afterwards: "5 billeder tilføjet."
  - A photo that fails does not stop the others: "1 fil kunne ikke læses som billede." or "2 billeder kunne ikke tilføjes. Prøv igen."
- **Cups:** new photos join the ones the cups pick from, and a deleted photo leaves its cup at once. Other members see changes the next time their photos are fetched (on page load, or within 45 minutes).

## Out of scope
- Captions, and showing who added a photo.
- Photos per evening ("Photo gallery" in `BACKLOG.md`).
- Browsing between photos in the popup. Added later, with small versions of the photos: [photo-browsing.md](photo-browsing.md).
- Restoring a deleted photo.
- Videos.

## Acceptance criteria
- [x] Any member can add one or more photos, and they show in the tab and the cups.
- [x] Any member can delete a photo after confirming, and it leaves the tab and the cups.
- [x] Large photos are shrunk before upload, and the stored file has no location data.
- [x] Files that are not photos are rejected with a clear Danish message, and the API rejects files that are not JPEG or are over 5 MB.
- [x] The bucket stays private.
- [x] Integration tests cover the happy path, validation, 401, 403 and 404; the Supabase Storage client is tested against recorded responses.
- [x] The tab works on mobile.

## Decided questions
- A button by the cups, or a tab? A tab with all photos, with adding and deleting there (decided 2026-12-22).
