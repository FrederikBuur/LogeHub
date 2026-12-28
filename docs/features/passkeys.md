# Feature: Passkey sign-in

**Status:** ✅ Done

## Purpose
Let members sign in with Face ID, a fingerprint or their device's PIN instead of waiting for an email. The site is used a few times a year, and Safari deletes a site's stored sign-in after 7 days of browser use without a visit, so members on iPhone often have to sign in again.

The login link by email stays, both as the way in on a new device and as the backup.

## Flow
1. A member signs in with a login link, as today.
2. The home page offers to add a passkey on this device.
3. Next time, they press one button on the sign-in page and confirm with Face ID, a fingerprint or a PIN. No email is typed.

LogeHub never sees the biometric data. The device keeps the private key, and Supabase stores only the public key.

## Pages
UI text is in Danish; the strings to use are shown in quotes.

**Sign-in page**
- Two equal green buttons with icons. First "Log ind med adgangsnøgle" (a person with a key), then "eller", then the mail field ("Din mail") with "Send link" on the same line. The passkey button reads "Logger ind…" while waiting.
- Fits a phone without scrolling: the cups shrink with the height of the screen. An error message can make the page taller.
- The passkey button and "eller" are hidden if the browser does not support passkeys.
- The member cancels the prompt, or has no passkey on the device (browsers do not tell these apart): "Du blev ikke logget ind. Prøv igen, eller få et login-link på mail."
- The passkey is no longer known by Supabase, or Supabase rejects it: "Adgangsnøglen virker ikke længere. Få et login-link på mail i stedet."
- Anything else: "Noget gik galt. Prøv igen."
- Errors are announced to screen readers, as on the rest of the page.

**Home page**
- A full-width bar fixed to the bottom of the screen: heading "Log hurtigere ind næste gang", text "Brug Face ID, fingeraftryk eller pinkode i stedet for at vente på en mail.", and the buttons "Tilføj adgangsnøgle" and "Ikke nu".
- The floating button ("Ny aften", "Nye regler", "Ny joke" or "Tilføj billeder") stays above the bar, and the page can be scrolled clear of it.
- It waits while the bar that asks for a missing answer shows (see [rsvp.md](rsvp.md)), so there is only one at a time.
- Added: "Klar. Næste gang kan du logge ind med adgangsnøgle." The bar goes away after 6 seconds.
- Already added on this device: treated as added.
- Cancelled: the bar stays, without an error. Any other error: "Noget gik galt. Prøv igen."
- The bar is hidden on this device after adding a passkey, after "Ikke nu", and after signing in with a passkey. This is remembered in `localStorage`. Requesting a new login link on the device clears it, so the offer returns.
- Hidden if the browser does not support passkeys.

## Technical
- `supabase-js` handles everything: `auth.registerPasskey()` and `auth.signInWithPasskey()`. The installed version (2.120.1) already has both, without an opt-in flag. No new packages.
- No changes to the API or the database schema. A passkey sign-in gives the same kind of Supabase session, so the member check is unchanged.
- Only a signed-in user can add a passkey, so membership stays invite only.

### Configuration
| | Local (`supabase/config.jsonc`) | Production (Supabase dashboard, Authentication → Passkeys) |
|---|---|---|
| Enabled | yes | yes |
| Display name | Logen | Logen |
| Relying party ID | `localhost` | `agreeable-glacier-07b7d8a03.4.azurestaticapps.net` |
| Origins | `http://localhost:5173` | `https://agreeable-glacier-07b7d8a03.4.azurestaticapps.net` |

Production must be configured **before** the code is deployed; until then the new buttons only give an error.

## Known limitations
- **Tied to the web address.** If the site moves to another address, all passkeys stop working and members add new ones after signing in by email.
- **Beta in Supabase.** The API may change. The login link does not depend on it.

## Out of scope
- A page to see, rename or remove passkeys. Signing in by email and adding a new one covers a lost or replaced device.
- Offering passkeys in the email field's autofill.
- Removing the login link.
- Frontend tests (see [foundation.md](foundation.md)).

## Acceptance criteria
- [x] A member signed in by email can add a passkey from the home page.
- [x] After signing out, they can sign in with the passkey without typing an email.
- [x] Cancelling either prompt leaves the page usable, and the login link still works.
- [x] The offer is hidden after adding, after "Ikke nu" and after a passkey sign-in, and returns after requesting a new login link.
- [x] In a browser without passkey support, the sign-in page only offers the login link, and the home page has no bar.
- [x] The sign-in page fits a phone without scrolling (checked from 360 × 640 and 375 × 553).
- [x] Works locally against local Supabase (confirmed 2026-12-26).
- [x] Works for a member (confirmed 2026-12-22; the devices were not recorded).
- [x] `dotnet test` and `npm run build` pass.
- [x] `README.md` describes the production setup.
