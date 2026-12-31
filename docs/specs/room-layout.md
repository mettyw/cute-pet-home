# Spec: Room layout

**Status:** current

> Consolidates the Room layout, depth layering, placements, and panning rules from the
> living game spec and the pet-depth-layering feature spec. Implements ADR-0015
> (dynamic center-relative Room layout), ADR-0018 (hatch-anchor clearance and opening
> framing), ADR-0009 (pointer-drag room panning, amended by 0014 and 0017), ADR-0012
> (room item scale reference), and ADR-0004 (room percentage coordinates, superseded by
> 0015).

## Dynamic center-relative layout (ADR-0015)

The Room canvas is anchored at the **Hatch Center** (horizontal origin 0 at the
egg/Hatchling center). Its width is derived from placed objects' resolved footprints plus
a 2 cqw edge margin, never narrower than one viewport width, and grows left and/or right
as Room Items are placed (shrinking back when a removable non-interactable Room Item is
removed or purchases reset).

Every placed object — the starter rug, the Wardrobe fixture, every Room Item, and the
fallback window/rug decorations — has a defined center-relative placement:

- For catalog entries: `position.x` is a signed horizontal offset from the Hatch Center
  in cqw (1% of the Room viewport width; negative left, positive right), and
  `position.y` is top-down Room-height percent.
- For fallback decorations: the same center-relative scheme in code
  (`DECORATION_PLACEMENTS` in `src/engine/room-layout.ts`).

Buying an item never moves an existing object unless collision resolution must shift a
colliding footprint at the current viewport, and the Hatch Center never moves.

The growth-stage anchor at the Hatch Center reserves the egg/Hatchling footprint as an
immovable layout obstacle: width `16/11 × pet size` (`40` cqw phone / `32` cqw desktop),
height `18/11 × pet size` (`45` / `36` cqw), centered at `52%` Room height, mirroring
the `.egg-wrap`/`.hatchling` CSS sizes so the egg and Hatchling stay clear of every
placed object. Any placed object whose footprint intersects this anchor is shifted
outward (left for negative `x`, right otherwise) to leave a `0.5` cqw gap before
item-item resolution; subsequent shifts only move outward, preserving the clearance.
The anchor is reserved in every Pet stage so placements stay stable across hatching and
growth.

The shared layout computes each placed object's 2D rendered footprint (width, SVG-aspect
height, and Room-height percent mapped through the current Room height in cqw) and
resolves intersecting footprints deterministically by shifting the right-side item
outward right, or the later item outward away from the Hatch Center, with a small gap
until all boxes are disjoint. Already-disjoint items are never shifted, and the canvas
then fits the resolved boxes plus margin.

No placed object may intersect the growth-stage anchor, and no two placed objects may
have intersecting rendered footprints for any subset of placed objects at phone/desktop
sizes, shorter portrait and landscape aspects, or after resize/orientation.

The Room background (`public/assets/room.svg`) is a horizontally seamless 1200×600 tile
repeated horizontally at full Room height across the dynamic canvas width so the wall,
baseboard strip, and floor artwork cover the expanded Room without blank gaps or repeat
seams while keeping their vertical region percentages unchanged.

## Panning

The dynamic Room pans horizontally by dragging the room background (mouse, touch, or pen)
within the canvas bounds (canvas width minus viewport width; no pan when the canvas fits
the viewport) — no mouse wheel, no scrollbar. Pan is preserved and clamped across
re-renders. The room view sets `touch-action: none` on `#room` so the browser does not
claim the touch gesture for native scrolling.

Dragging a Pet to the left or right edge of the room viewport autoscrolls the room in that
direction while the Pet stays under the pointer: the edge zone is the last 8% of the
room viewport width on either side plus everything at or beyond the edge, panning ramps
from 0 at the zone's inner boundary to 600px/s at and beyond the edge, autoscroll also
starts on pointerdown when the drag begins inside the zone, and it stops when the pointer
moves back out of the edge zone or the drag ends. Tapping and holding the room background
in the same 8% edge zone autoscrolls the room left or right with the same ramp: it starts
on pointerdown inside the zone (primary button, room view only), stops on release,
pointercancel, window blur, hidden page, or when the pointer leaves the zone (continuing
as a direct drag pan), and never starts on interactive elements (buttons, pets, room
items, bottle, snack box, egg, hatchling, prompt cards, bubbles).
Background drags that start outside the edge zones stay a direct 1:1 pan.

