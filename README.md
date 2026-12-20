# Faisal Fayaz’s portfolio

A React, TypeScript and Vite site. The homepage features Sidekick, Blackbox and QuantProbe. The project browser includes the rest of the public, non-fork projects in the snapshot. Music is opt-in and synthesized locally.

## Run or export

Use Node.js 22.12 or newer and install with `npm ci`.

| Command | Result |
| --- | --- |
| `npm run dev` | Local development with Vite |
| `npm run typecheck` | TypeScript checks |
| `npm run build` | Deployable static site in `dist/` |
| `npm run standalone` | One offline file in `standalone/Faisal-Fayaz.html`, including fonts, illustrations and project captures |
| `npm run sync` | Refresh the public data snapshot |
| `npm run build:sync` | Refresh the snapshot, typecheck and build the static site |

The standalone file opens directly in a browser. External links still require a connection. Rebuild the standalone file after editing or refreshing the data.

## Data and editing

- The browser reads a bundled snapshot from `src/data/github.generated.json`. No client token is required. The sync script reads `GITHUB_TOKEN`, `GH_TOKEN`, or the GitHub CLI session for API calls. Check the script output for warnings when an upstream source is unavailable.
- The public contribution figure combines public repository commits, PRs, issues, reviews and repository creations. The heatmap uses the GitHub profile calendar, which follows the profile’s visibility settings. Upstream PR counts exclude the owner’s repositories.
- Edit the case studies and their stack lists in `src/lib/projects.ts`. The QuantProbe comparison comes from the project's [torchao experiment](https://github.com/Faisal-Fayaz/quantprobe#readme). Update the role, availability, LinkedIn and About text in `src/App.tsx`.
- Illustrations and their generation prompts are documented in [docs/artwork.md](docs/artwork.md). The separate screenshots and demos in `src/assets/artifacts/` show the actual software.

## Keyboard controls

Use `Ctrl/⌘ K` for quick search, `/` for all projects, `T` for day or night, and `1` through `4` to jump between sections. In search, use the up/down keys and Enter. Escape closes the dialog. Focus the calendar and use the arrow keys to inspect dates.
