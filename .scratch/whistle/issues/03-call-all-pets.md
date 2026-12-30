# 03: Call all pets from the Whistle chooser

**What to build:** Extend the **Whistle** chooser with a **Call all pets** button that calls every **Grown Pet** at once. Each **Grown Pet** is called independently using the existing **Pet Call** rule (tickets 01 and 02): a **Pet** already visible in the current viewport (including partially at an edge) stays put and walks straight to the horizontal centre of the viewport at its floor height; a wholly out-of-view **Pet** is auto-moved to just outside the nearer viewport edge, clamped to the walkable floor bounds, then walks into view. Each called **Pet** walks at normal wander speed, keeps its floor height, shows its normal walk cycle and facing, interrupts any active **Room Item** interaction without satisfying a **Desire** or completing a **Room Prompt**, resumes normal wandering on arrival, and is unaffected by the other calls. Starting to drag a called **Pet** cancels that **Pet**'s call only. The button is session-only, free, unlimited, no cooldown, and adds no save/config fields. Add focused Playwright e2e tests covering calling multiple pets at once, per-pet independence, out-of-view auto-move for each pet, arrival and resume, drag cancellation of a single called pet, and no side effects (Coins/Cookies/Desires/prompts unchanged, no save fields).

**Spec:** `.scratch/whistle/spec.md` — **Solution** (new "Call all pets" bullet), **User Stories** (new), **Implementation Decisions** (new *Call all pets* section), **Testing Decisions** (new cases), **Spec delta**: update `GLOSSARY.md`, `docs/specs/pet-lifecycle.md`, `docs/specs/room-layout.md`, `docs/architecture.md`, `docs/specs/index.md`, and `.scratch/kitten-game-v1/spec.md`.

**Blocked by:** 02 (Calling a Pet from outside the viewport with auto-move).

**Status:** ready-for-agent

## Comments
