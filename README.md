# LogeHub

The website for **Logen**: six friends who, a few times a year, take turns hosting an evening of food, drinks and games, always with a theme chosen by the host.

LogeHub keeps track of the evenings in one place: who is hosting, when, and the theme.

## Members
- Frederik Buur
- Frederik Bæk
- Frederik Bøye
- Frederik Larsen
- Martin Jensen
- Andreas Kahlke

## Tech
- **Backend:** .NET 10, ASP.NET Core Minimal APIs
- **Frontend:** React + TypeScript (Vite); the UI is in Danish
- **Database and sign-in:** Supabase (PostgreSQL + magic link), EF Core for data access and migrations
- **Hosting:** Azure (API in a container, frontend as a Static Web App), infrastructure in Bicep
- **Testing:** xUnit + Testcontainers

## Getting started locally
Requirements: .NET 10 SDK, Node.js (LTS) and Docker (running). The Supabase CLI is installed with `npm install` in the repository root.

### 1. Start local Supabase
```bash
npm install
npm run supabase:start
```
This runs Postgres and Auth in Docker. It prints the local keys; show them again with `npm run supabase:status`.

| URL | What |
|---|---|
| http://127.0.0.1:54323 | Supabase Studio |
| http://127.0.0.1:54324 | Mailpit: all invite and login emails end up here |

Sign-up is disabled: only invited users can sign in, locally as in production.

### 2. Configure and start the API
```bash
cd src/LogeHub.Api
dotnet user-secrets set "Supabase:SecretKey" "<SECRET_KEY from supabase:status>"
dotnet user-secrets set "DevInvites:Emails:0" "you@example.com"
dotnet user-secrets set "DevInvites:Emails:1" "friend@example.com"
dotnet run
```
- The API runs on http://localhost:5080 and applies database migrations on startup.
- On startup it invites the emails in `DevInvites:Emails` that do not exist yet in local Supabase. The invites show up in Mailpit.
- Member emails live in user-secrets only, never in the repository (it is public).

### 3. Configure and start the web app
```bash
cd src/LogeHub.Web
cp .env.example .env.local   # then fill in VITE_SUPABASE_PUBLISHABLE_KEY from supabase:status
npm install
npm run dev
```
Open http://localhost:5173. Calls to `/api` are forwarded to the API.

### 4. Sign in
1. Open the invite in Mailpit and click "Accept invitation". The first time, you are asked for your full name.
2. Later sign-ins: enter your email on the sign-in page and click the link in the new email in Mailpit.

### Tests
```bash
dotnet test
```
Integration tests start their own PostgreSQL with Testcontainers, so Docker must be running. Local Supabase is not needed for the tests.

### Database migrations
```bash
dotnet ef migrations add <Name> --project src/LogeHub.Api --output-dir Shared/Data/Migrations
```
`dotnet tool restore` installs `dotnet-ef` the first time.

## Documentation
- `CLAUDE.md`: instructions for AI-driven development of the project
- `BACKLOG.md`: upcoming features and their status
- `docs/features/`: one specification per feature
