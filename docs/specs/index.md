# Spec Index

This index maps every specification in the repository to its domain, status, and
location. It is the entry point for understanding the game's design.

## Living game spec

| Document | Domain | Status |
|----------|--------|--------|
| `docs/specs/game-overview.md` | Game overview, problem statement, solution, core principles | Current |
| `docs/specs/pet-lifecycle.md` | Pet stage machine (egg → hatchling → grown), coat, wander, desire, Pet Call / Call all pets | Current |
| `docs/specs/room-layout.md` | Room canvas, depth layering, placements, panning, Whistle chooser / Call all pets | Current |
| `docs/specs/economy-catalog.md` | Coins, shop, catalog, prices, purchases | Current |
| `docs/specs/minigames.md` | Memory, cannon, cookie-jump minigames | Current |
| `docs/specs/closet-outfits.md` | Closet, outfits, per-pet ownership, wardrobe, shared close-up and Makeup Mirror dialog | Current |
| `docs/specs/persistence-save.md` | Save versioning, migration chain, restore | Current |
| `docs/specs/localization.md` | German/English i18n, language selection | Current |
| `docs/specs/debug-menu.md` | Debug menu behind `?debug` | Current |
| `docs/specs/pet-coats.md` | Coats, palettes, patterns, coat sections, per-pet look | Current |
| `docs/specs/pet-exchange.md` | Pet Exchange, Exchange Code, Thank-you Code, QR display and camera scanning | Current |

## Feature specs (in `.scratch/`)

These are feature-level specs with implementation tickets. Each follows the convention
in `docs/agents/issue-tracker.md`: one `spec.md` per feature, one issue file per ticket
in `issues/`.

| Feature | Location | Status | ADRs |
|---------|----------|--------|------|
| Multi-pet prep | `.scratch/multi-pet-prep/spec.md` | Implemented | 0010, 0011, 0013 |
| Capybara pet | `.scratch/capybara-pet/spec.md` | Implemented | 0010, 0011 |
| Reindeer pet | `.scratch/reindeer-pet/spec.md` | Implemented | 0002, 0003, 0006, 0007, 0010, 0011 |
| Pet coats | `.scratch/pet-coats/spec.md` | Implemented | 0002, 0003, 0006, 0007, 0010, 0013 |
| Pet depth layering | `.scratch/pet-depth-layering/spec.md` | Implemented | 0012, 0014 |
| Accessories walk animation | `.scratch/accessories-walk-animation/spec.md` | Implemented | 0003 |
| Dev container | `.scratch/devcontainer/spec.md` | Implemented | — |
| Room edge indicators | `.scratch/room-edge-indicator/spec.md` | Implemented | — |
| Zebra pet | `.worktrees/zebra-pet/.scratch/zebra-pet/spec.md` | Implemented (worktree branch) | 0002, 0003, 0006, 0007, 0010, 0011, 0013 |
| Pet exchange | `.scratch/pet-exchange/spec.md` | Implemented | 0002, 0006, 0007, 0010, 0011, 0013, 0016 |
| Makeup mirror | `.scratch/makeup-mirror/spec.md` | Implemented | 0002, 0003, 0006, 0007, 0011, 0016, 0019 |
| Whistle | `.scratch/whistle/spec.md` | Implemented | — |
| Duplicate pets | `.scratch/duplicate-pets/spec.md` | Implemented | 0010, 0013, 0016, 0020 |

## Architecture

| Document | Domain |
|----------|--------|
| `docs/architecture.md` | Unified architecture (this index's companion) |
| `docs/adr/` | 20 accepted architectural decision records |
| `GLOSSARY.md` | Domain vocabulary |
| `docs/layout-scheme.md` | Room layout, depth layering, coordinate scheme |
| `docs/pet-assets.md` | Pet SVG asset contract |
| `docs/art-style-guide.md` | Art style rules |
| `docs/ui-style-guide.md` | UI control, label, and attention marker rules |

## How specs relate to code

- Feature specs in `.scratch/` describe **what** to build and **why**; each ticket that
  changes behaviour must name the spec section it changes and ship the spec update in
  the same commit (see `docs/agents/issue-tracker.md`).
- The domain spec documents under `docs/specs/` describe the **current design** of each
  domain area, consolidated from the living spec and all implemented feature specs.
- ADRs in `docs/adr/` record **architectural decisions** and their rationale.
- `docs/architecture.md` is the single source of truth for the overall architecture.
