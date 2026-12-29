# 04: ADR and documentation consistency for the dynamic Room layout

**What to build:** Record the architectural decisions for the dynamic center-relative Room layout and permanent interactable Room Items, resolve the ADR conflicts, and ensure the docs and main game spec consistently describe the final implementation (no stale fixed-300% / fixed-position / removable-room-item claims).

**Spec:** `.scratch/room-layout-revision/spec.md` — **Implementation Decisions** (**Spec delta and docs**), **Further Notes** (ADR conflict, terminology, existing assumptions).

**Blocked by:** 01, 02, 03 (start after implementation/tests are settled; docs from tickets 01/02 should already be mostly updated per spec delta rule).

**Status:** done

- [x] New superseding ADR documents the center-relative dynamic Room canvas, defined center-relative placements, dynamic Pet bounds/save migration, initial portrait framing, non-overlap contract, and permanent interactable Room Items; ADR-0004 is marked superseded/amended and ADR-0009's dynamic-canvas consequences noted; ADR-0012/0002/0006 references remain accurate.
- [x] `docs/layout-scheme.md` fully describes dynamic canvas, center-relative coordinates, placements, initial framing, non-overlap, background coverage, dynamic walkable bounds, and current layout numbers/examples; removes fixed 300%/fixed positions claims.
- [x] Main game spec (`.scratch/kitten-game-v1/spec.md`) is consistent across **Room**, **Configuration**, **Graphics and animation**, **Pet behavior**, **Persistence**, **Economy**, **Closet**, user stories, and testing decisions: no "multiple items may occupy same position", no fixed 300% room, no free removal of interactable Room Items; wearables still removable from Pets; save v5 migration documented.
- [x] `GLOSSARY.md` Room Item definition matches permanent interactable items and center-relative placement; `docs/art-style-guide.md` has no stale dimensions/position guidance.
- [x] Stale-claim grep check across docs/specs (for "300%", "multiple items may occupy", "remove a room item", "room-percentage", etc.) comes back clean or with intentional historical notes.
- [x] Ticket flipped to `done` with a short `## Comments` note in the same commit.

## Technical notes

- Work in `.worktrees/room-layout-revision` on `ticket/room-layout-revision`; never edit the main checkout. Read the complete feature spec and tickets 01–03 comments first; base docs on the actual final code/config values and tests.
- Follow `docs/agents/domain.md` / glossary vocabulary and existing ADR style; number the new ADR next after the latest existing one.
- Keep docs concise and factual; do not invent unimplemented behavior. This ticket is docs-only; no test run needed unless you touch code (don't).

## Comments

Docs-only implementation in the worktree on `ticket/room-layout-revision`. Added ADR-0015 covering the dynamic center-anchored Room canvas, center-relative placements, initial portrait framing, non-overlap contract, dynamic walkable bounds, center-relative Pet coordinates/save v5 migration, tiled background coverage, preserved drag panning, and permanent interactable Room Items. Marked ADR-0004 superseded by ADR-0015, amended ADR-0009 (dynamic canvas, pan range, walkable bounds; drag panning unchanged) and ADR-0012 (fallback placements moved to `DECORATION_PLACEMENTS`, center-relative placements), and kept ADR-0002/0006 accurate. Updated `docs/layout-scheme.md` with exact current placements, rendered widths, canvas extents, starter framing numbers, refresh lifecycle, and helper references; aligned `GLOSSARY.md`, `docs/pet-assets.md`, `docs/agents/adding-a-pet.md`, the main game spec (Solution, user stories 24/26/53/65, Room, Configuration, Pet behavior, Persistence, Testing Decisions), and cross-references in the older feature specs. Stale-claim grep is clean outside clearly historical notes/issue files (older tickets, the feature spec's before/problem wording, and amended ADR context). No code or tests changed.

Review follow-up: documentation now describes the collision-aware footprint resolver per viewport aspect, center-relative cqw offsets alongside pet-relative widths, resolved interaction spots/footprints, exact 390×844 starter `[-50, 50]` framing with Wardrobe `18.4375`, seamless 1200×600 background tiling contract, and the new **Hatch Center** glossary term. Generic “furniture” wording for Room Items was replaced with Room Item / placed object terms (keeping starter furniture / `placedFurniture` identifiers), the feature spec status is `implemented`, and stale “same scale”/“universally non-overlapping by tuned placement” claims were corrected.
