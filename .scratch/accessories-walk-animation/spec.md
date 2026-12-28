# Spec: Accessories follow the kitten's walk animation

**Status:** ready-for-agent

## Problem Statement

When the grown kitten walks across the room, only the kitten sprite bobs, waddles, and
flips to face its direction of travel. Equipped accessories (sunglasses, hats, scarfs,
shoes) are rendered as separate overlays on the kitten wrapper, so they stay still and
do not mirror when the kitten turns. The accessories look detached from the pet while
it walks, which breaks the illusion that the kitten is wearing them.

## Solution

Make the equipped accessory overlays move and flip together with the kitten body during
the walk cycle. The overlays should follow the same bob/waddle motion as the kitten
sprite and mirror horizontally when the kitten faces left, while keeping their existing
positions on the kitten's head, eyes, neck, and paws. The closet close-up is unaffected
because the kitten does not walk there.

## User Stories

1. As a player, I want my kitten's equipped sunglasses to bob and waddle with its head while it walks, so that the glasses look worn rather than floating.
2. As a player, I want my kitten's equipped hat to move with its head during the walk cycle, so that the hat stays on the kitten.
3. As a player, I want my kitten's equipped scarf to move with its neck and body while walking, so that the scarf stays wrapped around it.
4. As a player, I want my kitten's equipped shoes to move with its paws while walking, so that the shoes stay on its feet.
5. As a player, I want all equipped accessories to mirror horizontally when the kitten faces left, so that they stay aligned with the flipped kitten.
6. As a player, I want accessories to return to their normal positions when the kitten stops walking, so that the idle pose stays correct.
7. As a player, I want accessories to keep their existing positions on the kitten when it is idle, reacting, interacting with a room item, or being dragged, so that no existing behavior regresses.
8. As a player, I want accessories to stay aligned with the kitten during the super-happy hop and other expression animations, so that the pet never looks broken.
9. As a player, I want accessories to remain visible and correctly layered above the kitten sprite while walking, so that they are never hidden behind the body.
10. As a player, I want the walk animation to look the same whether the kitten wears zero, one, or several accessories, so that dressing up does not change how the pet moves.
11. As a player, I want the closet close-up to keep showing accessories in their static positions, so that dressing up remains stable.
12. As a developer, I want the walk and facing rules to apply to the accessory overlay layer through the existing wrapper data attributes, so that new accessories automatically follow the walk animation without per-accessory animation code.
13. As a developer, I want a test that proves accessories move and flip with the kitten during a walk, so that future overlay changes cannot silently detach them again.

## Implementation Decisions

- **Overlay layer follows the sprite transform.** The kitten wrapper already carries
  `data-walking` and `data-facing` attributes driven by the host frame loop. The walk
  bob and the left-facing mirror currently apply only to the inner kitten sprite
  element. Extend those rules so the accessory overlay layer receives the same
  transform as the sprite, keeping the overlays positioned relative to the sprite box.
- **Keep the wrapper free for whole-pet animations.** The wrapper itself continues to
  own the reaction hop, trampoline bounce, and sofa nap animations. The walk bob and
  facing flip stay on the inner sprite/overlay layer so those wrapper animations and
  the facing flip compose without overriding each other (consistent with ADR-0003 and
  the existing super-happy animation approach).
- **No per-accessory animation code.** Accessories are positioned by their existing
  overlay classes; the walk/facing rules target the shared overlay layer, so any new
  accessory added later inherits the behavior automatically.
- **No engine or state changes.** Walking and facing remain host-driven UI state; the
  engine and save format are untouched.
- **Closet unaffected.** The closet close-up does not use the walking/facing attributes
  and keeps its static overlay positioning.
- **Spec delta.** Update the **Pet behavior** section of the main game spec to state
  that equipped accessories follow the kitten's walk cycle and facing direction.

## Testing Decisions

- **Good tests assert observable behavior, not implementation details.** Tests should
  verify that accessory overlays move and mirror with the kitten during a walk, not
  assert specific CSS keyframe names or internal class structure.
- **Primary seam: the existing Playwright e2e suite.** Seed a grown kitten with
  equipped accessories, wait for the kitten to enter the walking state, and assert that
  the accessory overlays share the kitten's walking/facing state and visually move and
  flip with it. This follows the existing walking e2e test and the existing
  accessory-overlay e2e tests.
- **Secondary seam: the existing CSS/asset test.** Extend the existing style/asset test
  to assert that the walk and facing rules cover the accessory overlay layer, matching
  the existing pattern for the super-happy animation rules.
- **No new test seam is needed.** The feature is purely presentational and is covered
  by the existing e2e and CSS asset tests.

## Out of Scope

- Changing accessory artwork, positions, or sizes.
- Adding new accessories or accessory categories.
- Changing the walk cycle timing, speed, or keyframes.
- Animating accessories independently (e.g. a scarf trailing behind the kitten).
- Changing the closet close-up layout or animations.
- Engine, save, or config changes.

## Further Notes

- This feature builds on the existing walking animation (ticket 38), the accessory
  overlay system (ticket 43), and the layered SVG/CSS animation approach in ADR-0003.
- The main game spec's **Pet behavior** section should be updated in the same commit as
  the implementation, per the spec delta rule.
