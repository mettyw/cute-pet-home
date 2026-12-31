# Spec: Pet lifecycle

**Status:** current

> Consolidates the Pet stage machine, coat, wander, desire, expression, and interaction
> rules from the living game spec and the pet-coats, accessories-walk-animation, and
> pet-depth-layering feature specs.

## Stage machine

### Egg stage

A random number of deliberate taps (3–6) is drawn at Pet creation. Each counted tap
reveals one additional visible crack with short animations between them. Rapid tapping
does not accelerate progress: only one tap counts per `MIN_TAP_INTERVAL_SECONDS` (1s).
The egg hatches only when the drawn tap count is reached — there is no timer, so time
alone never hatches it.

### Baby stage

A random count of bottle prompts (2–4) is drawn at Pet creation. A prompt is shown as
soon as the egg hatches and stays due until fed. Each bottle feed counts toward the drawn
target and the Hatchling becomes a Grown Pet right after the last feed — there is no
timer, so time alone never grows it up.

### Grown stage

Permanent, no timers. The Grown Pet wanders autonomously, shows expressions, develops
Desires, reacts to taps, plays with Room Items, eats Snacks, and stays grown forever.

## Coat

Every Pet gets its own Coat: a species-appropriate base Palette (colors) and Pattern
(markings), drawn independently and uniformly from the Pet Definition's allowed lists at
Pet creation, plus one chosen Palette per Coat Section (Fur, Belly, Markings) that starts
equal to the drawn Palette. The base Palette and Pattern are stored with the Pet and are
never redrawn; the Coat Section choices may be changed for free through the Makeup
Mirror dialog. The Coat shows on the Hatchling, the Grown Pet in the Room, the Closet
close-up, the Makeup Mirror close-up, and the Cookie Jump pet. Eggs keep their
species-standard shell. The Makeup Mirror is not a play interaction: dropping a Grown Pet
on it opens its dialog without starting a play interaction, showing hearts, changing
expression, or satisfying a Desire.

## Wander

Every Grown Pet wanders autonomously within the current dynamic walkable floor bounds at
the configured `pet.wanderSpeed` (6.8 units/second). It moves 60% slower
(`pet.pointerOverSpeedFactor`, 0.4) while a pointer is over it. It walks with a walk
cycle and faces its direction of travel; equipped accessories follow the walk cycle,
bobbing and waddling with it, mirroring horizontally when it faces left.

Wandering cannot carry a Pet vertically across the bottom border (ground-contact line) of
a placed interactable object while its ground-contact point is horizontally over the
object's rendered footprint. When its destination is on the other side, the Pet walks
around a reachable left or right edge of the object instead; if neither edge is
reachable, it stops at the border on its current side and picks a new target (or abandons
an unreachable autonomous approach) rather than stalling.

Wandering also never stops with the Pet completely hidden behind an interactable object
and never walks through such a completely-hidden zone. Random wander targets exclude every
zone (with a bounded, deterministic visible fallback so even an oversized interactable
object covering most of the floor still yields a target), and walking routes around zones
through visible floor space within the walkable bounds, preserving the bottom-border
barrier and partial-occlusion behavior. If no visible route to a target exists, the Pet
re-picks a reachable visible target instead of stalling. A Pet that is already completely
hidden when wandering resumes — restored save, player drop, layout/resize/collision shift,
or end of an interaction — moves out to visible floor and continues wandering. Partial
occlusion stays allowed. Non-interactable decorations (rug, window) do not block walking,
dragging or interaction snapping remains unrestricted, and the Pet resumes barrier-aware,
hidden-zone-aware wandering afterwards. Pet Call retains its unchanged direct movement
rule.

### Call

Choosing a **Grown Pet** in the **Whistle chooser** sets a fixed **Pet Call** target for
that Pet: the horizontal centre of the current **Room** viewport (the visible 100-cqw
span mapped from the dynamic layout and current pan) at a random floor height within the
walkable floor bounds (`bounds.minY` to `bounds.maxY`), drawn once per call and clamped
into the walkable floor bounds. The same drawn height is used for both the call target
and any out-of-view auto-move start position, so a called Pet may walk diagonally to the
viewport centre and arrive at a different height than it started. The target is fixed at
the moment of choosing; later panning does not move it. A Pet is visible in the viewport when its rendered sprite box
(width equal to the current Grown Pet size, centred on its position) overlaps the
visible span. A Pet already visible (including partially visible at a viewport edge)
stays put and walks to the target using the existing wandering movement rule — wander
speed, pointer-over slowdown, walkable floor bounds, item bottom-border routing, walk
cycle, facing, and floor-depth ordering all apply unchanged — while skipping autonomous
Room Item play and random wander targets.

