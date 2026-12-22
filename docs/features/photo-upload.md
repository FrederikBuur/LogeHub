# Feature: Photo upload

**Status:** 📋 Spec awaiting approval

## Purpose
Every member can add photos to the cups from the site. Until now they had to be uploaded by hand in the Supabase dashboard, which only the site's owner can do.

## User stories
- As a member, I want to add one or more photos from my phone or computer, so they show up in the cups for everyone.
- As a member, I want to see that my photos were added, or why one was not.

## Prerequisite: Home page
The private `photos` bucket, the cups and `GET /api/photos` from [home-page.md](home-page.md).

## API
| Method | Route | Description |
|---|---|---|
| POST | `/api/photos` | Add one photo. The body is the JPEG itself (`Content-Type: image/jpeg`) |

- Requires a signed-in member with a name (401 / 403 `not_invited` / 403 `name_required`), like `GET /api/photos`.
- Returns `201` with the new photo, `{ "name": "…", "url": "…" }`, with a signed URL valid for 1 hour.
- Max 5 MB, otherwise `413` with `code: photo_too_large`. A body that does not start with the JPEG signature gives `400` with `code: photo_invalid`.
- The API picks the file name (`{UTC time}-{random}.jpg`), so the name from the member's device is never used and nothing is overwritten.
- The API stores the photo in the bucket with the Supabase secret key. The browser still never writes to Supabase itself.

No database changes and no new packages.

## Page
UI text is in Danish.
- A small round button with a plus, "Tilføj billeder", sits on the table beside the rack. It opens the device's own photo picker, where several photos can be chosen.
- The browser shrinks each photo to at most 2000 pixels on the longest side and saves it as a JPEG before sending it. This keeps uploads quick on mobile data and saves room in the free 1 GB of storage. It also removes the location and other details a phone stores in the file.
- Photos are sent one at a time. A short status shows on the table: "Tilføjer 2 af 5…", then "5 billeder tilføjet."
- The new photos go into the cups right away for the member who added them. Other members get them the next time their photos are fetched (on page load, or within 45 minutes).
- A photo that fails does not stop the others: "2 billeder kunne ikke tilføjes. Prøv igen."

## Out of scope
- Deleting photos from the site. A wrong photo is removed in the Supabase dashboard, as today.
- A page with all photos, captions, and showing who added a photo.
- Photos per evening ("Photo gallery" in `BACKLOG.md`).
- Videos.

## Acceptance criteria
- [ ] Any member can add one or more photos from a phone or a computer, and they show in the cups.
- [ ] Large photos are shrunk before upload, and the stored file has no location data.
- [ ] Files that are not photos, or are too large, are rejected with a clear Danish message.
- [ ] The bucket stays private.
- [ ] Integration tests cover the happy path, validation, 401 and 403; the Supabase Storage client is tested against recorded responses.

## Plan
- **API:** add `AddPhotoAsync` to `IPhotoStorage` / `SupabasePhotoStorage`, a new slice `Features/Photos/AddPhoto.cs`, the route in `PhotosEndpoints.cs` and two codes in `ErrorCodes.cs`.
- **Web:** `addPhoto` in `api/photos.ts` (and `apiFetch` keeps a content type that is already set), a new `features/home/AddPhotos.tsx` with the button and status, `lib/shrinkPhoto.ts`, and `PhotoTable.tsx` puts new photos in the cups.
- **Tests:** extend `PhotosEndpointsTests`, `SupabasePhotoStorageTests` and `FakePhotoStorage`.
- **Docs:** `home-page.md`, `decisions.md`, `README.md` and `BACKLOG.md`.
