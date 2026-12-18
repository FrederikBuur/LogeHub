# Feature: Foundation

**Status:** 🔨 In progress

## Purpose
The base that every other feature builds on: a running solution (API, web, tests), magic link sign-in and a member check so that only the 6 members get in. Evenings is the first feature built on top of it.

The work is split in two parts. **Part 1** is built first; **Part 2** follows once Part 1 is done.

## Part 1: Local skeleton, sign-in and member check ✅

### Solution
- `global.json` pins the .NET 10 SDK.
- `LogeHub.slnx` with `src/LogeHub.Api` and `tests/LogeHub.Api.Tests`.
- `src/LogeHub.Web`: Vite + React + TypeScript.
- `supabase/`: Supabase CLI config for running Postgres + Auth locally. No Supabase migrations.
- Backend structure follows "Backend design: pragmatic vertical slice" in `CLAUDE.md`.

### Data model
**Member**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK, the Supabase user id (`sub` in the token) |
| Name | text | Full name. Empty until the member enters it on first sign-in |
| Email | text | From the token, for display and reference |
| CreatedAt | timestamptz | Set by the backend |

- The table is created by an EF Core migration. There is no member seed data in the repository.
- The repository is public, so member emails are **never committed**.

### Membership: invite only (same flow everywhere)
- **Being invited in Supabase is what makes someone a member.** Public sign-up is disabled in Supabase, both locally (`supabase/config.toml`) and in the hosted project.
- **Production:** members are invited from the Supabase dashboard.
- **Locally:** the emails to invite are kept in user-secrets. In the Development environment only, the API invites any of them that do not exist yet in local Supabase on startup (Supabase admin API). The invite emails land in the local mail viewer.
- The frontend requests magic links without creating users, so an email that was not invited gets no link.

### Authentication and member check
- The frontend signs in with a magic link through `supabase-js` and sends the Supabase access token as `Authorization: Bearer <token>`.
- The API validates the token's signature, issuer, audience and expiry against the Supabase project (local or hosted, from configuration).
- On a member's first API call, the API creates their member row, but only if the Supabase user was invited (`auth.users.invited_at` is set). This is a second line of defense in case sign-up is ever enabled by mistake.
  - No or invalid token → `401`.
  - Valid token, but the user was not invited → `403`.
- Every endpoint under `/api` requires a member, except where a spec says otherwise.
- Endpoints other than `/api/me` also require that the member has entered a name; otherwise `403` with the error code `name_required`.

### API
| Method | Route | Description |
|---|---|---|
| GET | `/api/me` | The signed-in member (id, name, email). `name` is empty until it has been entered |
| PUT | `/api/me` | Set the member's name. Only allowed while the name is empty |

Validation for `PUT /api/me`: name is required, trimmed, at most 100 characters. Invalid input returns `400` with errors per field (validation problem details). If the name is already set → `409`.

### Pages
UI text is in Danish; the Danish strings to use are shown in quotes.

- **Sign-in:** an email field and the button "Send login-link". After sending: "Tjek din mail for et login-link". If the email was not invited: "LogeHub er kun for Logen". If the email was invited but the invite has not been accepted yet (Supabase does not send magic links until then): "Du er inviteret, men skal først bruge linket i din invitationsmail".
- **Enter your name (first sign-in):** "Hvad hedder du?" with a field for full name ("Fulde navn") and the button "Gem". Shown when the member has no name yet; other pages cannot be reached until it is filled in.
- **Home (placeholder):** "Hej <full name>" and a sign-out button ("Log ud"). Evenings replaces this page.
- Pages other than sign-in require sign-in and redirect to sign-in otherwise.
- Mobile-friendly.

### Local development
- The Supabase CLI runs Postgres + Auth in Docker. Magic link and invite emails are caught by its local mail viewer, so no real emails are sent.
- The API applies EF Core migrations to the local database.
- `README.md` describes how to start everything locally, including which user-secrets to set.
- Secrets and keys live in user-secrets / `.env.local`, never in the repository.

### Acceptance criteria
- [x] `dotnet build` and `dotnet test` pass from the repository root.
- [x] `npm run dev` starts the web app, and it talks to the local API and local Supabase.
- [x] Locally, the emails in user-secrets are invited automatically, and the invites show up in the local mail viewer.
- [x] An invited member can sign in with a magic link, is asked for their full name the first time, and then sees "Hej <full name>".
- [x] An email that was not invited gets no magic link and sees "LogeHub er kun for Logen".
- [x] Integration tests (Testcontainers) cover:
  - `GET /api/me`: invited user → 200 (and the member row is created), no or invalid token → 401, valid token for a user who was not invited → 403.
  - `PUT /api/me`: happy path, validation (400), name already set (409).
  - `name_required`: a member without a name gets 403 on an endpoint that requires a name.
- [x] No member emails are committed to the repository.
- [x] `README.md` explains how to run it locally.

## Part 2: Deployment to Azure
Specified in more detail before Part 2 starts. Expected contents:
- Dockerfile for the API.
- Bicep for the Azure resources (API as a container, frontend as a Static Web App).
- GitHub Actions: build and test on every push and pull request, deploy from `main`.
- Hosted Supabase project configured with the production URL for magic link redirects, and public sign-up disabled.

## Out of scope
- Evenings and `/api/members` (see `evenings.md`).
- Changing the name after it has been entered, and changing email.
- Inviting or removing members from within LogeHub. This is done in Supabase.
- Roles or admin rights. All members have the same rights.
- Sign-in methods other than magic link.
- Frontend tests. Backend integration tests are enough for now.
