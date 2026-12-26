# Feature: Foundation

**Status:** ✅ Done

## Purpose
The base that every other feature builds on: a running solution (API, web, tests), magic link sign-in and a member check so that only the 6 members get in. Evenings is the first feature built on top of it.

The work is split in two parts. **Part 1** is built first; **Part 2** follows once Part 1 is done.

## Part 1: Local skeleton, sign-in and member check ✅

### Solution
- `global.json` pins the .NET 10 SDK.
- `LogeHub.slnx` with `src/LogeHub.Api` and `tests/LogeHub.Api.Tests`.
- `src/LogeHub.Web`: Vite + React + TypeScript.
- `supabase/`: Supabase CLI config for running Postgres, Auth and Storage locally. No Supabase migrations.
- Backend structure follows "Backend design: pragmatic vertical slice" in `CLAUDE.md`.

### Data model
**Member**
| Field | Type | Notes |
|---|---|---|
| Id | uuid | PK, the member's own id. Set to the Supabase user id when the member is created, and never changed |
| UserId | uuid | Unique. The Supabase user id (`sub` in the token) |
| Name | text | The name shown in the app; may be a nickname. Empty until the member enters it on first sign-in |
| Email | text | Unique. From the token, for display and reference |
| CreatedAt | timestamptz | Set by the backend |

- The table is created by an EF Core migration. There is no member seed data in the repository.
- The repository is public, so member emails are **never committed**.

### Membership: invite only (same flow everywhere)
- **Being invited in Supabase is what makes someone a member.** Public sign-up is disabled in Supabase, both locally (`supabase/config.jsonc`) and in the hosted project.
- **Production:** members are invited from the Supabase dashboard.
- **Locally:** the emails to invite are kept in user-secrets. In the Development environment only, the API invites any of them that do not exist yet in local Supabase on startup (Supabase admin API). The invite emails land in the local mail viewer.
- The frontend requests magic links without creating users, so an email that was not invited gets no link.

### Authentication and member check
- The frontend signs in with a magic link through `supabase-js` and sends the Supabase access token as `Authorization: Bearer <token>`.
- The API validates the token's signature, issuer, audience and expiry against the Supabase project (local or hosted, from configuration).
- On a member's first API call, the API creates their member row, but only if the Supabase user was invited (`auth.users.invited_at` is set). This is a second line of defense in case sign-up is ever enabled by mistake.
- If the Supabase user is deleted and the same email is invited again, Supabase gives it a new user id. On that user's first API call, the API finds the existing member by email and links it to the new user id, instead of creating a second member. The name and the member's evenings are kept.
  - No or invalid token → `401`.
  - Valid token, but the user was not invited → `403`.
- Every endpoint under `/api` requires a member, except where a spec says otherwise.
- Endpoints other than `/api/me` also require that the member has entered a name; otherwise `403` with the error code `name_required`.

### API
| Method | Route | Description |
|---|---|---|
| GET | `/api/me` | The signed-in member (id, name, email). `name` is empty until it has been entered |
| PUT | `/api/me` | Set or change the member's own name |

Validation for `PUT /api/me`: name is required, trimmed, at most 100 characters. Invalid input returns `400` with errors per field (validation problem details).

### Pages
UI text is in Danish; the Danish strings to use are shown in quotes.

- **Sign-in:** an email field and the button "Send link". After sending: "Tjek din mail for et login-link". If the email was not invited: "Logen er kun for Logen". If the email was invited but the invite has not been accepted yet (Supabase does not send magic links until then): "Du er inviteret, men skal først bruge linket i din invitationsmail".
- **Enter your name (first sign-in):** "Hvad hedder du?" with a field for the name ("Navn") and the button "Gem". Shown when the member has no name yet; other pages cannot be reached until it is filled in.
- **Change your name:** clicking the name in the header opens a menu, where "Profilindstillinger" opens a popup, "Profil", with the same field filled in with the current name, and "Gem". The new name shows everywhere at once, also on past evenings.
- **Home (placeholder):** "Hej <name>" and a sign-out button ("Log ud"). Evenings replaces this page.
- Pages other than sign-in require sign-in and redirect to sign-in otherwise.
- Mobile-friendly.
- The look and the exact copy of these pages are in [sign-in-page.md](sign-in-page.md).

