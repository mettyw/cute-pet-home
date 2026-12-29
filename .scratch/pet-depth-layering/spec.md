# Spec: Pets move behind interactable room objects

**Status:** implemented

> Every ticket that changes behaviour must name the spec section it changes and ship the
> spec update in the same commit (see `docs/agents/issue-tracker.md`).

## Problem Statement

A Grown Pet wandering around the Room currently always paints on top of every placed
object. The Pet appears to walk straight over the sofa, trampoline, swing, and Wardrobe
instead of around and behind them, which makes the Room feel flat and breaks the sense
of depth. When a Pet moves to the back of the floor it should disappear behind the
objects in front of it and come back into view when it walks forward again.

## Solution

Interactable placed objects join the same vertical depth order as Grown Pets. When a
Pet's ground/feet line is further back than an object's ground-contact line, the object
draws over the Pet; when the Pet is closer to the viewer, the Pet draws over the object.
The layering flips smoothly as the Pet crosses the object's floor line, so Pets can pass
behind the Wardrobe, sofa, trampoline, and swing and emerge in front of them again.

A Pet that the player is dragging stays visible above all room objects and other Pets, and a Pet that
is playing with an object (napping on the sofa, bouncing on the trampoline, riding the
swing) stays visible above the object it is interacting with. Non-interactable
decorations such as the rug and window stay beneath Pets, and existing Pet-versus-Pet
ordering and fixed UI stacking are unchanged.

## User Stories

1. As a player, I want a Grown Pet to walk behind an interactable object when it is farther back in the Room, so that the Room feels like a real space with depth.
2. As a player, I want a Grown Pet to walk in front of an interactable object when it is closer to me, so that the Pet naturally overlaps objects as it moves.
3. As a player, I want the paint order to flip smoothly as a Pet crosses an object's floor line, so that the Pet does not pop or flicker.
4. As a player, I want my Pet to pass behind the Wardrobe, so that the tall wardrobe convincingly hides it while it is at the back of the floor.
5. As a player, I want my Pet to pass behind the sofa, trampoline, and swing when it is behind their ground line, so that every interactable Room Item shares the same depth behavior.
6. As a player, I want my Pet to emerge in front of the sofa, trampoline, and swing when it walks closer to me, so that it is not permanently hidden.
7. As a player, I want a Pet behind an open object like the swing to be visible through the object's transparent gaps, so that the occlusion looks natural.
8. As a player, I want my Pet to remain drawn above the sofa while napping on it, so that the nap animation stays visible.
9. As a player, I want my Pet to remain drawn above the trampoline while bouncing on it, so that the bounce animation stays visible.
10. As a player, I want my Pet to remain drawn above the swing while riding it, so that the swing animation stays visible.
11. As a player, I want a Pet I am picking up and dragging to stay above all room objects and other Pets, so that I can always see where it is and where I will drop it.
12. As a player, I want the drag-over highlight on an interactable object to remain visible while I drag a Pet over it, so that I still know the object is interactive.
13. As a player, I want a Pet dropped on the floor behind an object to settle behind it, so that the depth order is consistent after dropping.
14. As a player, I want the Pet's equipped accessories (sunglasses, hat, scarf, shoes) to move behind an object together with the Pet, so that they stay part of the Pet.
15. As a player, I want the Pet's attached desire bubbles, hearts, and eating visuals to follow the Pet's layering, so that no part floats incorrectly over an object covering the Pet.
16. As a player, I want the rug to stay beneath the Pet and other objects, so that floor decoration never covers anyone.
17. As a player, I want the window to stay beneath the Pet, so that a wall decoration never appears in front of floor characters.
18. As a player, I want multiple Pets to keep standing in front of one another according to their position, so that existing Pet sorting still works.
19. As a player, I want an interactable object to sort correctly between two Pets on opposite sides of it, so that one Pet is behind and the other is in front at the same time.
20. As a player, I want overlapping interactable objects to stack consistently with the same floor-depth rule, so that items sharing a spot do not flicker or reverse unexpectedly.
21. As a player, I want the HUD, action buttons, prompt cards, snack box, and bottle to stay above every room object and Pet, so that controls are never hidden.
22. As a player, I want both the phone layout and the desktop layout to respect the depth order, so that the Room looks right on any screen.
23. As a player, I want resizing or rotating my device to keep the depth order correct, so that layering does not break after a layout change.
24. As a player, I want horizontal Room panning to be unaffected, so that I can still move across the wide Room while objects and Pets occlude correctly.
25. As a player, I want tapping, dragging, and dropping Pets and objects to continue working as before, so that interactions do not regress.
26. As a player, I want a Pet behind an object to still be reachable on its visible part, so that I can interact with it while it is partially hidden.
27. As a player, I want a Pet that leaves an interaction and walks back onto the floor to rejoin the depth order gradually, so that it visibly emerges from behind the object.
28. As a developer, I want any current or future catalog object with an interaction to participate in depth sorting automatically, so that new interactable Room Items need no depth-specific code.
29. As a developer, I want non-interactable objects excluded by the same rule, so that decorations never unexpectedly occlude Pets.
30. As a developer, I want depth derived from rendered ground-contact geometry rather than object centers, so that tall objects like the Wardrobe occlude correctly.
31. As a developer, I want no new config fields or save fields, so that this feature is purely presentational and existing saves load unchanged.
32. As a developer, I want the existing Pet ordering and Room stacking context to remain intact, so that fixed UI and Room panning do not regress.
33. As a developer, I want the depth order updated while Pets move and after layout changes, so that paint order never lags behind position.
34. As a developer, I want the depth rules documented in the layout scheme and main game spec, so that future assets and UI changes preserve the contract.
35. As a developer, I want the main game spec updated in the same commit as each behaviour-changing ticket, so that the living spec stays true.
36. As a game artist, I want an object's rendered ground-contact area (its shadow/footprint) to be the depth reference, so that the artwork and layering agree.
37. As a player, I want no changes to object sizes, positions, animations, interaction spots, or walk speed, so that the update only improves depth perception.

