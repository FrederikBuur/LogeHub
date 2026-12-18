# Feature: Foundation

**Status:** 🔨 In progress

## Purpose
The base that every other feature builds on: a running solution (API, web, tests), magic link sign-in and a member check so that only the 6 members get in. Evenings is the first feature built on top of it.

The work is split in two parts. **Part 1** is built first; **Part 2** follows once Part 1 is done.

## Part 1: Local skeleton, sign-in and member check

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
| Id | uuid | PK |
| Name | text | Full name, required |
| Email | text | Unique, used to match the Supabase user (case-insensitive) |

- The table is created by an EF Core migration.
- The repository is public, so member emails are **never committed**. The members (name + email) come from configuration (user-secrets locally, Azure configuration in production).
- On startup the API seeds the members from configuration: it adds missing members and updates the name of existing ones, matched by email. It never deletes members.

### Authentication and member check
- The frontend signs in with a magic link through `supabase-js` and sends the Supabase access token as `Authorization: Bearer <token>`.
- The API validates the token's signature, issuer, audience and expiry against the Supabase project (local or hosted, from configuration).
- The API matches the token's email to a member.
  - No or invalid token → `401`.
  - Valid token, but the email is not a member → `403`.
- Every endpoint under `/api` requires a member, except where a spec says otherwise.

### API
| Method | Route | Description |
|---|---|---|
| GET | `/api/me` | The signed-in member (id, name, email) |

### Pages
UI text is in Danish; the Danish strings to use are shown in quotes.

- **Sign-in:** an email field and the button "Send login-link". After sending: "Tjek din mail for et login-link".
- **Not a member:** a friendly message that the site is only for Logen ("LogeHub er kun for Logen"), and a sign-out button ("Log ud").
- **Home (placeholder):** "Hej <full name>" and a sign-out button. Evenings replaces this page.
- Pages other than sign-in require sign-in and redirect to sign-in otherwise.
- Mobile-friendly.

### Local development
- The Supabase CLI runs Postgres + Auth in Docker. Magic link emails are caught by its local mail viewer, so no real emails are sent.
- The API applies EF Core migrations to the local database.
- `README.md` describes how to start everything locally.
- Secrets and keys live in user-secrets / `.env.local`, never in the repository.

### Acceptance criteria
- [ ] `dotnet build` and `dotnet test` pass from the repository root.
- [ ] `npm run dev` starts the web app, and it talks to the local API and local Supabase.
- [ ] A member can sign in with a magic link and sees "Hej <full name>".
- [ ] A user who is not a member sees the "not a member" message, and `/api/me` returns `403`.
- [ ] Integration tests (Testcontainers) cover `/api/me`: member → 200, no or invalid token → 401, non-member → 403.
- [ ] Integration tests cover the member seeding from configuration (adds new members, updates names, deletes nothing).
- [ ] No member emails are committed to the repository.
- [ ] `README.md` explains how to run it locally.

## Part 2: Deployment to Azure
Specified in more detail before Part 2 starts. Expected contents:
- Dockerfile for the API.
- Bicep for the Azure resources (API as a container, frontend as a Static Web App).
- GitHub Actions: build and test on every push and pull request, deploy from `main`.
- Hosted Supabase project configured with the production URL for magic link redirects.

## Out of scope
- Evenings and `/api/members` (see `evenings.md`).
- Members editing their own name or email.
- Roles or admin rights. All members have the same rights.
- Sign-in methods other than magic link.
- Frontend tests. Backend integration tests are enough for now.