### Local development
- The Supabase CLI runs Postgres, Auth and Storage in Docker. Magic link and invite emails are caught by its local mail viewer, so no real emails are sent.
- The API applies EF Core migrations to the local database.
- `README.md` describes how to start everything locally, including which user-secrets to set.
- Secrets and keys live in user-secrets / `.env.local`, never in the repository.

### Acceptance criteria
- [x] `dotnet build` and `dotnet test` pass from the repository root.
- [x] `npm run dev` starts the web app, and it talks to the local API and local Supabase.
- [x] Locally, the emails in user-secrets are invited automatically, and the invites show up in the local mail viewer.
- [x] An invited member can sign in with a magic link, is asked for their name the first time, and then sees "Hej <name>".
- [x] An email that was not invited gets no magic link and sees "Logen er kun for Logen".
- [x] Integration tests (Testcontainers) cover:
  - `GET /api/me`: invited user → 200 (and the member row is created), no or invalid token → 401, valid token for a user who was not invited → 403.
  - `PUT /api/me`: happy path, validation (400), changing a name that is already set.
  - `name_required`: a member without a name gets 403 on an endpoint that requires a name.
- [x] No member emails are committed to the repository.
- [x] `README.md` explains how to run it locally.

## Part 2: Deployment to Azure ✅

### Goal
LogeHub runs in production on free tiers only, and every push to `main` that passes the tests is deployed automatically.

### Principles
- **Everything is free.** Only free tiers and free allowances are used. A budget alert warns if anything starts costing money.
- **No stored Azure credentials.** GitHub Actions signs in to Azure with OIDC (federated identity).
- **Infrastructure as code.** All Azure resources are defined in Bicep under `infra/`. No manual changes in the Azure portal, except the one-time bootstrap below.
- **Default URLs.** No custom domain: `*.azurecontainerapps.io` for the API and `*.azurestaticapps.net` for the web app.

### Architecture
| Part | Service | Notes |
|---|---|---|
| API | Azure Container Apps, Consumption plan | Scales to zero; min 0, max 1 replica. External HTTPS ingress. |
| Container image | GitHub Container Registry (`ghcr.io`) | Free for public repositories. The package is public, so Azure pulls without credentials. |
| Web app | Azure Static Web Apps, Free plan | Built by GitHub Actions and uploaded. |
| Database + Auth | The existing Supabase project, Free plan | The API connects through Supabase's connection pooler (Supavisor, session mode), because Supabase's direct connection is IPv6 only. |
| Logs | None | No Log Analytics workspace, since it is billed per GB. Container console logs are still visible in the portal's log stream. |
| CI/CD | GitHub Actions | Free for public repositories. |