Touch pointer drags pan the room content with the finger: swiping left moves the layer
left (content follows the swipe left, view advances right; `translateX` becomes more
negative), swiping right moves the layer right (view moves back left; `translateX`
becomes less negative). Mouse and pen pointer drags keep the existing direction
(dragging right translates the layer left). The sign flip applies only to
`pointerType === 'touch'` in `movePan` (`src/main.ts`); edge autoscroll directions,
interactive-element exclusions, pointer capture/release, `touch-action: none`, pan
preservation across re-renders/resizes, and all other Room behaviour are unchanged.

Loading the game, resetting the game, and leaving the shop after buying an egg frame the
growth-stage anchor and the always-present Wardrobe together: the view centers the
horizontal span of their resolved footprints, with the pan clamped to the canvas bounds.
When the Makeup Mirror is placed, its resolved footprint is included in the union so the
egg, Wardrobe, and mirror are all at least partially visible at once. On the reference
portrait phone (390×844) the starter Wardrobe resolves at `50.0625, 62`,
so the starter canvas spans `[-50, 81.625]` cqw (width `131.625`): the egg and Wardrobe
appear side by side with a clear gap, the Hatch Center sits about `20.2%` from the
viewport's left edge, and the rug is reached by panning left. At desktop (1280×720) the
starter canvas spans `[-50, 75.7125]` cqw (width `125.7125`) and the opening view clamps
to its right edge (Hatch Center about `24.3%` from the left). Resizing, purchases, and
re-renders preserve the Hatch Center's screen position where the new pan bounds allow,
and clamp otherwise. The HUD, action buttons, prompt cards, cookie jar, bottle, and the
**Whistle** control stay fixed and do not scroll with the room content.

The **Whistle** is a viewport-fixed round icon button at the bottom-right of the Room view
(shown only while at least one **Grown Pet** exists), rendered as a fixed sibling of the
panning Room layer at the action-button stacking level so it never pans, never starts
panning or edge autoscroll, and never overlaps the snack box or other fixed controls. The
**Whistle chooser** also offers a **Call all pets** button that calls every **Grown Pet**
at once using the same per-Pet **Pet Call** rule below; each pet gets its own random floor
height, its own auto-move, and its own call target, and starting to drag one called pet
cancels only that pet's call.

A **Pet Call** uses the visible-viewport span mapping: 1 cqw is 1% of the Room view width,
so the visible span is 100 cqw wide; its left edge is the current layout's left edge plus
the current horizontal pan, and its horizontal midpoint is the **Pet Call** target's
horizontal centre, clamped into the walkable floor bounds at a random floor height within
the walkable floor bounds (`bounds.minY` to `bounds.maxY`), drawn once per call and used
for both the call target and any out-of-view auto-move start position, so the Pet may
walk diagonally to the viewport centre at that random height. A Pet is visible when its
rendered sprite box (current Grown Pet size, centred on its position) overlaps that span.
A wholly out-of-view Pet is auto-moved to just outside the nearer horizontal viewport
edge — its centre half a Pet width plus a 1-cqw edge margin beyond the edge, at that same
random floor height, clamped into the walkable floor bounds — so it enters from that side
and is visible in the viewport within 1 second of choosing it at the shipped wander speed
on phone and desktop sizes; at a Room edge with no space outside the viewport the
auto-move clamps to the nearest valid walkable position. The target is fixed at the
moment of choosing; later panning does not move it.

## Pet names

Pet names are not drawn in the Room or the HUD: the Wardrobe renders no name labels, and
the HUD shows only the counters and the settings button. Each Pet's name is shown and
editable in its Closet dialog header (see `docs/specs/closet-outfits.md`), where an edit
icon after the name opens that Pet's rename prompt.

## Room edge indicators

A subtle decorative vertical trim marks the left and right borders of the `.room` pan
layer so the player can see where the Room canvas ends. `renderRoom` in `src/ui/room.ts`
appends two `div.room-edge-indicator` elements inside `.room` immediately after the pan
layer is added to the root and before placed items and Pets. Each carries
`data-side="left"|"right"`, `data-testid="room-edge-left"|"room-edge-right"`, and
`aria-hidden="true"`. Because they live inside the panning `.room` layer they translate
with the Room and always mark the true canvas edges rather than fixed screen positions:
when the canvas fits one viewport both are visible at the room view's edges, and when
the canvas is wider they sit at the far ends and come into view as the player pans to
that end.

