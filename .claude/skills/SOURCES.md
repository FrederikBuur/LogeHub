# Skill sources

The skills in this folder are copied from public repositories and pinned to the commit below. Each skill folder keeps its upstream license. To update a skill, copy the folder again from a newer commit and update this table.

| Skill | Source | Path upstream | Commit | License |
|---|---|---|---|---|
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `.claude/skills/impeccable` | `ba1ff6f` | Apache 2.0 |
| `ponytail`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-review`, `ponytail-task-to-pr` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `skills/<name>` | `c018488` | MIT |
| `webapp-testing` | [anthropics/skills](https://github.com/anthropics/skills) | `skills/webapp-testing` | `c82f95b` | Apache 2.0 |
| `dotnet-webapi` | [dotnet/skills](https://github.com/dotnet/skills) | `plugins/dotnet-aspnetcore/skills/dotnet-webapi` | `33c0c74` | MIT |
| `optimizing-ef-core-queries` | [dotnet/skills](https://github.com/dotnet/skills) | `plugins/dotnet-data/skills/optimizing-ef-core-queries` | `33c0c74` | MIT |
| `azure-static-web-apps` | [MicrosoftDocs/Agent-Skills](https://github.com/MicrosoftDocs/Agent-Skills) | `skills/azure-static-web-apps` | `4b93b1c` | CC BY 4.0 (docs), MIT (code) |

## Notes

- **impeccable** runs a native engine binary. Its launcher downloads the binary for your platform on first use into `impeccable/scripts/bin/` (git-ignored) and checks it against `scripts/engine-checksums.txt`.
- **webapp-testing** needs Python and the `playwright` Python package (`pip install playwright`, then `playwright install chromium`).
- **azure-static-web-apps** looks things up in the Microsoft Learn docs, so it needs network access.
- **ponytail** is copied as skills only. The upstream plugin's hooks and status line are not included.
- **emil** (Emil Kowalski's UI and animation skills) is not in this folder. It is a plugin, enabled in `.claude/settings.json` and not pinned to a commit.
