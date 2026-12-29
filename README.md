# Cute Pet Home

A browser-based pet game for children: hatch an egg, raise your Pet through its Hatchling days, play short minigames to earn Coins, and spend them on outfits and a cozy Room.

**Play it online:** <https://mettyw.github.io/cute-pet-home/>

## Features

- **Hatch and raise Pets** — crack the free Starter Egg (or buy another Pet's egg in the shop), feed the Hatchling its bottle, and watch it grow into a Grown Pet that wanders the Room.
- **Minigames** — Memory, Cannon, and Cookie Jump award Coins when completed.
- **Shop and Room catalog** — buy Snacks, pet eggs, and Room Items such as a sofa, trampoline, or swing.
- **Closet and Wardrobe** — drop a Pet onto the Wardrobe to open its own Closet, then buy and equip outfits and accessories (sunglasses, hats, scarves, shoes).
- **Pet care and Desires** — drag the snack box or the bottle onto a Pet, and fulfil temporary Desires to make it super-happy.
- **Room Prompts** — optional suggestions for trying out Room Items.
- **Playful on touch screens** — drag the room to pan around.
- **Settings menu** — the hamburger icon at the right of the HUD opens a dialog with the language choice and a confirmed reset-game action.
- **German and English** — switchable in the settings dialog, defaulting to German.
- **Saves automatically** — progress is stored in the browser's `localStorage`, with versioned save migrations.
- **Debug Menu** — add `?debug` to the URL for cheats and save tools.

## Tech stack

- [Vite](https://vite.dev/) + [TypeScript](https://www.typescriptlang.org/) (strict), rendered with plain DOM APIs — no UI framework
- Config-driven content in `public/config/game.json` and layered SVG art in `public/assets/`
- [Vitest](https://vitest.dev/) for unit tests and [Playwright](https://playwright.dev/) for end-to-end tests
- GitHub Actions deploys the built site to GitHub Pages

## Getting started

Requires Node.js 20.19+ or 22.12+ (CI uses 24).

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Append `?debug` to the URL to open the Debug Menu.

### Dev Container (VS Code)

The repository ships a [Dev Container](https://containers.dev/) with Node.js 24 and the Chromium browser Playwright needs for the end-to-end tests, so the full test suite runs without installing anything on the host.

Open a checkout in VS Code and run **Dev Containers: Reopen in Container**. The container runs `npm ci` on creation and forwards port 5173 for `npm run dev`.

For a linked Git worktree, create the worktree with relative Git paths (`git worktree add --relative-paths …`, or set `git config worktree.useRelativePaths true` once) and enable **Dev Containers: Experimental: Mount Git Worktree Common Dir** (`"dev.containers.experimentalMountGitWorktreeCommonDir": true`) in your VS Code user settings, so Git inside the container can use the shared repository directory.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Build the production site into `dist/` |
| `npm run typecheck` | Type-check with `tsc --noEmit` |
| `npm test` | Run the unit tests (Vitest) |
| `npm run test:e2e` | Run the end-to-end tests (Playwright starts its own dev server on port 5273) |
| `npm run test:all` | Typecheck, unit tests, build, and end-to-end tests |

If Playwright has no browser installed yet, run `npx playwright install chromium` once.

## Project structure

```
src/
  main.ts        App entry: loads config and assets, wires the engine to the UI
  engine/        Pure game logic: state, pets, minigames, shop, prompts, save storage
  ui/            DOM rendering for room, HUD, catalog, closet, minigames, debug menu
  i18n.ts        German and English text
  style.css      Layout and visual styling
public/
  config/game.json  Tunable content: pets, prices, minigames, catalog, room prompts
  assets/           SVG artwork: pets, items, outfits, toys, icons, room
test/            Vitest unit tests
test/e2e/        Playwright end-to-end tests
docs/            ADRs, style guides, and contributor notes
```

## Content and docs

- `GLOSSARY.md` defines the game's domain vocabulary (Pet, Hatchling, Room Item, Desire, …).
- `docs/adr/` records architecture decisions.
- `docs/agents/adding-a-pet.md` explains how to add a new Pet: one entry in `public/config/game.json` plus its SVG assets.
- `docs/art-style-guide.md` and `docs/ui-style-guide.md` cover visual style.

## Deployment

Pushing to `main` triggers [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml), which typechecks, runs the unit tests, builds `dist/`, and deploys it to GitHub Pages at <https://mettyw.github.io/cute-pet-home/>.

The build uses a relative base (`base: './'` in `vite.config.ts`), so the site works both at a domain root and under the repository subpath. For the workflow to succeed, the repository's **Settings → Pages → Build and deployment → Source** must be set to **GitHub Actions**.

## License

[MIT](LICENSE) © 2026 Matthias Wetzka. The license covers the source code and the SVG artwork under `public/assets/`. Dependencies keep their own licenses.