The indicators are decorative and non-interactive (`pointer-events: none`). They are
appended before room content with no `z-index`, so they paint above the room background
and beneath placed items, Pets, the growth layer, and a dragged Pet. Styling lives in
`src/style.css` under `.room-edge-indicator` and its `[data-side]` rules: full canvas
height, 16px wide, a 4px-band repeating vertical stripe in room palette colors
(`#ffb3c6`, `#ffd6e0`, `#ffb3c6`, `#fff5f7`), a 2px inner edge line in `#f06e93`, and a
soft inward plum shadow (`rgba(107, 58, 78, 0.16)`). The right edge mirrors the stripe
direction and shadow so both ends match. The trims are CSS overlays, not part of
`public/assets/room.svg`, so the background tile stays horizontally seamless. No
config, engine, or save changes are needed; this is purely a visual UI addition.

## Starter furniture

Starter furniture is the rug and the Wardrobe (the window was removed from starter
furniture by ticket 39). The Wardrobe is a fixture: a catalog entry with
`kind: "fixture"`, `interaction: "closet"`, and its center-relative placement and width
in config. Fixtures are listed in `starterFurniture`, always placed even in saves made
before they existed, never listed in the shop, and can never be bought.

## Room Items

Room items auto-place at their defined center-relative placements on purchase; placed
objects never overlap. Permanent interaction Room Items (catalog Room Items with a
non-null `interaction`: the pet-play sofa, trampoline, swing and the drop-dialog
**Makeup Mirror**) are permanent once bought: the engine refuses to remove them, they
stay placed across reloads, and an older save that owned one without listing it as placed
gets it placed on load. Non-interactable Room Items keep free removal and re-placement.

Only pet-play Room Items create play interaction spots and Desire/autonomous play
targets. The **Makeup Mirror** has a `mirror` dialog interaction: it creates no play
interaction spot and cannot start a play interaction, but it still participates in the
dynamic layout, footprint collision resolution, floor-depth ordering, bottom-border walk
barrier, drag-over highlighting, and panning. Dropping a **Grown Pet** on it records the
room interaction and opens the **Makeup Mirror** dialog with no play interaction, hearts,
expression change, Desire satisfaction, new **Room Prompt**, or celebration.

The shop shows an owned permanent interaction Room Item (including the **Makeup Mirror**)
as already in the Room with a disabled localized label (`Im Zimmer` / `In the room`) and
no remove or place action.

## Interactable object scale (ADR-0012)

Interactable room objects (sofa, trampoline, swing, makeup-mirror, wardrobe) are sized as
a multiple of the Grown Pet's sprite width (`--pet-size`, `27.5cqw` mobile / `22cqw`
desktop) via `width × pet size`. Non-interactable fallbacks (rug, window) keep their
fixed sizes.

Catalog `width` for room items and fixtures is a multiple of the Grown Pet's sprite
width; horizontal offsets are viewport cqw. Current catalog placements are wardrobe
`50.0625, 62` (width `2.15`), sofa `117.665, 66` (`2.33`), trampoline `-132, 78`
(`2.3`), swing `-200, 74` (`2.4`), and makeup-mirror `-75, 64` (`1.75`, interaction
`mirror`, price 7, SVG aspect `160/120`), with a 2 cqw edge margin and a minimum canvas
width of one viewport.

The **Makeup Mirror** sits to the left of the Hatch Center at a negative, near-center x
that balances the Wardrobe on the right. Catalog positions keep every defined footprint
(starter furniture, the mirror, and the other Room Items) clear of the reserved hatch
anchor and disjoint from every other placed footprint at phone and desktop sizes; the
shipped catalog therefore resolves without collision shifts at the reference phone and
desktop layouts, while the hatch anchor and resolver still guarantee clearance at every
viewport.

## Walkable floor bounds

The walkable floor bounds derive from the current dynamic Room canvas: horizontally the
canvas left/right edges inset by the Grown Pet's half-width
(`minX = left + petSize/2`, `maxX = right - petSize/2`), vertically the existing floor
region (Room-height 70–92%). Wandering stays inside these bounds even while routing
around hidden zones; Pet Call keeps its fixed viewport-centre target behavior and drag
placement remains direct.

## Item bottom-border barriers

