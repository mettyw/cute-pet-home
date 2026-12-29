# 58: Consolidate agent-facing documentation into shared docs

**What to build:** Reorganize the repo's agent-facing documentation so shared contracts live in dedicated docs instead of being scattered across AGENTS.md, individual skill files, ADRs, and layout docs. This is a documentation-only refactor — no game code or behavior changes.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Create `docs/pet-assets.md` with the pet sprite/outfit/egg/hatchling contract (moved from `docs/layout-scheme.md`)
- [ ] Create `docs/ui-style-guide.md` with UI shadows, pressed state, bubbles, and highlight color (moved from `docs/art-style-guide.md`)
- [ ] Create `docs/agents/wayfinder-tracker.md` with wayfinder map/ticket operations (moved from `docs/agents/issue-tracker.md`)
- [ ] Create `.agents/skills/code-review/SMELLS.md` with the Fowler smell baseline (moved from `code-review/SKILL.md`)
- [ ] Condense `AGENTS.md` into a compact list of agent skills with cross-references
- [ ] Shorten/standardize all `.agents/skills/*/SKILL.md` description fields
- [ ] Update ADRs (0003, 0004, 0009, 0010, 0011) to reference `docs/pet-assets.md` and generalize "kitten" → "each pet"
- [ ] Condense `docs/art-style-guide.md` (remove UI styling and pet asset constraint sections)
- [ ] Condense `docs/layout-scheme.md` (remove pet sprite/outfit/egg/hatchling constraint sections)
- [ ] Condense `docs/agents/adding-a-pet.md`, `domain.md`, `issue-tracker.md`, `triage-labels.md`
- [ ] Update `playwright.config.ts` (fullyParallel, dot reporter, stdout ignore)
- [ ] Remove 4 skills from `skills-lock.json` and delete their folders: `git-guardrails-claude-code`, `migrate-to-shoehorn`, `perfect-docs`, `scaffold-exercises`
- [ ] Update `.scratch/kitten-game-v1/spec.md` to reference `docs/pet-assets.md` and generalize kitten → pet wording
- [ ] Mark `.scratch/multi-pet-prep/spec.md` status as `implemented`
- [ ] Build and existing test suite pass with no regressions

**Spec delta:** `.scratch/kitten-game-v1/spec.md` — **Graphics and animation** (pet sprites follow `docs/pet-assets.md`), **Room** (pointer-drag panning with mouse/touch/pen), and general kitten → pet wording.

## Comments

All changes are already present in the working tree as uncommitted modifications. This ticket captures them so they can be reviewed, committed, and the working tree cleaned.