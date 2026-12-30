# Spec: Dynamic Room layout with center-derived item placements

**Status:** implemented (amended by ADR-0018: hatch-anchor clearance, revised Wardrobe/sofa placements, and paired opening framing; see `docs/specs/room-layout.md` and `docs/adr/0018-hatch-anchor-clearance-and-opening-framing.md`)

> Every ticket that changes behaviour must name the spec section it changes and ship the
> spec update in the same commit (see `docs/agents/issue-tracker.md`). This feature
> revises the **Room**, **Configuration**, **Pet behavior**, **Graphics and animation**,
> and **Persistence** sections of the main game spec.

## Problem Statement

The Room is currently a fixed canvas three times the viewport width. On a portrait
phone it opens centered on the middle third of that canvas: the rug (carpet) is mostly
off-screen to the left and the Wardrobe is off-screen to the right. The scrollable Room
is always the same width, whether the player only has the starter rug and Wardrobe or
has bought every Room Item, so early play has large empty scrolling areas and late play
has no room to grow.

Room Items are positioned with fixed absolute room percentages that were tuned for that
one fixed canvas, and the main game spec even allows multiple items to occupy the same
position. As a result, the starter framing does not show the rug and Wardrobe, buying an
item does not make the Room grow around the hatch point, and placed objects can overlap.

Separately, interactable Room Items can currently be removed from the Room again and
re-placed from the shop. Once a player has bought an interactable Room Item for the
Room it should stay there permanently, while wearable accessories must remain removable
from a Pet in its Closet.

## Solution

Make the Room canvas dynamic and anchored at the **Hatch Center** where eggs hatch.

- **Starter framing in portrait.** In the initial portrait view, the rug is visible
  about 25% of the viewport width in from the left border, the Wardrobe is visible at the
  right border of the screen, and the Hatch Center is centered in the view; the starter
  Room fits on one screen without horizontal panning.
- **Room sized to its items.** The scrollable Room area is always as large as the
  currently placed objects require (never narrower than the visible viewport). It grows
  to the left and right as Room Items are purchased and placed. The viewport stays
  centered on the Hatch Center when the Room grows, and panning reaches every placed
  item.
- **Defined placements from the center.** Every placed object (the starter rug, the
  Wardrobe fixture, and every Room Item) has a defined placement relative to the center
  position. Its rendered position is derived from that placement, never from a fixed
  share of the canvas. Buying one item does not move any other item.
- **No overlap.** No two placed objects overlap: their rendered footprints stay disjoint
  for every placed combination at phone and desktop sizes, and after resizing or
  rotating the device.
- **Permanent interactable Room Items.** Once an interactable Room Item (a Room Item
  with an interaction, such as the sofa, trampoline, or swing) is bought, it stays in
  the Room permanently. The shop no longer offers removing it from the Room or
  re-placing it, and shows owned interactable items as already in the Room. Wearable
  accessories in a Pet's Closet can still be put on and taken off.
- **Everything else still works.** Drag panning, fixed viewport UI, Pet wandering and
  interactions, Closet/Wardrobe drops, floor-depth layering, Room Prompts, Desires, and
  saves continue to behave as before on the dynamic Room.

## User Stories

