# Feature: Sign-in page

**Status:** ✅ Done

## Purpose
Give the sign-in pages the same look as the home page, and make signing in clear on a phone. Behaviour and the sign-in flow are unchanged from [foundation.md](foundation.md).

## Scope
The pages a member sees before the home page: sign-in, "check your mail", enter your name (first sign-in), and the signed-in dead ends "not invited" and "something went wrong". UI text is in Danish.

## Look
The lodge's beer pong table from [home-page.md](home-page.md), before the game: the same floor, table and rack, but the cups are full of beer, because the photos are private and only load after sign-in. The beer sways, its foam drifts and bubbles rise; with "reduce motion" it is still. The page's text and form sit at the near end. The table is shared code in `src/LogeHub.Web/src/components/pong/`.

## Pages
- **Sign-in:** heading "Log ind", the field "Din mail" (focused on load) and the button "Send link" on the same line, which reads "Sender…" while sending.
  - Errors are shown under the field and announced to screen readers: empty field "Skriv din mail.", not an email "Det ligner ikke en mailadresse. Tjek den og prøv igen.", not invited "Logen er kun for Logen. Den mail er ikke inviteret.", invite not accepted yet "Du er inviteret, men skal først bruge linket i din invitationsmail.", anything else "Noget gik galt. Prøv igen."
  - A failed invite or login link leads back to this page, with the error shown on load in the same place. Expired or already used: "Linket er udløbet eller allerede brugt. Har du logget ind før, så skriv din mail for at få et nyt login-link. Ellers skal du bede om en ny invitation." (a new login link only works once the invite has been accepted; otherwise a new invitation is needed). Any other link error: "Noget gik galt. Prøv igen." The error is removed from the URL, so a reload shows the normal page.
- **Passkey:** "Log ind med adgangsnøgle" above the mail field, and the compact layout, were added later. See [passkeys.md](passkeys.md).
- **Link sent:** the ball is thrown into the front cup and stays there. Heading "Tjek din mail" (gets focus), "Vi har sendt et login-link til {email}. Åbn mailen og tryk på linket for at komme ind." and "Brug en anden mail", which returns to an empty form. With "reduce motion" there is no throw; the ball just lies in the cup.
- **Enter your name:** heading "Hvad hedder du?", "Fire af os hedder Frederik, så skriv et navn, vi kan kende dig på.", the field "Navn" (its label is only for screen readers, since the heading asks for it) and the button "Gem" on the same line ("Gemmer…" while saving). Errors as in foundation.md.
- **Not invited:** heading "Logen er kun for Logen.", "Den mail, du er logget ind med, er ikke inviteret." and "Log ud".
- **Error:** heading "Noget gik galt", "Prøv igen senere." and "Log ud".

## Out of scope
- Changes to the sign-in flow, Supabase settings or the API.
- Resending the link (Supabase rate-limits magic links; "Brug en anden mail" and sending again covers it).
- A loading screen while the session and member are checked. Added later, see "Loading" in [evenings.md](evenings.md).
- Frontend tests (see foundation.md).

## Acceptance criteria
- [x] All pages above use the pong table and work on phone and desktop.
- [x] Every error is shown next to the field, readable on the wood, and announced to screen readers.
- [x] Sending shows "Sender…"; a sent link shows the address and a way to use another one.
- [x] "Reduce motion" turns off the throw, the floating ball and the moving beer.
- [x] An expired or already used link shows what went wrong and how to get a new one; reloading shows the normal page.
- [x] The home page looks and behaves as before.
