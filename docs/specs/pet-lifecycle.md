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
an unreachable autonomous approach) rather than stalling. Non-interactable decorations
(rug, window) do not block walking, dragging or interaction snapping remains
unrestricted, and the Pet resumes barrier-aware wandering afterwards.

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
  object wiggles and shows a soft shadow to indicate it is interactable.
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
(or via drag or interaction snapping). Depth is refreshed on movement, renders, drag
state changes, and viewport resize/orientation.
