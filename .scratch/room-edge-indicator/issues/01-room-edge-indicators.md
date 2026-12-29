# 01: Room edge indicators

**What to build:** Add subtle decorative vertical trims at the left and right borders of
the `.room` pan layer so the player can see where the Room canvas ends. The indicators
live inside the panning layer, mark the true canvas edges, pan with the Room, and use
subtle room-palette styling per the art/UI style guides.

**Spec:** `.scratch/room-edge-indicator/spec.md` — **Problem Statement**, **Solution**,
**User Stories**, **Implementation Decisions**, **Testing Decisions**.

**Blocked by:** None.

**Status:** done

- [x] Decorative left and right edge indicators live inside the `.room` pan layer at the
  canvas left/right borders
- [x] Indicators span the full canvas height and pan with the Room
- [x] Subtle room-palette styling with inner edge line and plum shadow (no `#ff5c8a`
  attention highlight, no faces/stars/hearts)
- [x] Indicators are decorative (`aria-hidden`) and non-interactive (`pointer-events: none`)
- [x] E2E tests cover border placement on a one-viewport Room and panning to both ends
  of a wider Room
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass in
  the worktree
- [x] Specs/docs updated and ticket flipped to `done` in the same commit

## Comments

Implemented in `.worktrees/room-edge-indicator` on branch `ticket/room-edge-indicator`.
Added `.room-edge-indicator` elements (left/right) inside the `.room` pan layer in
`src/ui/room.ts` and styled them in `src/style.css` with mirrored pastel stripes, a
`#f06e93` inner line, and a soft inner plum shadow. Added two Playwright e2e tests: one
for border placement/accessibility on the starter Room and one for panning to both ends
of a wider Room. Updated `docs/specs/room-layout.md`, `docs/layout-scheme.md`,
`.scratch/kitten-game-v1/spec.md`, and `docs/specs/index.md`. Verified in the worktree:
`npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` all pass.

Review follow-up: added the `docs/architecture.md` Room edge indicators note required
when specs change, shared the stripe gradient direction via a `--stripe-direction` CSS
custom property, and hoisted the shared edge-indicator geometry helpers into the e2e
test file.