A Pet whose whole sprite box lies outside the visible span is immediately auto-moved to
just outside the nearer horizontal viewport edge — its centre half a Pet width plus a
small named edge margin (1 cqw) beyond that edge (left edge for a Pet on the left, right
edge for a Pet on the right), at that same random floor height, clamped into the
walkable floor bounds — and then walks into view from that side. At a Room edge with no space
outside the viewport the auto-move clamps to the nearest valid walkable position and the
Pet still walks into the viewport and reaches its centre. Combined with the shipped
wander speed and pointer-over slowdown, the edge margin makes the called Pet visible in
the viewport within 1 second of pressing its chooser picture on phone and desktop sizes,
even when it started far across a wide Room.

The call ends when the Pet is within the existing 1 cqw wander arrival distance of the
target (or cannot make progress), after which it resumes normal random wandering and
autonomous play. Calling a Pet that is in an active Room Item interaction ends that
interaction without satisfying a **Desire**, completing a **Room Prompt**, or awarding
anything. Starting to drag a called Pet cancels the call, and dropping behaves as before;
calling the same Pet again recomputes the target for the current viewport and resets its
call target, while calling another Pet leaves the first call in progress. A call is
session-only motion state stored beside the per-Pet wander targets, never saved; it adds
no save or config changes and causes no pan, **Coins**, **Cookies**, **Desires**,
expressions, or **Room Prompt** side effects.

**Call all pets.** The **Whistle chooser** also offers a **Call all pets** button that
calls every **Grown Pet** at once. Each **Grown Pet** is called independently using the
same per-Pet **Pet Call** rule above: each gets its own random floor height drawn once per
call, its own auto-move to just outside the nearer viewport edge when out of view, and
its own call target at the horizontal centre of the viewport. Each ends any active Room
Item interaction without satisfying a **Desire** or completing a **Room Prompt**, resets
its own wander/autonomous targets, and resumes normal wandering on arrival. Starting to
drag one called Pet cancels only that Pet's call while the other called Pets keep
walking. After all pets are called, the chooser closes and the Room renders once. It is
session-only, free, unlimited, and adds no save/config fields.

## Expressions

The Pet shows facial expressions (neutral, happy, very happy, super happy) with a cooldown
between random changes; neutral is the most common state. A Pet with an active Desire
stays neutral until the Desire is satisfied.

## Desires

The Pet occasionally develops a Desire — a snack craving or a desire for a placed, owned,
pet-play Room Item — and stays neutral while a Desire is active. Fulfilling a Desire
(feeding a snack or dragging the Pet onto the desired item) makes the Pet super happy and
shows hearts. A snack without a craving only makes the Pet happy. There are no needs,
stats, decay, or penalties. The Makeup Mirror is a drop-dialog object, never a Desire
target and never chosen for autonomous play.

## Interactions

- Tap/click yields a playful reaction.
- Dragging the Pet onto a pet-play Room Item triggers that item's short animation.
- The Pet occasionally uses pet-play items on its own; it never uses the Makeup Mirror on
  its own.
- While dragged over an interactable placed object (including the Makeup Mirror), the
  object wiggles to indicate it is interactable.
- Dropping on a highlighted pet-play object starts the item's play interaction.
  Dropping a Grown Pet on the Makeup Mirror moves the Pet to the drop point, records the
  room interaction, and opens the Makeup Mirror dialog without setting a play
  interaction, showing hearts, changing expression, or satisfying a Desire; it adds no
  Room Prompt and no celebration.

## Floor-depth ordering

Grown Pets and interactable placed objects share one vertical floor-depth order based on
each element's rendered ground-contact line. Elements lower on screen paint in front;
Pets win ties. Non-interactable decorations (rug, window) stay beneath Pets. Dragged Pets
paint above every interactable object and every other Pet. Interacting Pets paint above
the object they are interacting with. A wandering Pet cannot cross an object's ground
line while over its footprint, so it changes sides by walking around the object's edge
(or via drag or interaction snapping). The layout also derives each interactable object's
**completely hidden zone** — Pet centers where the whole rendered sprite box is covered
by the object's rendered footprint and the ground line is behind the object's — and
wandering targets/paths stay outside those zones so a wandering Pet is never completely
hidden, while partial occlusion remains unchanged. Depth is refreshed on movement,
renders, drag state changes, and viewport resize/orientation.