A placed catalog object with a non-null `interaction` — the same Wardrobe fixture, pet-play
Room Items and **Makeup Mirror** that participate in floor-depth layering — also blocks a wandering
Pet from passing vertically across its bottom border. The barrier is the object's
ground-contact line (the bottom of its rendered footprint) across its rendered horizontal
span; while the Pet's ground-contact point lies within that span, it cannot cross to the
other side.

When the Pet's destination is on the other side, `movePetToward` routes around a reachable
left or right edge of the object within the walkable floor bounds (choosing a shortest
detour) instead of walking through it. If neither side is reachable, the Pet stops at the
border on its current side and the wander loop picks a fresh target (or abandons an
unreachable autonomous approach) instead of stalling against the border. Wandering paths
also keep clear of every **completely hidden zone** (see **Depth layering** below):
`calculateRoomLayout` exposes `hiddenZones` derived from the same interactable footprints,
and a wandering Pet routes around them through visible floor space within the walkable
bounds (above, or around the sides/front) with clearance for the rendered position easing.
If no visible route to a target exists, the wander loop re-picks a reachable visible target
instead of stalling. A wandering Pet that is already completely hidden (restored save,
player drop, resize/collision shift, or end of interaction) walks out to visible floor and
continues wandering. Barriers use the resolved layout geometry — item footprint and the
Pet's ground-contact offset — hold a small clearance from the border so stopped Pets do not
jitter, apply symmetrically in both vertical directions, and include future interactable
catalog objects automatically. Non-interactable decorations (rug, window) never block
walking. Drag-and-drop placement and snapping into an interaction spot remain unrestricted;
after either, the Pet resumes barrier-aware, hidden-zone-aware wandering from wherever it
is.

## Depth layering

Grown Pets and interactable placed objects share one vertical floor-depth order inside the
panning Room layer. Each element's depth line is its rendered ground-contact line: the
bottom of its center-anchored rendered box. Elements lower on screen paint in front of
elements farther back; on an exact tie, the Pet paints in front.

Every placed catalog object with a non-null `interaction` participates automatically — the
Wardrobe fixture, every pet-play Room Item (sofa, trampoline, swing, and any future one),
and the dialog **Makeup Mirror** — with no hardcoded ids and no new config fields.
Non-interactable decorations (rug, window) stay beneath Pets, and existing Pet-versus-Pet
ordering is unchanged.

From the same resolved footprints, `calculateRoomLayout` derives a **completely hidden
zone** for each placed interactable object: the region of Pet centers where the whole
rendered Pet sprite box lies inside the object's rendered footprint box and the Pet's
ground-contact line is farther back than the object's ground-contact line, so depth
layering would paint the object over the entire Pet. The zone is the footprint shrunk by
half the current Grown Pet sprite box on every side, mapped through the current Room
aspect and `--pet-size` breakpoint (top edge inclusive, bottom edge exclusive because a
tie paints the Pet in front). Zones therefore respect viewport size, aspect ratio,
orientation, collision shifts, and any future interactable object, with no new config or
save fields. A wandering Pet's random targets and walking paths stay outside every
completely-hidden zone: target selection is bounded and falls back to a visible (and,
when available, reachable) point so oversized interactable objects never freeze it, and
paths route around zones through visible floor space while preserving the bottom-border
barrier, shortest-side detour, and no-progress re-targeting. Partial occlusion behind an
object stays allowed; dragged and interacting Pets keep their depth exceptions, and Pet
Call uses its unchanged direct movement rule.

Depth order is refreshed as Pets move, after every Room render, and on Room container
layout changes (viewport resize or orientation); horizontal panning and fixed viewport UI
stacking are unaffected.

The egg, Hatchling, and their in-room prompt bubbles are not depth-sorted: they paint in a
uniform growth layer above all floor-depth participants, and a dragged Pet is lifted above
that layer. The egg and Hatchling sit in the reserved hatch-anchor footprint, clear of
every placed object.

### Drag and interaction exceptions

- **Dragged Pet:** while a Pet is picked up and dragged, it paints above every interactable
  object and every other Pet. On drop, normal depth ordering resumes.
- **Interacting Pet:** while a Pet is playing with an object (nap on the sofa, bounce on
  the trampoline, ride on the swing), it paints above that object regardless of its ground
  line. Other Pets and objects still sort by depth relative to both.

Both exceptions are re-derived from live drag/interaction state after every Room re-render
and never leave stale state once the drop, drag cancel, or interaction ends.
