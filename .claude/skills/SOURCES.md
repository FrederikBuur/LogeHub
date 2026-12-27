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
| `animate`, `animate-expo`, `animation-performance`, `animation-vocabulary`, `apple-design`, `ask-emil`, `ask-sonner`, `break-ui`, `choreograph`, `emil-design-eng`, `find-animation-opportunities`, `fix-layout-shift`, `gestures`, `improve-animations`, `interrupt-ui`, `learn-taste`, `mobile-native`, `pick-ui-library`, `prototype`, `remove-animations`, `review-animations`, `ui-research`, `write-swift` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | `skills/<name>` | `82d613b` | MIT |
| `unslop` | [heydamir/unslop](https://github.com/heydamir/unslop) | `skills/unslop` | `86c7e48` | CC BY 4.0 |

## Notes

- **impeccable** runs a native engine binary. Its launcher downloads the binary for your platform on first use into `impeccable/scripts/bin/` (git-ignored) and checks it against `scripts/engine-checksums.txt`.
- **webapp-testing** needs Python and the `playwright` Python package (`pip install playwright`, then `playwright install chromium`).
- **azure-static-web-apps** looks things up in the Microsoft Learn docs, so it needs network access.
- **ponytail** is copied as skills only. The upstream plugin's hooks and status line are not included.
- **emilkowalski/skills** is upstream's `emil` plugin, copied as skills. The plugin holds only skills, so nothing is left out. Some do not fit this stack (`animate-expo`, `write-swift`), and suggested packages still need approval (CLAUDE.md).
- **unslop** is by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)); CC BY 4.0 requires keeping that credit. Its two optional scripts (page snapshot and before/after video) need Playwright, and the video also needs ffmpeg. Do not add Playwright to the project for them without approval (CLAUDE.md). Its image generation step needs a separate, often paid, image service; none is set up.