1. As a player opening the game on a portrait phone, I want the rug visible about 25% in from the left border, so that the starter Room immediately looks furnished.
2. As a player opening the game on a portrait phone, I want the Wardrobe visible at the right border of the screen, so that I can find my Closet without panning first.
3. As a player opening the game on a portrait phone, I want the Hatch Center centered in the initial view, so that the Starter Egg and new eggs appear in the middle of the screen.
4. As a player, I want the starter Room (rug and Wardrobe) on the reference portrait phone to fit within one screen width, so that I do not have to scroll horizontally before buying anything.
5. As a player, I want the scrollable Room area to be only as large as the items currently placed in it require, so that I never pan through unnecessary empty space.
6. As a player, I want the Room to grow left when a purchased Room Item is placed left of the Hatch Center, so that the item has room without overlapping anything.
7. As a player, I want the Room to grow right when a purchased Room Item is placed right of the Hatch Center, so that the item has room without overlapping anything.
8. As a player, I want the Room to keep growing left and right as I purchase more Room Items, so that every item I buy has a defined place in the Room.
9. As a player, I want the Room never to become narrower than the visible screen, so that the wall and floor always fill the view.
10. As a player, I want buying an interactable Room Item to place it permanently in the Room, so that the Room keeps all the items I have collected.
11. As a player, I want the initial view to remain centered on the Hatch Center when the Room grows, so that existing rooms do not shift around when I buy an item.
12. As a player, I want panning to reach every placed item, so that items at the far left and far right are reachable.
13. As a player, I want panning to stop at the current Room bounds, so that I cannot drag into blank space beyond the Room.
14. As a player, I want the pan range and pan position clamped to the current Room bounds, so that I never look at empty space outside the Room.
15. As a player, I want each placed object to have a defined placement relative to the Hatch Center, so that its spot in the Room is predictable.
16. As a player, I want a newly purchased Room Item to appear immediately at its defined placement, so that buying and decorating stay one simple action.
17. As a player, I want already placed objects to keep their positions relative to the Hatch Center when I buy another item unless the layout must resolve a collision with it, so that my Room never rearranges itself unexpectedly.
18. As a player, I want an item's placement to stay the same after reloading the game, so that my Room looks stable every time I play.
19. As a player, I want an owned interactable Room Item in the shop to be clearly marked as already in the Room, so that I know it stays there permanently.
20. As a player, I want no two placed objects to overlap on a portrait phone, so that every item stays recognizable and usable.
21. As a player, I want no two placed objects to overlap on a desktop screen, so that the layout stays clean at wider sizes.
22. As a player, I want the rug and the Wardrobe never to overlap each other, so that the two starter objects stay distinct.
23. As a player, I want purchased Room Items never to overlap the rug, so that the rug stays visible as a floor decoration.
24. As a player, I want purchased Room Items never to overlap the Wardrobe, so that its drop target stays easy to use.
25. As a player, I want no overlap when every configured Room Item is placed at once, so that collecting everything still looks tidy.
26. As a player, I want no overlap for any subset or purchase order of Room Items, so that the layout holds however I shop.
27. As a player, I want the Room to expand rather than let two items collide, so that non-overlap is guaranteed for every viewport instead of only at tuned placements.
28. As a player, I want resizing or rotating my device to keep all placements non-overlapping, so that the layout stays valid after an orientation or viewport change.
29. As a player on desktop, I want the dynamic Room layout to remain stable and non-overlapping, so that the game works as well on a wide screen as on a phone.
30. As a player, I want the rug to remain about a quarter of the screen width in from the left border and the Wardrobe at the right border of the centered initial view, so that the framing stays consistent as the Room grows.
31. As a player, I want the wall and floor artwork to fill the entire expanded Room with no gaps or hard seams at the edges, so that growing the Room looks natural.
32. As a player, I want the wall, baseboard strip, and floor regions to stay consistent across the dynamic Room, so that the floor stays coherent at any width.
33. As a player, I want eggs to keep hatching at the Hatch Center, so that new Pets always appear where I expect.
34. As a player, I want my Grown Pets to roam the full floor of the dynamic Room, so that they can reach Room Items placed far from the center.
35. As a player, I want my Grown Pets to stay on the walkable floor and inside the current Room bounds, so that no Pet is left stranded off-screen.
36. As a player, I want dropping a Grown Pet on a placed Room Item or the Wardrobe to still start the correct interaction, so that gameplay follows the item's resolved placement.
37. As a player, I want my Pet to nap on the sofa, bounce on the trampoline, and ride the swing at their resolved positions, so that animations line up with the artwork.
38. As a player, I want floor-depth layering to keep working across the dynamic Room, so that Pets still pass behind and in front of objects correctly.
39. As a player, I want Desires and Room Prompts to refer to items at their resolved placements, so that suggested activities stay achievable.
40. As a player, I want panning to remain drag-only with no mouse wheel or scrollbar, so that Room interactions stay phone-friendly.
41. As a player, I want the HUD, action buttons, prompt cards, cookie jar, and bottle to stay fixed to the viewport while the dynamic Room pans, so that controls are always reachable.
42. As a player, I want no horizontal panning to be possible when the Room fits the screen width, so that the starter Room feels calm and simple.
43. As a player with an existing save, I want my Pets, Coins, Room Items, placed Room Items, and outfits to load unchanged after the update, so that I lose nothing.
44. As a player with an existing save, I want any Pet whose old spot falls outside the newly sized Room to be clamped onto the walkable floor, so that it never disappears off-screen.
45. As a player, I want the Room layout to update automatically whenever I buy or remove an item, so that the scrollable area always matches the placed items without me resetting anything.
46. As a developer, I want every Room Item's placement defined in the catalog relative to the Hatch Center, so that adding or moving an item stays a config change rather than code.
47. As a developer, I want the Room canvas width derived from the placed objects instead of a fixed multiplier, so that the layout remains correct as the catalog grows.
48. As a developer, I want one shared layout calculation to drive both the rendered positions and the engine's interaction spots, so that visuals and gameplay logic cannot drift apart.
49. As a developer, I want non-overlap to be a contract for every current and future Room Item, so that adding an item cannot silently break the Room layout.
50. As a developer, I want Pet positions to be interpreted in a center-anchored coordinate space independent of the current canvas width, so that growing the Room does not move Pets or break saves.
51. As a developer, I want the layout to recompute after every render, resize, and orientation change, so that items, background, pan bounds, and depth stay in sync.
52. As a developer, I want existing saves to remain compatible without losing Pets or room state, so that this layout revision needs no reset.
53. As a game designer, I want the non-overlap requirement recorded in the main game spec in place of the old "multiple items may occupy the same position" rule, so that future features respect it.
54. As a game artist, I want placements to respect each object's rendered footprint and a clear gap, so that no artwork collides or becomes unreadable.
55. As a player, I want the Wardrobe's drop target to remain visible at the right border of the initial portrait view, so that I can always open a Pet's Closet by dragging it there.
56. As a player, I want a newly bought egg to still appear at the Hatch Center, so that the hatch flow is unchanged by the dynamic Room.
57. As a player, I want a newly bought Room Item to appear on its defined side of the center without the camera jumping away from where I am looking, so that shopping does not disorient me.
58. As a player, I want no control to remove an interactable Room Item from the Room, so that bought Room Items stay where they were placed.
59. As a player, I want the shop to show an owned interactable Room Item as already in the Room with no Remove action, so that I understand it is permanent.
60. As a player, I want an interactable Room Item that was owned but unplaced in an older save to appear in the Room automatically, so that I do not lose Room Items I already bought.
61. As a player, I want to still be able to take off wearable accessories from my Pet in its Closet, so that I can change its outfit freely.
62. As a player, I want taking off a wearable accessory to leave it owned by that Pet, so that I can wear it again later at no cost.
63. As a developer, I want removal to be refused for interactable Room Items in the engine, so that no future UI accidentally makes permanent Room Items removable.

