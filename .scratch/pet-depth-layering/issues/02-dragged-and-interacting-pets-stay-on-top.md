# 02: Keep dragged and interacting Pets above objects

**What to build:** A Grown Pet stays above the Room's depth order while the player is picking it up and dragging it: it paints above every interactable object, stays visible and catchable, and the drag-over highlight on objects remains usable. When the Pet is dropped without starting an interaction, it settles into the normal floor depth order — behind an object when dropped behind that object's ground line, in front otherwise. When the Pet is playing with an object (napping on the sofa, bouncing on the trampoline, riding the swing), it paints above the object it is interacting with regardless of its ground line, while other Pets and objects still sort by depth relative to the interacting Pet and that object. Other Pets and objects remain sorted by depth, and existing drag/drop and interaction behavior does not regress.

**Spec:** `.scratch/pet-depth-layering/spec.md` — **Implementation Decisions** (Interacting Pets stay on top of their object; Dragged Pets stay on top of everything; One shared depth order; Update lifecycle; Docs and spec delta), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Pet behavior**, **Room**; and the "Depth layering" section in `docs/layout-scheme.md`.

**Blocked by:** 01 (Draw interactable objects over pets by floor depth).

**Status:** ready-for-agent

- [ ] While a Pet is dragged (pointer/touch or HTML5 drag fallback), it paints above every interactable object and remains visible at overlapping points
- [ ] The drag-over highlight on a hovered interactable still appears and clears correctly while dragging with the new depth order
- [ ] Dropping a Pet on the floor without starting an interaction returns it to normal depth order: behind an object when its ground line is behind the object's, in front when closer
- [ ] Dropping a Pet on an interactable object that starts a play interaction paints the Pet above that object
- [ ] While interacting with an object (nap, bounce, swing), that Pet paints above its object at overlapping points regardless of its ground line, while other Pets and objects keep sorting by depth relative to both
- [ ] When the interaction ends and the Pet walks back onto the floor, it rejoins depth order and emerges from behind the object as it moves in front
- [ ] Dragged and interacting exceptions are cleared on drop/interaction end and do not leak to other Pets or survive a Room re-render
- [ ] Playwright e2e tests assert these behaviors through observable paint order (browser hit-testing) rather than z-index/class/DOM-order assertions
- [ ] `.scratch/kitten-game-v1/spec.md` and `docs/layout-scheme.md` are updated in the same commit (spec delta + Depth layering exceptions)
- [ ] Typecheck, unit tests, build, and e2e tests pass
