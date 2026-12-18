# Feature: Evenings

**Status:** 📋 Next

## Purpose
The core of LogeHub: a shared overview of the lodge's evenings with when they are, who is hosting and the theme.

## User stories
- As a member, I want to see upcoming evenings so I know when the next one is and who is hosting.
- As a member, I want to see past evenings so we can remember them and avoid repeating a theme.
- As a member, I want to create an evening with a date, host and theme.
- As a member, I want to edit an evening if the date or theme changes.
- As a member, I want to delete an evening that was created by mistake.

## Prerequisite: Foundation
This feature requires the following to be in place (see `BACKLOG.md`):
- Magic link sign-in through Supabase.
- A `members` table with the 6 members (seed data), linked to the Supabase user by email.
- The API rejects users who are not signed in (401) and users who are not members (403).

## Data model
**Member**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK |
| Name | text | Full name, required |
| Email | text | Unique, used to match the Supabase user |

**Evening**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK |
| Date | date | Required |
| HostMemberId | uuid | FK → Member, required |
| Theme | text | Required, max 100 characters |
| CreatedAt / UpdatedAt | timestamptz | Set by the backend |
| CreatedByMemberId | uuid | FK → Member |

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/members` | List of members (for choosing a host) |
| GET | `/api/evenings` | All evenings, ordered by date |
| GET | `/api/evenings/{id}` | One evening |
| POST | `/api/evenings` | Create an evening |
| PUT | `/api/evenings/{id}` | Update an evening |
| DELETE | `/api/evenings/{id}` | Delete an evening |

All endpoints require a signed-in member. Validation: date, host and theme are required. The host must be an existing member. The theme must not be empty and may be at most 100 characters. Invalid input returns 400 with errors per field (validation problem details). An unknown evening returns 404.

## Pages
UI text is in Danish; the Danish strings to use are shown in quotes.

- **Home / Evenings:** the next evening highlighted at the top ("Næste aften"), followed by upcoming evenings ("Kommende", ascending by date) and past evenings ("Tidligere", descending by date). Each evening shows date, theme and host.
- **Evening page:** date, theme, host and the buttons "Rediger" (edit) and "Slet" (delete). Deleting requires confirmation.
- **Create / edit:** a form with date (date picker), host (dropdown with full names) and theme ("Dato", "Vært", "Tema"). Error messages are shown next to the fields.
- **Sign-in:** an email field and the button "Send login-link". Users who are not members see a friendly message saying the site is only for Logen.

Dates are displayed in Danish, e.g. "lørdag 14. marts 2026". Mobile-friendly, since the site is mostly used on phones.

## Acceptance criteria
- [ ] A member can sign in with a magic link and land on the evenings overview.
- [ ] A user who is not a member cannot see or change evenings (403 from the API and a message in the UI).
- [ ] The overview shows the next evening highlighted, plus upcoming and past evenings in the correct order.
- [ ] Every member can create, edit and delete an evening.
- [ ] A missing date, host or theme is rejected with a clear error message in Danish.
- [ ] Integration tests (Testcontainers) cover CRUD, validation, 401, 403 and 404.
- [ ] The site works on mobile.

## Out of scope (later, see backlog)
Description and invitation, RSVP, food and drinks, games, photos, notifications, host rotation, multiple hosts per evening.

## Open questions
- Can there be two evenings on the same date? (Suggestion: yes, no restriction.)
- Can an evening be deleted after it has taken place? (Suggestion: yes.)