## Implementation Decisions

- **Scope of interactable objects.** The rule applies to every placed catalog object that has an interaction capability — the sofa, trampoline, and swing Room Items, and the Wardrobe fixture — identified through the catalog/config interaction field rather than hardcoded ids. Any future interactable Room Item therefore participates automatically. Non-interactable placed decorations (rug, window) are excluded and continue to paint beneath Pets.
- **One shared depth order.** Grown Pets and interactable placed objects share a single vertical depth order inside the panning Room layer. Elements whose ground-contact line is lower on screen (closer to the viewer) paint in front of elements whose ground-contact line is higher on screen (further back). The existing Pet-versus-Pet ordering by vertical position is preserved and unified with the object ordering; the same order also resolves depth ordering between any two interactable objects (current placements are non-overlapping per ADR-0015).
- **Ground-contact depth key.** Depth is derived from each element's rendered ground-contact line, not from its center point:
  - A Pet's depth line is its feet/ground point near the bottom of its rendered sprite box.
  - An interactable object's depth line is its footprint/ground-contact near the bottom of its rendered art (its ground shadow/base).
  The values are computed from rendered layout geometry (position plus rendered height), so they respect viewport size and aspect ratio, keep working across phone and desktop layouts, and need no per-item depth tuning or new config fields. On an exact tie, the Pet paints in front for a deterministic result.
- **Interacting Pets stay on top of their object.** While a Pet is playing with an interactable object (nap on the sofa, bounce on the trampoline, ride on the swing), that Pet paints above the object it is interacting with regardless of its position, because interaction spots sit inside or above the object. Other Pets and objects still sort relative to the interacting Pet and the object by depth.
- **Dragged Pets stay on top of everything.** While a Pet is picked up and dragged, it paints above all interactable objects and above every other Pet so it stays visible and catchable and the drag-over highlight and drop targeting stay usable. On drop, normal depth ordering resumes, or the interaction exception applies if the drop starts a play interaction.
- **Whole Pet wrapper shares one depth.** The sprite, equipped Accessory overlays, and attached visuals (desire bubble, hearts, munching cookie and crumbs) are all part of the same Pet element, so they are covered together when the Pet is behind an object and stay together when the Pet is in front.
- **Extend the existing stacking mechanism.** Use the Room layer's existing position-based stacking to add interactable objects to the depth order; do not restructure the Room's DOM layers, roles, labels, or introduce a stacking context that changes fixed UI layering. All Room depth values stay inside the panning room layer, which remains below the fixed viewport UI (HUD, action buttons, prompt cards, snack box, bottle).
- **Update lifecycle.** Depth order is updated as Pets move (including during drags and interactions), when the Room re-renders after placement/removal, and when the viewport resizes or the layout otherwise changes, so ordering never lags behind position and survives orientation changes.
- **No game-state changes (original scope; amended by ticket 03).** The engine, save format, config shape, i18n, interaction spots, animation timings, drag-over highlight styling, collision/walk bounds, and drag/drop logic are untouched. Pets pass freely through and behind objects except for ticket 03's walking bottom-border barrier (see Further Notes); there is no other collision or pathfinding.
- **Docs and spec delta.** Update the main game spec's **Room**, **Pet behavior**, and **Graphics and animation** sections, and add a "Depth layering" section to the layout and constraint scheme documenting the ground-contact lines, object participation rule, Pet interaction and drag exceptions, and non-interactable exclusions. Each behaviour-changing ticket names and updates the affected spec sections in the same commit.

