# LogeHub – agent rules

This file is the rulebook for anyone (human or agent) changing this repository. `CLAUDE.md` imports it.
The implementation plan lives in `docs/implementation-plan.md`.

## 1. Project overview

A private website for a group of six friends who take turns hosting events for each other (dinner, drinks and games, built around a theme). The site is used to:

- Save memories and funny moments (text only)
- Write and keep the group/lodge rules and game rules
- Keep an event history
- Plan upcoming events

Facts about the project:

- Solo hobby project, one developer.
- Invite-only. Six members, all equal (no roles, no admin/host permission differences).
- Single production environment. Local development uses Docker.
- Code, comments, identifiers, commit messages and documentation are in **English**. The site's **UI text is in Danish**.
- No photos or file uploads (out of scope for now, including hint images).

## 2. Tech stack

| Area          | Choice |
| ------------- | ------ |
| Frontend      | SolidJS (plain, Vite, client-side SPA, no SolidStart), TypeScript `strict`, Tailwind CSS, `@solidjs/router`, `createResource` for data fetching, npm |
| API client    | Generated with `openapi-typescript`, committed to the repo |
| Backend       | .NET 10, Minimal API, Clean Architecture (four layers), SOLID, DDD (aggregates and value objects) |
| ORM           | EF Core (code-first) with Npgsql |
| Database      | PostgreSQL hosted on Supabase via the **session pooler** (IPv4, free). Supabase is used for Postgres and Auth only |
| Auth          | Supabase Auth. The frontend logs in via `supabase-js`; the API validates the Supabase JWT against Supabase's JWKS |
| Hosting       | API: Azure Container Apps (Docker, image on GitHub Container Registry). Frontend: Azure Static Web Apps (Free) |
| IaC           | Bicep |
| CI/CD         | GitHub Actions to Azure, authenticated with OIDC federated credentials (no stored Azure secrets) |
| Observability | Azure Monitor OpenTelemetry distro (Application Insights) plus built-in `ILogger` |
| Secrets       | Local: .NET user-secrets. Azure: Container Apps secrets (Key Vault has no free tier) |
| Cost          | Everything must stay on free tiers |

## 3. Decisions

These were open decisions and are now settled. Change them only with the user.

- Repository interfaces and specification abstractions live in **Application**. Specifications are **handwritten** (no package).
- Architecture tests use **ArchUnitNET**.
- IDs are `Guid`. A member's id is the Supabase auth user id (`sub`).
- Times are stored as UTC (`timestamptz`) and shown in Europe/Copenhagen.
- Login: magic link and email + password. Members are invited via the Supabase dashboard; signups are disabled.
- Events have exactly one host. Each member hosts once per season; a season is full when every member has a host slot, and the next season (`Sæson N - YYYY`) starts automatically.
- Event status: Proposed → Confirmed (automatic when every member has answered "date works") → Held (derived from time, not stored), plus Cancelled. Events are never deleted, only cancelled.
- Theme and hints: only the host sees or edits them before reveal. Revealing a hint never reveals the theme; the theme is revealed manually. No un-reveal. A host change wipes an unrevealed theme and hints.
- Memories, game rules and the general rules document are Markdown and editable by any member. Hints are text only.
- Migrations are applied in CI with an EF migration bundle.
- The OpenAPI document is generated at build time to `src/Api/openapi.json`.
- Swagger UI is enabled in Development only.

## 4. Repository layout

```text
src/Domain            entities, value objects, Result (references nothing)
src/Application       services, DTOs, repository/specification abstractions
src/Infrastructure    EF Core DbContext, configurations, migrations, repositories
src/Api               Minimal API endpoints, auth, composition root, Dockerfile
src/Web               SolidJS frontend
tests/                Domain.UnitTests, Application.UnitTests, Api.IntegrationTests, ArchitectureTests
infra/                Bicep
.github/workflows/    CI/CD
docs/                 plan and notes
```

Inside each layer, code is grouped by feature (Members, Seasons, Events, Memories, Games, GeneralRules).

