# LogeHub

Private hub for our lodge: themed events, seasons, memories and rules. See `AGENTS.md` for the rules and `docs/implementation-plan.md` for the plan.

## Prerequisites

- .NET SDK 10
- Docker Desktop (local Postgres and integration tests)
- Node.js 22+ (frontend, coming in a later milestone)

## Run the API locally

```bash
docker compose up -d                                   # local Postgres on 5432
dotnet tool restore                                    # dotnet-ef
dotnet user-secrets --project src/Api set "ConnectionStrings:LogeHub" \
  "Host=localhost;Port=5432;Database=logehub;Username=logehub;Password=logehub-local"
dotnet run --project src/Api                           # Swagger UI at http://localhost:5080/swagger
```

The database schema is created by migrations: CI applies them in production; locally run `dotnet ef database update --project src/Infrastructure --startup-project src/Api`.

## Build and test

```bash
dotnet build
dotnet test        # integration tests need Docker running
```

Calling the API needs a Supabase access token (log in via the frontend, or copy one from the Supabase dashboard) in an `Authorization: Bearer <token>` header. Call `PUT /api/me` once after the first login to register as a member.

## Run the frontend locally

```bash
cd src/Web
npm install
cp .env.example .env.local     # public values only; already created for you
npm run dev                    # http://localhost:5173
```

Run the API at the same time (`dotnet run --project src/Api`). After changing any API request or response shape, rebuild the API, run `npm run generate:api` to regenerate `src/api/schema.d.ts`, and commit both.

## Deploy

Pushing to `main` builds, tests and deploys everything (see `.github/workflows/ci-cd.yml`). One-time Azure and GitHub setup is described in `infra/README.md`.
