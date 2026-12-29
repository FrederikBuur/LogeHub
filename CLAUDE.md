# CLAUDE.md – LogeHub

## What is LogeHub?
A private website for "Logen" (the lodge): a group of 6 friends who take turns hosting an evening with food, drinks and games a few times a year. The host picks a theme in advance. The site is the lodge's shared hub for these evenings.

The users are always the same 6 people. Build for that scale: simple over scalable.

## Workflow (important)
- **One feature per branch and pull request.** Separate features may be worked on in parallel. Features are picked from `BACKLOG.md` and specified in `docs/features/<feature>.md` before any code is written.
- Before writing code for a feature: read the feature spec, write a short plan (files, endpoints, data model changes) and get it approved.
- Build only what the spec describes. Do not build anything listed under "Out of scope". New ideas go into `BACKLOG.md`.
- A feature is done when its acceptance criteria are met, tests pass and `BACKLOG.md` is updated.
- Small, focused commits.

## How Claude should work
- **Be concise and clear** in questions, status updates and responses.
- **Ask when the answer changes the result.** Otherwise pick the sensible option and say which.
- **Be critical of instructions.** If an instruction seems wrong, risky or at odds with the spec or these rules, say so before following it.
- **Get approval for what matters:** new features, database changes, new packages, and anything that is hard to undo. For fixes and small changes, go ahead and explain them in the pull request.
- **The user merges.** Every merge to `main` deploys the site, so never merge a pull request without being asked.
- **No new packages or libraries without asking.** Explain why it is needed and why it cannot be done with what the project already uses.

## Language
- **Everything in the repository is in English**: code, identifiers, comments, commit messages, API routes, documentation and specs.
- **Only text displayed in the frontend is Danish**: labels, buttons, headings, error messages, dates. The sign-in emails in `supabase/templates/` are Danish too.
- Keep Danish UI strings in the frontend; the API returns data and machine-readable errors, not Danish sentences.

## Tech stack
| Layer | Choice |
|---|---|
| Backend | .NET 10, ASP.NET Core Minimal APIs |
| Frontend | React + TypeScript, Vite (SPA) |
| Database | Supabase (PostgreSQL), EF Core (Npgsql) for data access and migrations |
| Auth | Supabase Auth, magic link (email) and passkeys |
| Testing | xUnit + Testcontainers (PostgreSQL) for the backend |
| Infra | Docker, Azure Bicep |
| Hosting | Supabase (auth, db and photo storage), Azure (API as a container, frontend as a Static Web App) |
| Local dev | Supabase CLI runs Postgres, Auth and Storage locally in Docker |

## Architecture
- The frontend signs in through `supabase-js` (magic link or passkey) and calls the backend API with the Supabase JWT as `Authorization: Bearer <token>`.
- **Membership is invite only.** Public sign-up is disabled in Supabase; being invited is what makes someone a member. Same flow locally and in production.
- The backend validates the JWT (Supabase JWKS/issuer) and looks the user up in the `members` table by Supabase user id, creating the row on first use if the user was invited. A valid Supabase user who was not invited gets `403`.
- All business logic and data access go through the backend. The frontend talks to Supabase only for sign-in, never for data. The one exception is photos: the API hands out signed URLs, and the browser loads the images straight from Supabase Storage.
- The games under "Spil" are an exception for business logic: their rules run in the browser, and the API only keeps the highscores and how many times each member has played. See `docs/decisions.md`.
- The database schema is managed by EF Core migrations from the backend. Do not make manual changes in the Supabase dashboard, and do not use Supabase CLI migrations (`supabase/migrations`); the CLI is only used to run Supabase locally.

## Folder structure
```
src/
  LogeHub.Api/              # Minimal API, endpoints grouped by feature
  LogeHub.Web/              # Vite + React + TS
tests/
  LogeHub.Api.Tests/        # Integration tests with Testcontainers
supabase/                   # Supabase CLI config for local dev (no migrations)
infra/                      # Bicep files
docs/
  features/                 # One spec per feature
  decisions.md              # Decisions, with the reason for each
```
## Backend design: pragmatic vertical slice
- **Organize by feature, not by technical layer.** Each feature lives in its own folder (e.g. `Features/Evenings/`) with everything it needs: endpoints, request/response records and validation.
- **One slice per use case** (e.g. `CreateEvening`, `GetEvenings`). A slice can be a single file when that is enough.
- **No layers for their own sake.** No separate Domain/Application/Infrastructure projects, and no generic repositories (`IRepository<T>`), specifications or unit-of-work.
- **Data access goes through shared per-entity repositories** (e.g. `MemberRepository`, `EveningRepository`) with concrete, named query methods. Slices use these instead of querying the database directly. Add a method when a slice needs it; do not pre-build CRUD.
- **Share cross-cutting concerns** (auth, the current member, repositories, common helpers). Other duplication between slices is fine; extract only when the same logic appears in three places.
- **Apply SOLID pragmatically:** single responsibility per slice, and add an interface or abstraction only for a concrete reason (e.g. an external service that must be replaced in tests).

## Conventions
- **Dates:** stored in UTC, displayed in Danish time (Europe/Copenhagen) and Danish format.
- **Backend:** Minimal API endpoints in a `MapGroup` per feature, records for DTOs, validation at the API boundary, `TypedResults`.
- **Frontend:** function components and hooks; typed API calls collected in one place (`src/LogeHub.Web/src/api/`).
- **Secrets:** never in the repository. Use user-secrets / `.env.local` locally and Azure configuration in production.
- Keep it simple: no extra abstractions, libraries or patterns without a concrete reason. Record decisions in `docs/decisions.md`.

## Testing
- Every API feature has integration tests against a real PostgreSQL via Testcontainers. Docker must be running.
- Cover at least: happy path, validation and access (not signed in → 401, not a member → 403).

## Skills
Project skills live in `.claude/skills/` and are copied from public repositories (see `.claude/skills/SOURCES.md`). This file wins over any skill: if a skill says otherwise (e.g. on migrations, packages, layers or approval), follow CLAUDE.md. An approved spec also replaces a skill's own question rounds: ask only about what the spec leaves open.

## Commands
See `README.md` for first-time setup (user-secrets, `.env.local`).
```
npm run supabase:start                      # local Supabase (Docker)
dotnet run --project src/LogeHub.Api        # API on http://localhost:5080
cd src/LogeHub.Web && npm run dev           # web on http://localhost:5173
dotnet test                                 # integration tests (Docker)
dotnet ef migrations add <Name> --project src/LogeHub.Api --output-dir Shared/Data/Migrations
docker build -f src/LogeHub.Api/Dockerfile .  # API image, as built by the deploy workflow
```
Deployment: every push to `main` that passes CI is deployed by `.github/workflows/deploy.yml`. Infrastructure is in `infra/` (Bicep); never change Azure resources by hand. One-time setup: `README.md`, "Deployment".

## Members
Frederik Buur, Frederik Bæk, Frederik Bøye, Frederik Larsen, Martin Jensen, Andreas Kahlke.
Four of them are called Frederik, so always show the name a member has chosen (which may be a nickname) as it is, never shortened.
The repository is public: member emails are never committed and there is no member seed data. Members are invited in Supabase (locally, the emails to invite come from user-secrets) and enter their name on first sign-in; they can change it later. See `docs/features/foundation.md`.