## 5. Backend rules (.NET 10)

### Architecture

- Four layers: **Domain**, **Application**, **Infrastructure**, **Api**.
- Dependency direction (inward only):
  - Domain references nothing.
  - Application references Domain.
  - Infrastructure references Application and Domain.
  - Api references Application and Infrastructure (Api is the composition root where DI is wired).
- Architecture tests enforce these rules. Never weaken or delete an architecture test to make a change pass; ask first.
- Follow SOLID. Depend on abstractions, keep classes small and focused, no static service locators.

### Domain (DDD)

- Model with aggregates and **value objects**. Prefer a rich domain model: behavior lives on entities and value objects, not in services.
- Value objects are immutable and validate their invariants on creation.
- Domain events are not used for now. Do not introduce them without asking.
- The Domain layer has no dependency on EF Core, ASP.NET, or any infrastructure package.

### Application

- **Plain application services** (no MediatR or other mediator library, no CQRS framework). One focused service per use-case area, behind an interface.
- Repository interfaces and specification abstractions live in Application (see Decisions).
- Mapping is **manual** (no AutoMapper or Mapperly). Keep mapping code explicit and close to where it is used.
- Validation uses **built-in .NET validation** (DataAnnotations, no FluentValidation).

### Error handling

- Expected failures use a **simple handwritten Result pattern** (no third-party Result library). Do not throw exceptions for expected business failures.
- The API translates results into **ProblemDetails** responses. Unexpected exceptions are handled by a global handler that returns ProblemDetails.

### API (Minimal API)

