## Agent skills

- **Issues/specs**: local markdown under `.scratch/<feature>/`; follow `docs/agents/issue-tracker.md` (including the spec delta rule).
- **Worktrees**: implement code changes in a git worktree at `.worktrees/<name>` on a new `ticket/<slug>` branch based on the current branch — never edit code directly in the main checkout unless the user explicitly asks. Symlink the root `node_modules` into the worktree when needed, and remove the worktree after merging. Ticket/spec-only edits may stay in the main checkout.
- **Triage labels**: use the labels in `docs/agents/triage-labels.md`.
- **Domain docs**: read `GLOSSARY.md` before changing domain vocabulary, `docs/architecture.md` for the unified architecture, `docs/specs/` for domain design documents, and relevant `docs/adr/` ADRs before changing behaviour.
- **Checks**: fast loops with `npm test -- <file>` and `npm run test:e2e -- -g "<pattern>"`; run `npm run test:all` before finishing.
- **SVG assets**: read `docs/art-style-guide.md` before creating or revising any asset under `public/assets/`.
- **UI style**: read `docs/ui-style-guide.md` before changing buttons, labels, or attention markers.
- **Adding a Pet**: follow `docs/agents/adding-a-pet.md`.
