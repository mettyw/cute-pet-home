## Agent skills

### Issue tracker

Issues and specs are tracked as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

**Spec delta rule:** every ticket that changes behaviour must name the spec section it changes and ship the spec update in the same commit as the implementation. Flip the ticket's `Status:` to `done` and append an implementation note under `## Comments` in the same commit.

### Triage labels

Triage uses the default five-role label vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

The repository uses a single-context layout: `GLOSSARY.md` at the root and `docs/adr/` for architecture decisions. See `docs/agents/domain.md`.

### Art style guide

All SVG assets under `public/assets/` must follow `docs/art-style-guide.md` (palette, detail level per asset class, required class names). Read it before creating or revising any asset.

### Adding a pet

When adding another **Pet** (new pet definition, sprite, hatchling, egg, or pet selection), follow `docs/agents/adding-a-pet.md` for the required todos and guidelines.
