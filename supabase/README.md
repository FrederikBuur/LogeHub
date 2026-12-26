# Supabase

Configuration for running Supabase locally with the Supabase CLI. How to start it: [README.md](../README.md), "Getting started locally".

- `config.jsonc`: the local setup, such as sign-in, passkeys and the private `photos` bucket. Production is set up by hand in the Supabase dashboard.
- `templates/`: the invite and login emails. Local Supabase reads them directly; for production they are pasted into the dashboard.

There are no migrations, functions or seed data here. The database schema is managed by EF Core migrations in `src/LogeHub.Api`.
