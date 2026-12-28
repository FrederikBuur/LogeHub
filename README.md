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
- **Database and sign-in:** Supabase (PostgreSQL + magic link and passkeys), EF Core for data access and migrations
- **Hosting:** Azure (API in a container, frontend as a Static Web App), infrastructure in Bicep
- **Testing:** xUnit + Testcontainers

## Getting started locally
Requirements: .NET 10 SDK, Node.js (LTS) and Docker (running). The Supabase CLI is installed with `npm install` in the repository root.

### 1. Start local Supabase
```bash
npm install
npm run supabase:start
```
This runs Postgres, Auth and Storage in Docker, and creates the private `photos` bucket. It prints the local keys; show them again with `npm run supabase:status`.

| URL | What |
|---|---|
| http://127.0.0.1:54323 | Supabase Studio |
| http://127.0.0.1:54324 | Mailpit: all invite and login emails end up here |

Sign-up is disabled: only invited users can sign in, locally as in production.

Photos are added on the site, under "Minder" > "Billeder". Photos are never committed, because the repository is public. Without photos, the home page says "Ingen billeder endnu."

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
1. Open the invite in Mailpit and click "Tag imod invitationen". The first time, you are asked for your name.
2. Later sign-ins: enter your email on the sign-in page and click the link in the new email in Mailpit, or use a passkey if you added one on the home page. Passkeys only work on `http://localhost:5173`, not `127.0.0.1`.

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

## Deployment
Production runs on free tiers only: the API on Azure Container Apps, the web app on Azure Static Web Apps, and the database and sign-in on Supabase. Every push to `main` that passes CI is deployed by `.github/workflows/deploy.yml`. Details: [docs/features/foundation.md](docs/features/foundation.md), Part 2.

### One-time setup
Requires the Azure CLI (or Azure Cloud Shell) and Owner rights on the subscription.

**1. Register the Azure resource providers** (once per subscription):
```bash
az login
az provider register --namespace Microsoft.App
az provider register --namespace Microsoft.Web
az provider register --namespace Microsoft.ManagedIdentity
```

**2. Run the bootstrap.** It creates `rg-logehub-prod` (North Europe), the identity GitHub Actions signs in as, and a budget alert:
```bash
az deployment sub create --location northeurope --template-file infra/bootstrap.bicep \
  --parameters budgetAlertEmails='["you@example.com"]'
```
Note the `azureClientId` output. `az account show` gives the subscription and tenant ids.

**3. Set GitHub variables and secrets** (repository → Settings → Secrets and variables → Actions):

| Type | Name | Value |
|---|---|---|
| Variable | `AZURE_CLIENT_ID` | `azureClientId` from the bootstrap |
| Variable | `AZURE_TENANT_ID` | `tenantId` from `az account show` |
| Variable | `AZURE_SUBSCRIPTION_ID` | `id` from `az account show` |
| Variable | `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| Variable | `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys |
| Secret | `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → Secret keys (`sb_secret_...`). The API uses it to sign photo URLs and to add and delete photos. |
| Secret | `DB_CONNECTION_STRING` | The **session pooler** connection (Supabase → Connect), in Npgsql format: `Host=<pooler host>;Port=5432;Database=postgres;Username=postgres.<project-ref>;Password=<db password>;SSL Mode=Require` |

Deploy and keep-alive are skipped until `AZURE_CLIENT_ID` is set.

**4. First deploy.** Run the Deploy workflow (Actions → Deploy → Run workflow), or push to `main`. Then:
- Make the image public: GitHub → your profile → Packages → `logehub/api` → Package settings → Change visibility → Public. Azure pulls it without credentials, so the first deploy fails until this is done; run Deploy again afterwards.
- The workflow summary shows the web and API URLs.

**5. Configure Supabase** (dashboard):
- Authentication → Sign In / Providers: user sign-ups disabled.
- Authentication → URL Configuration: Site URL and redirect URL set to the web URL.
- Authentication → Passkeys: enabled, with display name `Logen`, relying party ID set to the web URL without `https://`, and origin set to the web URL. Changing the relying party ID makes every existing passkey unusable.
- Authentication → Emails → SMTP Settings: Gmail SMTP (`smtp.gmail.com`, port 587, the Gmail address as user and sender, a Google app password).
- Authentication → Emails → Templates: paste the subject from `supabase/config.jsonc` and the HTML from `supabase/templates/` into "Invite user" (`invite.html`) and "Magic link or OTP" (`magic_link.html`). Repeat this when a template changes; it is not deployed automatically. Supabase can take up to 10 minutes to use the change. The pictures come from the web app (`public/email/`), so deploy new ones first. The emails say the link works for one hour, which is Supabase's default email link expiry.
- Authentication → Users → Invite user: invite the members.
- Storage → New bucket: `photos`, **not** public. Members add the photos on the site.

### Notes
- The API scales to zero; the first request after a quiet period takes a few seconds.
- `keep-alive.yml` calls `/health` daily so Supabase does not pause the free project. GitHub disables scheduled workflows in public repositories after 60 days without commits; GitHub sends an email first, and the workflow can be re-enabled under Actions.

## Documentation
- `CLAUDE.md`: instructions for AI-driven development of the project
- `PRODUCT.md`: who the site is for, what it does, and its colours, text sizes and spacing
- `BACKLOG.md`: upcoming features and their status
- `docs/features/`: one specification per feature
- `docs/decisions.md`: the decisions behind the project, and why