- Organize endpoints as **`MapGroup` extension methods**, one group per feature. No Carter, no FastEndpoints.
- Endpoints stay thin: bind, call an application service, map the result to an HTTP response. No business logic in endpoints.
- OpenAPI document: **built-in `Microsoft.AspNetCore.OpenApi`**. UI: **Swagger UI** only (Swashbuckle SwaggerUI package for the UI, not Swashbuckle's document generation, so there is a single OpenAPI document).
- The OpenAPI document is the source for the generated TypeScript client. Any change to a request or response shape means the client must be regenerated and committed in the same change.

### Code style

- `TreatWarningsAsErrors` is on. Do not suppress warnings or add `#pragma warning disable` / `[SuppressMessage]` without asking.
- Follow `.editorconfig`. English identifiers and comments.
- Use `async`/`await` with `CancellationToken` through the stack.

### Observability

- Use the **Azure Monitor OpenTelemetry distro** for telemetry and the built-in `ILogger<T>` for logging (no Serilog). Use structured logging with message templates, never string interpolation. Never log tokens, secrets, or personal data.

## 6. Database and migrations (EF Core + Postgres)

- **Code-first** with EF Core. Naming uses **EF defaults** (PascalCase), no naming-convention package.
- **Audit fields** on entities: `CreatedAt`, `UpdatedAt`, `CreatedBy` (the member who created the record). The audit mechanism is centralized (`AuditInterceptor`), not repeated per entity. **No soft deletes** for now.
- Data access goes through the **repository pattern with specifications**. Repositories are per aggregate root.
- Connection to Supabase goes through the **session pooler**.
- Local development uses a **Postgres container in Docker** (`docker-compose.yml`).

### Migrations (strict)

- **Never create, edit, delete, or apply a migration without asking the user for permission first.** This includes `dotnet ef migrations add`, `remove`, `database update`, and touching the model snapshot.
- Migrations are **generated by EF tooling, never handwritten**. A handwritten or hand-edited migration is only acceptable with a really good reason, explained to and approved by the user first.
- Migrations are **applied by CI/CD**, not at application startup. The application must not call `Migrate()` at startup.
- CI/CD must also **validate migrations** (for example, fail if the model has pending changes that have no migration).
- When a model change needs a migration, stop, explain the change, and ask.

## 7. Authentication and security

- Supabase Auth issues JWTs. The API validates them (issuer, audience, signature, expiry) and treats every authenticated member as equal. There are no roles or policies.
- **Invite-only**: registration is not open to the public.
- The frontend talks to Supabase **only for login/session**. **All data reads and writes go through the API.** Never query or write Supabase tables from the frontend, and do not rely on Row Level Security as the access model.
- Every API endpoint requires authentication unless the user explicitly says otherwise.
- **Theme secrecy:** an event's theme is secret from the other members until the host reveals it. The API must not return the theme (or unrevealed hints) to anyone but the host before reveal. Enforce this on the server, not only in the UI.
- Secrets: local via **.NET user-secrets**, Azure via **Container Apps secrets**. Never commit secrets, connection strings, keys, or tokens, and never put them in `appsettings*.json` or workflow files.
- Frontend configuration values are public by nature. Never put a secret in frontend code or `VITE_*` variables.

## 8. Frontend rules (SolidJS + TypeScript)

- TypeScript **strict mode**. Avoid `any`; if unavoidable, justify it in a comment.
- Use idiomatic **Solid** patterns, not React habits:
  - Do not destructure props (it breaks reactivity); use `props.x`, `splitProps`, or `mergeProps`.
  - Use signals, `createMemo`, `createEffect` and `createResource` appropriately; components run once.
  - Use `<Show>`, `<For>`, `<Switch>`/`<Match>` for control flow, not `&&`/`.map` patterns from React.
- Routing: `@solidjs/router`. Data fetching: `createResource` (no TanStack Query unless the user decides otherwise).
- Styling: **Tailwind CSS** utility classes.
- API calls use the **generated client** in the repo. Never edit generated files by hand; regenerate them.
- **UI text is Danish.** Code, comments and identifiers stay English.
- Authentication: use `supabase-js` for login only, send the access token to the API.
- No frontend tests for now. Do not add a test framework without asking.

## 9. Testing (backend)

- **xUnit** for unit tests.
- **Integration tests** use **Testcontainers** (real Postgres), not an in-memory database substitute.
- **Architecture tests** guard the layer dependency rules.
- New behavior comes with tests at the appropriate level. Do not delete or skip failing tests to get a green build; fix the cause or ask.

## 10. CI/CD and infrastructure

- GitHub Actions deploy to Azure. Authenticate with **OIDC federated credentials**; do not add service-principal secrets.
- Pipeline responsibilities: build, test (including architecture and integration tests), validate migrations, regenerate/verify the API client is up to date, build and push the API container, apply migrations, deploy the API to Azure Container Apps, deploy the frontend to Azure Static Web Apps.
- Infrastructure is defined in **Bicep**. Do not make manual-only infrastructure changes that are not reflected in Bicep.
- Only one environment exists: production. Do not introduce staging or approval gates without asking.
- Do not edit files in `.github/workflows` or `/infra` without telling the user what changes and why.

## 11. Git workflow

- Solo developer, nothing fancy. No required commit-message convention and no PR template.
- Agents **may commit and push**.
- Write clear, concise English commit messages describing the change.
- Keep commits focused. Never commit secrets, build output, `node_modules`, `bin/`, `obj/`, or local config.

## 12. Agent boundaries

### Ask first (and give reasoning)

- Adding, removing, or upgrading **any dependency or package** (NuGet or npm). Explain why it is needed and what alternatives exist.
- **Any migration action** (see section 6).
- Changing the public API contract (routes, request or response shapes).
- Editing CI/CD workflows or Bicep files.
- Weakening architecture tests, analyzers, or compiler settings.

### Never

- Commit secrets or put them in source, config files, or logs.
- Edit generated code (the TypeScript API client) by hand.
- Call Supabase tables from the frontend.
- Add app-startup migrations, soft deletes, domain events, MediatR, FluentValidation, AutoMapper, Serilog, or TanStack Query without the user deciding it first.
- Make decisions that belong to the user on your own.

### Always

- Respect the dependency direction between layers.
- Keep the build warning-free and tests passing.
- Keep the UI in Danish and code in English.
- State your assumptions explicitly and ask when a requirement is unclear.
