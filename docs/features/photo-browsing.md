# Feature: Photo browsing

**Status:** 🔨 Built, waiting for a try on a real phone

## Purpose
Looking through the photos should be quick, also on mobile data. Today a large photo can only be closed, so seeing the next one means going back to the grid. And the grid and the cups load every photo at full size to show it in a small square or circle.

## User stories
- As a member, I want to swipe from one large photo to the next, so I can look through an evening without closing each one.
- As a member on a computer, I want to use the arrow keys or buttons for the same.
- As a member on mobile data, I want "Billeder" to open quickly and not use more data than it needs.

## Prerequisites
[Home page](home-page.md) (the cups and the popup) and [photo upload](photo-upload.md) ("Billeder"). This adds two things that both of them list as out of scope: browsing in the popup, and small versions of the photos.

## Small versions
Each photo gets a small version: a JPEG, 400 pixels on its shortest side, so it stays sharp in the largest square. In a sample of 16 of the lodge's photos the average went from 188 KB to 37 KB. The saving is larger for new photos from a phone, which are saved at up to 3000 pixels.

- The grid and the cups show the small version. The popup shows the full photo.
- Small versions live in the same private bucket, as `small/{name}`. The list of photos only reads the root of the bucket, so they never show up as photos of their own.
- **New photos:** the browser makes both sizes, sends the photo as today, and then sends the small version.
- **Existing photos** get theirs the first time they are shown in "Billeder": the browser has then loaded the full photo anyway, so it makes the small version from that and sends it, in the background and one at a time. No script to run, and no access to production needed. If sending one fails, nothing is shown to the member, and the next visit tries again.
- A photo without a small version shows the full photo, as today.
- Deleting a photo deletes its small version too.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/photos` | As before, and each photo gets a `smallUrl`: a signed URL like `url`, or `null` when there is no small version |
| POST | `/api/photos` | As before. `smallUrl` is `null` |
| PUT | `/api/photos/{name}/small` | New. Saves the small version. The body is the JPEG itself, as for `POST` |
| DELETE | `/api/photos/{name}` | As before, and deletes the small version |

- Access is as for the other photo endpoints (401 / 403 `not_invited` / 403 `name_required`).
- `PUT` returns `200` with `{ "smallUrl": "…" }`, and replaces a small version that is already there, so two members can send the same one. Max 300 KB, otherwise `413` with `code: photo_too_large`. Not a JPEG: `400` with `code: photo_invalid`. No such photo: `404`.

No database changes and no new packages.

## Page
The popup with a large photo, opened from "Billeder". It now fills the screen, with the photo in the middle:

- **From a cup:** the photo is shown alone, as before, with the same popup. Everything below about changing photo is only for "Billeder".
- **Order:** all photos, newest first, as in the grid, starting with the one that was opened.
- **Swipe left and right:** the photo follows the finger, with the next one coming in beside it. Letting go past 40% of the width, or with a quick flick, changes photo. Otherwise it slides back. At the first and the last photo it gives a little and slides back.
- **Swipe down:** the photo follows the finger and the background gets lighter. Letting go past 20% of the height, or with a flick, closes the popup.
- **Zoom:** pinching works as today. While zoomed in, a swipe moves around in the photo instead of changing it.
- **Computer:** the left and right arrow keys change photo at once, without animation. With a mouse there is a round arrow button on each side ("Forrige billede" and "Næste billede" for screen readers), hidden at the ends.
- **Place in the row:** "12 af 54" at the top.
- **Loading:** the small version shows, enlarged, until the full photo has loaded. The next and previous photos are loaded in advance, no others.
- **The rest is unchanged:** the cross, Escape and a press outside close it. "Slet" is only there from "Billeder", deletes the photo that is showing, and closes the popup.
- **Reduced motion:** the photo still follows the finger, but changes without sliding.

The gestures are written for this popup with pointer events and CSS transitions, following the `gestures` skill. A library would be a new package for one popup.

## Out of scope
- Zooming by double tap or with buttons.
- Photos per evening, captions, and downloading or sharing a photo.
- Swiping in other popups.
- Shrinking the full photos that are already stored.
- A link to one photo, and closing the popup with the browser's back button.

## Acceptance criteria
- [x] The grid and the cups load small versions, and the popup loads the full photo.
- [x] An existing photo without a small version gets one after it has been shown in "Billeder".
- [x] Deleting a photo also deletes its small version.
- [x] Swiping, flicking, the arrow keys and the arrow buttons change photo, and nothing breaks at the first and the last one.
- [x] Swiping down closes the popup.
- [x] A photo opened from a cup is shown alone.
- [x] Pinch zoom still works, and swiping while zoomed in does not change photo.
- [x] A swipe can be caught and turned around before it has finished.
- [x] Reduced motion is respected.
- [x] Integration tests cover the happy path, validation, 401, 403 and 404; the Supabase Storage client is tested against recorded responses.
- [ ] Tried on a real iPhone or Android phone.

## Decided questions
- Should a photo opened from a cup also browse through all the photos? No, only from "Billeder" (decided 2026-12-23).