### Changes to the application
- **Dockerfile** for the API (multi-stage, .NET 10 runtime image, listens on port 8080).
- **CORS:** the web app and the API are on different origins in production. The API allows the origins in `Cors:AllowedOrigins` (configuration); none in Development, where Vite proxies `/api`.
- **API base URL in the web app:** `VITE_API_URL` (empty locally, so calls stay relative and go through the Vite proxy; the API's URL in production).
- **Health endpoint:** `GET /health` without authentication. It checks that the database answers and returns `200`, or `503` if it does not. Used by the deploy and keep-alive workflows. The Container Apps probes only check the port (TCP), so they do not query the database every few seconds.
- **Migrations** keep running at API startup, as locally. Max 1 replica means no parallel migrations.
- **Configuration in production** (Container App environment variables and secrets):
  - `ConnectionStrings__Database`: the Supavisor connection string (secret).
  - `Supabase__Url`: the Supabase project URL.
  - `Supabase__SecretKey`: the Supabase secret key, for the photos (secret). Added with the [home page](home-page.md).
  - `Cors__AllowedOrigins__0`: the Static Web App URL.

### Supabase project (one-time, in the Supabase dashboard)
- Public sign-up disabled.
- Site URL and redirect URLs set to the Static Web App URL.
- **Custom SMTP** with Gmail (`smtp.gmail.com`, port 587) from a dedicated Gmail account, using a Google app password. The app password is entered only in the Supabase dashboard, never in the repository. Supabase's built-in email only delivers to members of the Supabase organization (`email_address_not_authorized` otherwise) and allows 2 emails per hour, so invites and magic links would not reach the other members without it.
- The schema is still created only by EF Core migrations from the API.

### Azure (one-time bootstrap, run by hand)
LogeHub uses Frederik Buur's personal Azure subscription. `infra/bootstrap.bicep` is deployed once by him (Owner on the subscription):
- The resource group.
- A user-assigned managed identity for GitHub Actions, with a federated credential for this repository's `main` branch and the Contributor role on the resource group.
- A budget on the resource group with an email alert as soon as actual cost exceeds 0.

After that, `infra/main.bicep` (Container Apps environment, Container App, Static Web App) is deployed by the pipeline.

### GitHub Actions
- **`ci.yml`**, on every push to `main` and every pull request: `dotnet test` (Testcontainers runs on the GitHub runner's Docker) and `npm run build` for the web app.
- **`deploy.yml`**, on push to `main` after CI passes:
  1. Build the API image and push it to `ghcr.io`, tagged with the commit SHA.
  2. Sign in to Azure with OIDC.
  3. Deploy `infra/main.bicep` with the new image tag.
  4. Build the web app with the production `VITE_*` values and upload it to the Static Web App.
- **`keep-alive.yml`**, scheduled once a day: calls `GET /health`, which queries the database, so the free Supabase project is not paused for inactivity (Supabase measures database activity over a rolling 7 days and recommends a few requests a day).
- **Configuration in GitHub:**
  - Secrets: the Supavisor connection string and the Supabase secret key.
  - Variables (not secret): Azure subscription id, tenant id and identity client id; Supabase URL and publishable key.

### Acceptance criteria
- [x] The API image is built and pushed to `ghcr.io` on push to `main`.
- [x] `infra/main.bicep` deploys the Container App and the Static Web App from GitHub Actions, signed in with OIDC.
- [x] A pull request runs the tests and the web build, and does not deploy.
- [x] An invited member can sign in on the production URL, enter their name and see "Hej <name>".
- [x] `GET /health` on the production API returns `200`.
- [x] The keep-alive workflow runs on schedule and succeeds.
- [x] Azure Cost Management shows 0 cost after a week, and the budget alert is in place.
- [x] No secrets in the repository. `README.md` documents the one-time bootstrap and the GitHub secrets and variables.

### Known limitations
- **Cold start:** when the API has scaled to zero, the first request takes a few seconds.
- **Supabase free tier:** projects are paused after a period without activity. The keep-alive workflow is meant to prevent that; if it still happens, the project must be restored in the Supabase dashboard.
- **Scheduled workflows:** GitHub disables scheduled workflows in public repositories after 60 days without commits (with an email warning first). Then keep-alive must be re-enabled under Actions.
- **First deploy:** the image on `ghcr.io` starts out private and must be made public once by hand before Azure can pull it.

### Out of scope (Part 2)
- Custom domain.
- A staging environment.
- Monitoring, alerts and log retention beyond the budget alert.
- Backups beyond what Supabase's free plan includes.

### Regions
- The Supabase project is in `eu-west-1` (AWS, Ireland).
- Azure resources are in **North Europe** (Ireland), next to the database.
- The Static Web App is in **West Europe**, since Static Web Apps is not offered in North Europe. Its content is served globally, so this does not affect speed.

## Out of scope
- Evenings and `/api/members` (see `evenings.md`).
- Changing email.
- Inviting or removing members from within LogeHub. This is done in Supabase.
- Roles or admin rights. All members have the same rights.
- Sign-in methods other than magic link. (Passkeys were added later, see [passkeys.md](passkeys.md).)
- Frontend tests. Backend integration tests are enough for now.