## Testing Decisions

- **Good tests assert observable paint order, not implementation details.** Tests should place a Pet and an interactable object at known overlapping positions and prove which element the browser actually paints on top using real hit-testing in the browser, such as `document.elementFromPoint` or `document.elementsFromPoint` at an overlap point. Tests must not assert numeric z-index values, CSS class names, or DOM ordering, so the implementation can change without breaking tests while regressions are still caught.
- **Single seam: the existing Playwright e2e suite.** This feature is purely presentational and tied to rendered layout and browser stacking, so the highest and only test seam is the browser-level e2e suite, using the existing save-seeding helper, drag helpers, and room geometry measurements. No new unit-test seam is added.
- **Behaviours to cover at that seam:**
  - A Pet positioned behind the Wardrobe (and behind each of the sofa, trampoline, and swing, with sofa-behind covered on a short/landscape viewport where it is reachable) is painted beneath the object at an overlap point.
  - A Pet positioned closer to the viewer, in front of an object's ground line, is painted above that object at an overlap point.
  - Moving the Pet across an object's ground line flips the paint order (above vs. below) as expected.
  - While interacting with an object (nap, bounce, swing ride), the Pet is painted above the object it is interacting with.
  - While dragging a Pet over or behind an interactable object, the Pet is painted above the object and the drag-over highlight remains active; after dropping behind the object without interacting, the Pet settles behind it.
  - A Pet on the rug is never covered by the rug.
  - Pet-versus-Pet depth ordering is preserved, and an interactable object sorts between two Pets positioned on opposite sides of it.
  - Fixed UI such as the snack box and action buttons stays above all objects and Pets, and the existing panning tests stay green.
  - The behind/front assertions hold at both a phone-sized viewport and the default desktop viewport wherever the layout makes that state reachable, proving the geometry-based depth key handles different aspect ratios. The sofa's ground line sits behind the walkable floor band on tall phone and desktop viewports, so its behind case is structurally unreachable there and is covered on a short landscape viewport instead.
- **Prior art:** the existing cookie-jar paint-order e2e test that uses `document.elementFromPoint`, the existing walking/interaction/drag e2e tests and save-seeding helper, and the existing interactable sizing/layout e2e test that measures room geometry via bounding boxes.

## Out of Scope

- Changing the positions, sizes, aspect ratios, or artwork of Pets, Room Items, the Wardrobe, or decorations.
- Collision detection, pathfinding, or preventing Pets from walking through or behind objects (superseded for walking across an interactable object's bottom border within its horizontal footprint by ticket 03; the Pet routes around a reachable side instead).
- Depth ordering for the egg, Hatchling, non-interactable decorations (rug, window), minigame scenes, the Closet stage, or viewport-fixed UI elements.
- Changing interaction spots, interaction animations, drag-over highlight behavior, drop targets, tap reactions, or movement speed.
- Engine rules, save format, config shape, localization, or debug menu behavior.
- True 2.5D perspective scaling, dynamic shadows, or lighting based on depth.
- Per-item manual depth configuration or an in-game editor for layering.

## Further Notes

- This builds on the existing Pet-versus-Pet depth ordering, ADR-0015 (dynamic center-relative Room layout, superseding ADR-0004's fixed-canvas horizontal coordinates), ADR-0012 (room items sized from the Pet), ADR-0003 (layered SVG assets), and ADR-0009 (touch-drag room panning).
- The main game spec's **Room** and **Pet behavior** sections are the living contract for this behaviour; the layout and constraint scheme should document the ground-contact depth rule for future art and UI work.
- The Room canvas can be wider than the viewport (dynamic width, ADR-0015) and is panned by translation; depth ordering must remain unaffected by the pan offset and must stay inside the room layer's stacking context.
- Viewport coverage follows rendered geometry, not hardcoded per-item cases: on tall phone and desktop viewports every interactable except the sofa can be both behind and in front of a Pet; the sofa's behind case is only reachable on a short/landscape viewport because its ground line sits behind the walkable floor band. Tests cover phone and desktop for all reachable behind/front states and a short landscape viewport for the sofa-behind state, while the ground-line rule itself stays generic across objects and viewports.
- Growth-stage elements (egg, Hatchling, and their in-room prompt bubbles) are not depth-ordered; they paint in a uniform growth layer above all floor-depth participants so interactable objects cannot hide them, and a dragged Pet is lifted above that layer.
- Follow-up ticket 03: wandering Pets no longer vertically cross an interactable object's bottom border while over its rendered footprint; they route around a reachable edge and stop on their current side otherwise. See `docs/specs/room-layout.md` **Item bottom-border barriers**.
