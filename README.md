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
> To be updated once the project is scaffolded.

Requirements: .NET 10 SDK, Node.js (LTS), Docker, Supabase CLI.

```bash
# Backend
dotnet build
dotnet test

# Frontend
cd src/LogeHub.Web
npm install
npm run dev
```

## Documentation
- `CLAUDE.md`: instructions for AI-driven development of the project
- `BACKLOG.md`: upcoming features and their status
- `docs/features/`: one specification per feature
