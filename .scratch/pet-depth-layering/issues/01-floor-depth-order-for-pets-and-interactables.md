# 01: Draw interactable objects over pets by floor depth

**What to build:** When a Grown Pet walks around the Room, every placed interactable object — the Wardrobe fixture and the sofa, trampoline, and swing Room Items — joins the same vertical depth order as Pets, based on each element's rendered ground-contact line. A Pet whose ground-contact line is farther back than an object's paints beneath that object; a Pet closer to the viewer paints above it. As a Pet crosses an object's ground line while walking, the paint order flips. Depth order stays correct as Pets move, after Room re-renders after placement/removal, and when the viewport resizes or the device rotates. Non-interactable decorations (rug, window) stay beneath Pets, Pet-versus-Pet ordering and all fixed viewport UI stacking stay unchanged, and horizontal Room panning is unaffected.

**Spec:** `.scratch/pet-depth-layering/spec.md` — **Implementation Decisions** (Scope of interactable objects; One shared depth order; Ground-contact depth key; Whole Pet wrapper shares one depth; Extend the existing stacking mechanism; Update lifecycle; No game-state changes; Docs and spec delta), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Room**, **Pet behavior**, **Graphics and animation**; and a new "Depth layering" section in `docs/layout-scheme.md`.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Every placed catalog object with an interaction (Wardrobe, sofa, trampoline, swing) participates in the Room's vertical depth order automatically through its catalog interaction, with no hardcoded item ids and no new config fields
- [x] A Grown Pet positioned behind an interactable object's rendered ground-contact line paints beneath that object at an overlapping point
- [x] A Grown Pet positioned closer to the viewer than an interactable object's ground-contact line paints above that object at an overlapping point
- [x] Walking a Pet across an object's ground line flips the paint order between behind and in front
- [x] Non-interactable decorations (rug, window) remain beneath Pets, and the egg, Hatchling, and existing Pet-versus-Pet ordering are not given new depth behavior
- [x] The Pet's whole wrapper — sprite, equipped accessories, and attached visuals — paints as one unit relative to objects
- [x] Depth order is applied after Room renders and on viewport resize/orientation changes, and horizontal panning does not disturb it
- [x] Fixed viewport UI (snack box, bottle, prompt cards, action buttons) stays above all Room content, and existing interactions, drag/drop, and panning tests stay green
- [x] Playwright e2e tests assert observable paint order through browser hit-testing (e.g. `elementFromPoint`/`elementsFromPoint`) at overlapping points rather than asserting z-index values, classes, or DOM order, across desktop and phone-sized viewports
- [x] `.scratch/kitten-game-v1/spec.md` and `docs/layout-scheme.md` are updated in the same commit (spec delta + Depth layering section)
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implemented floor-depth paint ordering for Grown Pets and interactable placed objects. `src/ui/room-depth.ts` computes a shared depth line from each element's rendered ground-contact geometry (the bottom of the center-anchored layout box via `offsetTop`/`offsetHeight`, so CSS animations do not make the line flicker) and orders elements by lower-on-screen-wins, with Pets in front on ties because placed furniture renders before Pets in the Room DOM. Depth is refreshed every frame as Pets move, after every Room render, on `resize`/`orientationchange`, and through a `ResizeObserver` on `#room`. `renderRoom` marks placed catalog objects as depth participants from `catalogEntry.interaction` (no hardcoded ids or new config fields); non-interactable decorations (rug, window) and the egg/Hatchling keep their default stacking, and the whole `.pet-wrap` (sprite, accessories, desire bubbles, hearts, eating visuals) shares one depth.

Spec sections updated in the same commit: `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions — Room**, **Pet behavior**, **Graphics and animation**; `docs/layout-scheme.md` — new **Depth layering** section (ground-contact lines, interaction-derived participation, exclusions, updates, viewport geometry note).

E2E coverage in `test/e2e/game.spec.ts` asserts observable paint order via `document.elementFromPoint` at overlapping points (never z-index values, classes, or DOM order): every interactable behind/front on phone and desktop viewports, sofa front on both plus behind on a short landscape viewport, walking across a ground line, automatic catalog-interaction participation and non-interactable catalog exclusion with synthetic catalog items, rug/window exclusions, the whole Pet wrapper with equipped accessory and desire bubble, Pet-versus-Pet ordering, Room re-render plus horizontal panning and viewport resize/orientation ordering flips, and fixed viewport UI (snack box, bottle, prompt cards, action buttons) above Room content. Also aligned the pre-existing `test/pet-asset.test.ts` munching-cookie assertion with the ADR-0012 `--pet-size` custom property so the baseline unit suite is green. Drag and interaction exceptions remain ticket 02.
