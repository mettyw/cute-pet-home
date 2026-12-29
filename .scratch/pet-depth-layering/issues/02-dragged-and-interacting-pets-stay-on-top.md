# 02: Keep dragged and interacting Pets above objects

**What to build:** A Grown Pet stays above the Room's depth order while the player is picking it up and dragging it: it paints above every interactable object, stays visible and catchable, and the drag-over highlight on objects remains usable. When the Pet is dropped without starting an interaction, it settles into the normal floor depth order — behind an object when dropped behind that object's ground line, in front otherwise. When the Pet is playing with an object (napping on the sofa, bouncing on the trampoline, riding the swing), it paints above the object it is interacting with regardless of its ground line, while other Pets and objects still sort by depth relative to the interacting Pet and that object. Other Pets and objects remain sorted by depth, and existing drag/drop and interaction behavior does not regress.

**Spec:** `.scratch/pet-depth-layering/spec.md` — **Implementation Decisions** (Interacting Pets stay on top of their object; Dragged Pets stay on top of everything; One shared depth order; Update lifecycle; Docs and spec delta), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Pet behavior**, **Room**; and the "Depth layering" section in `docs/layout-scheme.md`.

**Blocked by:** 01 (Draw interactable objects over pets by floor depth).

**Status:** done

- [x] While a Pet is dragged (pointer/touch or HTML5 drag fallback), it paints above every interactable object and remains visible at overlapping points
- [x] The drag-over highlight on a hovered interactable still appears and clears correctly while dragging with the new depth order
- [x] Dropping a Pet on the floor without starting an interaction returns it to normal depth order: behind an object when its ground line is behind the object's, in front when closer
- [x] Dropping a Pet on an interactable object that starts a play interaction paints the Pet above that object
- [x] While interacting with an object (nap, bounce, swing), that Pet paints above its object at overlapping points regardless of its ground line, while other Pets and objects keep sorting by depth relative to both
- [x] When the interaction ends and the Pet walks back onto the floor, it rejoins depth order and emerges from behind the object as it moves in front
- [x] Dragged and interacting exceptions are re-derived from live drag/interaction state across Room re-renders and clear on drop, drag cancel, or interaction end without leaking to other Pets
- [x] Playwright e2e tests assert these behaviors through observable paint order (browser hit-testing) rather than z-index/class/DOM-order assertions
- [x] `.scratch/kitten-game-v1/spec.md` and `docs/layout-scheme.md` are updated in the same commit (spec delta + Depth layering exceptions)
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implemented the dragged and interacting depth exceptions on top of the ticket 01 floor-depth order. `src/ui/room-depth.ts` receives the currently dragged Pet id explicitly from its host on every depth refresh, lifts that Pet above every other participant, and lifts an interacting Pet to at least its interacting object's ground-contact depth while other Pets and objects keep their own ground-contact order. `src/ui/pet-drag.ts` reports drag state changes on pointer/HTML5 drag start, drop end, and HTML5 `dragend` cancel (listening on the drag source so a cancel still cleans up after a mid-drag Room re-render detaches it); `src/main.ts` refreshes depth with the live dragged Pet id after renders, while Pets move or drag, when item art loads, on Room container layout size changes (`ResizeObserver`), and on drag state changes.

Playwright e2e coverage in `test/e2e/game.spec.ts` asserts observable paint order via `document.elementFromPoint` at overlap points: pointer-dragging behind every interactable (Wardrobe, trampoline, swing, and sofa on a short landscape viewport), HTML5 drag fallback and cancel (including cancel after a mid-drag Room re-render, verifying paint order returns and panning is not stuck), drag-over highlight appear/clear via computed box-shadow while the dragged Pet stays above, floor drops settling behind/front by ground line (including mid-drag re-render), drops onto sofa/trampoline/swing starting play interactions above the object, other Pets and objects sorting relative to an interacting Pet, exception non-leakage to other Pets, and interaction end/re-render clearing plus the walk-out transition from behind to in front.

Spec sections updated in the same commit: `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions — Room** and **Pet behavior**; `docs/layout-scheme.md` — **Depth layering** (intro, new **Drag and interaction exceptions**, and **Depth updates**).
