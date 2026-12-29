# 58: Consolidate agent-facing documentation into shared docs

**What to build:** Reorganize the repo's agent-facing documentation so shared contracts live in dedicated docs instead of being scattered across AGENTS.md, individual skill files, ADRs, and layout docs. This is a documentation-only refactor — no game code or behavior changes.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Create `docs/pet-assets.md` with the pet sprite/outfit/egg/hatchling contract (moved from `docs/layout-scheme.md`)
- [x] Create `docs/ui-style-guide.md` with UI shadows, pressed state, bubbles, and highlight color (moved from `docs/art-style-guide.md`)
- [x] Create `docs/agents/wayfinder-tracker.md` with wayfinder map/ticket operations (moved from `docs/agents/issue-tracker.md`)
- [x] Create `.agents/skills/code-review/SMELLS.md` with the Fowler smell baseline (moved from `code-review/SKILL.md`)
- [x] Condense `AGENTS.md` into a compact list of agent skills with cross-references
- [x] Shorten/standardize all `.agents/skills/*/SKILL.md` description fields
- [x] Update ADRs (0003, 0004, 0009, 0010, 0011) to reference `docs/pet-assets.md` and generalize "kitten" → "each pet"
- [x] Condense `docs/art-style-guide.md` (remove UI styling and pet asset constraint sections)
- [x] Condense `docs/layout-scheme.md` (remove pet sprite/outfit/egg/hatchling constraint sections)
- [x] Condense `docs/agents/adding-a-pet.md`, `domain.md`, `issue-tracker.md`, `triage-labels.md`
- [x] Update `playwright.config.ts` (fullyParallel, dot reporter, stdout ignore)
- [x] Remove 4 skills from `skills-lock.json` and delete their folders: `git-guardrails-claude-code`, `migrate-to-shoehorn`, `perfect-docs`, `scaffold-exercises`
- [x] Update `.scratch/kitten-game-v1/spec.md` to reference `docs/pet-assets.md` and generalize kitten → pet wording
- [x] Mark `.scratch/multi-pet-prep/spec.md` status as `implemented`
- [x] Build and existing test suite pass with no regressions

**Spec delta:** `.scratch/kitten-game-v1/spec.md` — **Graphics and animation** (pet sprites follow `docs/pet-assets.md`), **Room** (pointer-drag panning with mouse/touch/pen), and general kitten → pet wording.

## Comments

All changes are already present in the working tree as uncommitted modifications. This ticket captures them so they can be reviewed, committed, and the working tree cleaned.

- Implemented in `b7858c4` and merged into `main` in `6064b37`; merge conflicts with tickets 51/52 in `spec.md` and `docs/layout-scheme.md` resolved by keeping both sides. Validation: 252 unit tests, production build, and 59 e2e tests passed.
