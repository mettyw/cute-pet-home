# 02: Calling a Pet from outside the viewport with auto-move

**What to build:** Extend the **Pet Call** so a chosen **Grown Pet** that is wholly
outside the current **Room** viewport is immediately auto-moved to just outside the
nearer horizontal viewport edge — its centre placed half a **Pet** width plus a small
named edge margin beyond the edge, at its current floor height, clamped into the current
walkable floor bounds — and then walks into view toward the horizontal centre of the
current viewport. A **Pet** already visible (including partially visible at a viewport
edge) is never auto-moved. Map the visible horizontal span from the current dynamic
**Room** layout and pan using the existing center-relative coordinate helpers (1 cqw = 1%
of the **Room** view width; visible span 100 cqw wide). The called **Pet** must be visible
in the viewport within 1 second of pressing its chooser picture, measured from the click,
on phone and desktop sizes with the shipped config, even when it started far across a
wide **Room**. It enters from the nearer side (left edge for a **Pet** on the left, right
edge for one on the right), walks to the viewport centre at its floor height, and resumes
wandering on arrival; at a **Room** edge with no space outside the viewport the
auto-move clamps to the nearest valid walkable position. Add focused Playwright e2e tests
for both sides, a panned wide **Room**, the canvas-edge clamped case, the 1-second
visibility budget, and enter-from-the-correct-side behavior. Keep the call session-only
with no save/config changes or new save fields. **Out of scope:** anything already
delivered by ticket 01 except the changes required by this outside-viewport behavior.

**Spec:** `.scratch/whistle/spec.md` — **Solution** (auto-move bullet), **User Stories**
(20–23, 37, 40–43, 49–51), **Implementation Decisions** (*Pet Call rule*: visible
viewport span, visible in the viewport, auto-move when out of view, call target,
1-second visibility guarantee, walking, arrival and resume), **Testing Decisions**
(far-outside call cases), **Further Notes**. Spec delta in
`.scratch/kitten-game-v1/spec.md` and domain docs: update the **Pet Call** / **Call**
wording in `docs/specs/pet-lifecycle.md`, `docs/specs/room-layout.md`, and
`docs/architecture.md` to include the auto-move and 1-second visibility guarantee.

**Blocked by:** 01 (Whistle control, Pet chooser, and calling a visible Pet).

**Status:** done

- [x] The visible horizontal viewport span is mapped into center-relative cqw from the
      current dynamic layout and pan; a **Pet** is treated as visible when its rendered
      sprite box overlaps that span.
- [x] A wholly out-of-view **Pet** is auto-moved to just outside the nearer viewport edge
      (half a **Pet** width plus the named edge margin, at its current floor height,
      clamped to walkable bounds) before walking to the viewport centre; a partially
      visible **Pet** is not moved.
- [x] The called **Pet** is visible in the viewport within 1 second of pressing its
      chooser picture on phone and desktop sizes with the shipped wander speed, measured
      from the click, and enters from the nearer side.
- [x] The call target stays the horizontal centre of the viewport at call time and keeps
      the **Pet**'s floor height; on arrival the **Pet** resumes normal random wandering.
- [x] At a **Room** edge with no space outside the viewport, the auto-move clamps to the
      nearest valid walkable position and the **Pet** still walks into the viewport and
      reaches its centre.
- [x] Focused Playwright e2e tests cover a **Pet** outside the left and right sides of a
      panned wide **Room**, the 1-second visibility budget, entry from the correct side,
      the clamped canvas-edge case, and resumption of wandering; existing ticket-01 e2e
      tests stay green.
- [x] Domain docs and the main game spec sections named in **Spec delta** are updated in
      the same commit; no save/config/version/ADR changes are introduced.
- [x] The ticket file's `Status:` flips to `done` with an implementation note under
      `## Comments` in the same commit, and `npm run test:all` passes.

## Comments

Implemented auto-move for out-of-view Pet Calls on `ticket/whistle-02`: extended the pure `planPetCall` helper in `src/engine/pet.ts` to map the visible 100-cqw viewport span from the current dynamic layout and pan, treat a Pet as visible when its rendered sprite box overlaps that span, and return an auto-move start position for a wholly out-of-view Pet — half a Pet width plus the named `CALL_EDGE_MARGIN_CQW` (1 cqw) beyond the nearer horizontal viewport edge, at its current floor height, clamped into the walkable floor bounds — alongside the fixed viewport-centre target. `callPet` in `src/main.ts` applies the auto-move before the existing wandering movement walks the Pet to the target; already visible (including partially visible) Pets stay put, and no save/config/version/ADR changes were introduced. Added phone/desktop Playwright e2e coverage in `test/e2e/game.spec.ts` for Pets wholly left and right of a panned wide Room (shipped-speed click-to-visible budget under 1 second, nearer-edge entry and facing, approach to viewport centre at floor height, resumption of wandering) and the clamped canvas-edge cases on both sides; existing ticket-01 e2e tests stay green. Updated `GLOSSARY.md`, `docs/specs/pet-lifecycle.md`, `docs/specs/room-layout.md`, `docs/architecture.md`, and `.scratch/kitten-game-v1/spec.md` with the auto-move and 1-second visibility guarantee.