## Implementation Decisions

- **Dynamic, center-anchored Room canvas.** Replace the fixed 300%-viewport-width Room layer with a layout whose origin is the **Hatch Center** (the egg and Hatchling horizontal anchor). The Room canvas width is derived from the currently placed objects' resolved footprints, not a constant multiplier. Its horizontal bounds span from the leftmost resolved object edge to the rightmost resolved object edge around the Hatch Center, with fixed `2` cqw edge margins; the minimum canvas width is one visible Room viewport width. Objects placed farther from the Hatch Center grow the canvas outward on their side (left and/or right); the layout is always recomputed for whatever set is placed (including starter-only, debug reset, or old saves), uses the current Room height-to-width aspect for footprint collision checks, and is never narrower than the viewport width. Pan range is canvas width minus viewport width; with no extra width there is no pan.
- **Initial portrait framing.** On load and whenever an egg appears, the viewport is centered on the Hatch Center. With only starter furniture placed at the reference portrait phone size (390×844, mobile pet size), the initial view shows the rug center about 25% of the viewport width in from the left border, the Wardrobe visible at the right border of the screen, the Hatch Center centered, and the canvas exactly one viewport wide with no pan (the Wardrobe placement is tuned so its right footprint edge plus the `2` cqw margin reaches `+50` cqw). At shorter or differently shaped viewports the collision resolver may shift the colliding positive-side object outward and expand the canvas slightly beyond one viewport; the Hatch Center stays centered and panning can still reach every object.
- **Defined placements relative to the Hatch Center.** Every placed object has a defined placement relative to the Hatch Center: the rug as starter furniture, the Wardrobe fixture, and every catalog Room Item. Horizontal placement is a center-relative offset in viewport cqw (side and distance from the Hatch Center), not an absolute percentage of the changing canvas; vertical placement stays in the existing wall/floor room-height regions. Placements live in configuration for catalog items and fixtures, keeping content config-driven; outfits do not use Room placement. Offsets are in viewport-relative cqw while catalog Room Item widths are multiples of the pet-relative `--pet-size` (27.5 cqw on mobile, 22 cqw at the desktop breakpoint), so item sizes in cqw change at the breakpoint and relative spacing can differ between phone and desktop. Resolved positions derive deterministically from the defined placements; adding an item leaves existing resolved positions unchanged unless the collision resolver must shift a colliding object at the current viewport aspect.
- **Rendered sizes stay as defined.** Interactable Room Items and the Wardrobe keep their Grown-Pet-relative widths from ADR-0012, and the rug/window keep their fixed decoration sizes. Each asset's rendered height comes from its SVG viewBox aspect ratio (`rug 80/140`, `wardrobe 150/120`, `sofa 80/140`, `trampoline 70/120`, `swing 100/120`, `window 110/90`; unknown assets fall back to a square footprint), so the layout accounts for each object's actual 2D rendered footprint at the current viewport size and Room aspect.
- **Collision-aware non-overlap resolver.** No two placed objects may have intersecting rendered footprints for any subset of objects, in any placement order, at the tested phone/desktop viewport sizes and short landscape aspects, and after resize or orientation changes. This applies to every placed object, including the rug, the Wardrobe, and all Room Items together. The shared layout computes each object's 2D footprint box in cqw from its defined `x`, `y`, rendered width/height, and the current Room height in cqw (`(roomHeight / roomWidth) * 100`). It resolves intersecting footprints in passes: the right-side/positive item is shifted outward to the right when it collides with a left-side item, otherwise the later item is shifted outward away from the Hatch Center, until the boxes are disjoint with a `0.5` cqw gap. Items whose footprints already do not intersect are never shifted. The canvas bounds are then derived from the post-resolution boxes plus the edge margin. This explicitly replaces the earlier allowance that multiple items may occupy the same position.
- **Dynamic walkable floor and interaction geometry.** Grown Pets' horizontal walkable bounds derive from the current dynamic Room floor extent, inset by the Pet's half-width, so Pets can wander to and interact with items placed at either end and remain inside the current Room bounds; vertical floor bounds stay unchanged. Interaction spots, interaction approach spots, autonomous play, item Desires, and Room Prompts all use resolved item positions rather than raw placement offsets, so snapping, animations, and drop targeting line up with the rendered artwork.
- **Shared layout result.** One shared layout calculation turns the catalog/starter placement definitions, the currently placed object ids, the current pet-size breakpoint, and the current Room height in cqw into resolved object positions, footprints/heights, Room bounds, and resolved interaction spots (the shifted resolved `x`/`y − 8` for each interactable Room Item). The Room renderer, Pet walkable bounds and interaction logic (drag drop, autonomous approach/start, desires), and depth handling consume this same result so rendered positions and gameplay cannot disagree; engine interaction helpers fall back to raw configured placement only when no layout is supplied (unit-test default).
- **Pet position stability across Room size changes.** Pet horizontal positions are interpreted in a center-anchored coordinate space independent of the current canvas width, so buying an item that changes the Room width does not move or teleport Pets. Existing saves remain valid: their old fixed-canvas percentage positions map to the equivalent center-anchored offsets; if the new Room is smaller and a stored position falls outside the current floor, the Pet is clamped into the walkable floor rather than lost. Any save-format change that becomes necessary uses the existing versioned-migration approach (ADR-0006).
- **Room background fills the dynamic width seamlessly.** The wall, baseboard strip, and floor artwork cover the full dynamic canvas width with no blank gaps or visible repeat seams; the wall/floor vertical percentages stay unchanged. The 1200×600 `room.svg` tile is horizontally seamless: the dot pattern repeats with a period dividing 1200, the baseboard uses only horizontal top/bottom strokes (no vertical edge strokes at x=0/1200), and floor plank marks are periodic dashed horizontal lines whose dash period divides 1200 with staggered offsets. The Room viewport stays the clipping container; the panning layer takes the computed width and repeats the tile horizontally (`repeat-x`, full height).
- **Panning and viewport-fixed UI preserved.** Drag panning remains mouse-, touch-, and pen-drag on the Room background only; no mouse wheel and no scrollbar. Interactive elements do not start a pan, the HUD and action buttons/prompt cards/cookie jar/bottle stay fixed to the viewport, and the touch-action scoping for dialog scrolling stays intact. Pan is preserved across re-renders and clamped to the new bounds when the Room grows or shrinks; loading the game centers the view on the Hatch Center, and buying an egg still recenters as today.
- **Layout refresh lifecycle.** Resolved placements, footprints/collision resolution (using current Room height), Room bounds, background width, walkable bounds, resolved interaction spots, and depth are recomputed whenever the Room renders (initial load, purchase, debug reset, language change), when the viewport resizes or rotates, and when the scene's layout changes. Panning does not alter resolved placements or the canvas bounds.
- **Permanent interactable Room Items.** An interactable Room Item (a catalog Room Item with a non-null `interaction`: the sofa, trampoline, and swing today) is placed permanently when bought. There is no player-facing way to remove it from the Room: the engine refuses removal of interactable Room Items, and the shop shows an owned interactable Room Item as already in the Room with a non-actionable owned state instead of a Remove or Place button. Ownership still records it and it remains always placed. Fixtures and starter furniture are always placed and never removable. Non-interactable Room Items keep their existing behavior if future content adds one. Existing saves that own an interactable Room Item but do not list it as placed (from an older removal) are repaired on load by placing it in the Room, so no owned Room Item is stranded. Wearable outfits keep their per-Pet buy/equip/unequip behavior in the Closet: taking off a wearable removes it from the Pet's equipped outfits only and leaves it owned by that Pet, so it can be worn again for free. The developer-only debug purchase reset remains an explicit exception that resets the sandbox state.
- **Config and schema contract.** Catalog Room Items and fixtures carry a defined center-relative placement in the config; outfit entries continue to ignore Room placement. The starter rug's placement is defined consistently with catalog placements. The Config type, config-shape validation, and test fixtures are updated to the new placement shape. Purchasing, inventory, outfits (including equip/unequip), prompts, pets, and economy stay unchanged aside from the permanent interactable-Room-Item rule; item placements are derived rather than saved per item.
- **Spec delta and docs.** Update the main game spec's **Room** section (dynamic canvas, initial portrait framing, center-derived placements, non-overlap, background coverage), **Configuration** (center-relative placement definitions), **Pet behavior** (dynamic floor bounds and interaction geometry), **Graphics and animation** (background covering the dynamic width), **Persistence** (Pet position compatibility/migration if needed), and **Testing Decisions** if test seams change; remove the old statement that multiple items may occupy the same position. Update the layout scheme documentation with the dynamic canvas, center-relative placement, initial framing, and non-overlap contracts.

## Testing Decisions

- **Good tests assert observable behavior, not implementation details.** Tests verify rendered layout outcomes: what is visible inside the viewport, where items sit relative to the left/right borders and the Hatch Center, whether the Room can pan to reach items, how wide the scrollable Room is compared with what the placed items require, whether placed bounding boxes intersect, and whether existing interactions still work. Tests must not assert internal CSS class names, z-index values, config field names, or private coordinate formulas, so the implementation can change without breaking tests while regressions are caught.
- **Single seam: the existing Playwright e2e suite (confirmed with the user).** The feature is purely a rendered-layout and viewport behavior tied to real item sizes and screen dimensions, so all new coverage lives in the existing browser e2e suite using seeded saves and rendered-geometry measurement. No new unit-test seam is introduced. Existing config-shape and room-asset tests are updated only to match the revised layout contracts.
- **Phone and desktop coverage.** Layout assertions run at the reference portrait phone viewport (390×844) and desktop viewport (1280×720), plus non-overlap coverage across 375×667, 360×640, 390×600, 667×375, 719×400, 844×390, 1280×720 and the portrait phone again after resize transitions, including the mobile/desktop pet-size breakpoint.
- **Initial portrait framing assertions.** With a fresh/starter save on the portrait phone viewport: the rug is visible with its center about 25% of the viewport width from the left border; the Wardrobe is visible at the right border of the screen; the Hatch Center (egg/hatchling anchor) is at the horizontal center of the view; both starter objects fit in the viewport with no pan needed.
- **Dynamic Room size assertions.** Measure the scrollable Room layer's width against the viewport and placed item extents: the starter Room needs no horizontal pan on the reference portrait phone; adding a left-side Room Item extends the scrollable extent to the left; adding a right-side Room Item extends it to the right; adding more items extends it only as far as their resolved footprints plus margin require; resetting purchases or loading a partial placed set shrinks the extent back; the Room never becomes narrower than the viewport; panning clamps at the current bounds and reaches every placed item.
- **Center-derived placement assertions.** Measure each placed object's offset from the Hatch Center / egg anchor: the offset stays constant when other Room Items are purchased, after reload, and across layout recomputation; buying an item does not move already placed items or shift the Hatch Center in the centered initial view.
- **Non-overlap assertions.** With rendered bounding boxes measured in Room coordinates, assert that no pair of placed objects intersects—including rug versus Wardrobe, rug versus each Room Item, Wardrobe versus each Room Item, and all Room Items pairwise—for every configured Room Item placed together and representative subsets, across the viewport matrix (390×844, 1280×720, 375×667, 360×640, 390×600, 667×375, 719×400, 844×390, then 390×844 again) and after resize transitions. Horizontal boxes must also remain inside the canvas; items may extend/clip vertically at extremely short viewports.
- **Permanent interactable Room Item assertions.** Buying an interactable Room Item places it in the Room and it remains placed after reload; the shop shows it as already in the Room with no remove/place action and clicking cannot remove it; an older save owning an interactable Room Item without listing it as placed loads with the item placed; taking off a wearable accessory in the Closet still unequips it from the Pet while leaving it owned and re-wearable.
- **Save compatibility assertions (browser).** A seeded v4 save loads in the browser, migrates through the combined chain to version 6 (v4→v5 draws each Pet's Coat and v5→v6 converts positions with `(x - 50) * 3`), and renders the migrated Pet at its new offset; an existing v5 Coat save also migrates its positions to center-relative v6 coordinates. A seeded save with an out-of-bounds non-interacting Pet clamps it into the current dynamic walkable bounds on load and persists the clamped position.
- **Background seam assertions.** The room-asset contract test verifies the horizontal tile seam contract (pattern period divides 1200, no vertical baseboard edge strokes, periodic dashed plank lines), while browser e2e verifies the canvas is wider than one background tile on desktop with all items and remains fully covered at pan extremes without asserting CSS internals.
- **Regression coverage at the same seam.** Existing e2e behaviors continue to pass on the dynamic Room: mouse/touch drag panning (full drag distance, no wheel/scrollbar), fixed HUD/action buttons/cookie jar/prompt cards while panning, dropping a Pet on the Wardrobe to open the Closet, nap/bounce/swing interactions at resolved item spots, Pet wandering and depth ordering (including at panned positions), and save/reload persistence.
- **Prior art.** The existing initial-room/starter-egg e2e tests, the horizontal panning and fixed-UI e2e tests, the interactable size/stays-in-room/no-overlap e2e test that measures bounding boxes and room coordinates, the depth-layering e2e helpers that measure rendered geometry and hit-test overlap, and the save-seeding helper. These already establish the pattern for geometry-based browser assertions.

## Out of Scope

- Changing the artwork, aspect ratios, or sizes of Pets, outfits, Room Items, the rug, or the Wardrobe (ADR-0012 sizes stay); only the Room background coverage must adapt to the dynamic width.
- Redesigning the room background art style, wall/floor palette, or the wall/baseboard/floor vertical proportions.
- A manual decoration mode: dragging items to custom spots, an in-game layout editor, or saving per-item custom positions.
- Making Room Item placement random, rotating, or based on player choice beyond the defined configuration.
- New Room Items, Pets, outfits, snacks, minigames, Room Prompts, or shop changes.
- Changing economy, prices, purchase rules, inventory behavior, prompt rules, or Pet behavior outside the dynamic floor bounds and resolved interaction geometry.
- Removing owned outfits or taking wearable accessories away permanently from a Pet; wearables remain owned per Pet and are only equipped/unequipped.
- Changing depth-layering rules, drag-over highlighting, interaction animations, or Pet walk speed.
- Vertical panning, zooming, or a different panning input scheme (wheel/scrollbar remain excluded).
- Multi-room homes, room unlocks, or switching between rooms.
- Reworking viewport-fixed UI placement (HUD, action row, tasks button, prompt cards, cookie jar, bottle).
- Edge auto-scroll while dragging a Pet.
- Accessibility work beyond preserving existing labels and behaviors.

## Further Notes

- **ADR conflict to resolve explicitly.** ADR-0004 records a room-percentage coordinate scheme over a fixed canvas matching the 1200×600 room artwork (three viewports wide), and parts of ADR-0009 describe the Room layer as a fixed wider layer whose walkable bounds are widened together with the art. A dynamic canvas with center-relative placements replaces those parts of those decisions; per the domain-docs rule this conflict should be surfaced for `/domain-modeling` or resolved by a new/superseding ADR (amending ADR-0004 and the dynamic-width consequences of ADR-0009) rather than silently overriding them. ADR-0002 (config-driven content, including placements), ADR-0006 (versioned save migration if coordinates change), and ADR-0012 (pet-relative item sizes) continue to apply.
- **Spec delta rule.** Implementation tickets must name the main game spec sections they change and update the main game spec in the same commit. The key corrections are removing "multiple items may occupy the same position" from the **Room** section and replacing it with the non-overlap, dynamic-canvas, and center-derived placement contract, and removing the free removal of Room Items from **Room** / **Economy** (interactable Room Items are permanent) while keeping wearable accessories removable from Pets in **Closet**; the **Configuration** section must describe the new placement representation, and the layout scheme documentation must describe the initial portrait framing, dynamic bounds, and non-overlap guarantees.
- **Terminology.** This spec uses **Room**, **Wardrobe**, **Closet**, **Room Item**, **Hatch Center**, **Grown Pet**, **Hatchling**, **Starter Egg**, **Pet**, **Desire**, **Room Prompt**, **Coin**, and **Super-happy** from the glossary. The rug is the starter-furniture carpet; the Wardrobe is the always-present fixture that opens a Pet's Closet.
- **Existing test assumptions.** Several current e2e assertions assume the fixed 300%-wide Room layer and the old absolute positions/interaction coordinates, and some shop/engine tests still exercise removing and re-placing Room Items. Those assertions will need to be updated alongside the layout and permanent-item implementation; that work is expected churn from the changed contract, not a regression in this feature.
- **Clarifying the permanence rule.** "Interactable Room Items" means catalog Room Items with a non-null `interaction` field (the sofa, trampoline, and swing today). The engine's removal path refuses them, and the shop shows them in an owned/in-Room state without remove or place actions. The Closet's "Take off" action on wearable outfits is unaffected and remains the way to remove an accessory from a Pet.
- **Current catalog scope.** The configured placed objects today are the rug, the Wardrobe fixture, the sofa, the trampoline, and the swing. New/future catalog Room Items must declare a defined center-relative placement and pass the non-overlap rules automatically through the shared layout calculation.
- **Test seam decision record.** The user confirmed the existing Playwright e2e suite as the single test seam; no pure layout unit seam is added.
