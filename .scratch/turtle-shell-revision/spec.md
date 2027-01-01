# Spec: Turtle shell revision — replace tail with wiggling shell, remove cat ears

**Status:** ready-for-agent

> This spec revises the turtle **Pet Definition**'s **Grown Pet** sprite and **Hatchling**. It follows `docs/art-style-guide.md`, `docs/pet-assets.md`, and ADR-0003 (layered SVG assets). The turtle currently has cat ears and a tail; both are wrong for a turtle. This spec removes them and replaces them with turtle-appropriate features.

## Problem Statement

The turtle **Pet** has two features that do not belong to a turtle:

1. **Cat ears.** The turtle's **Grown Pet** sprite and **Hatchling** both have pointed triangular ears with pink interiors, copied from a cat-like design. Turtles do not have external ears, so these break species distinctiveness and violate the art style guide's rule against copy-paste features between species.

2. **A tail.** The turtle has a tail that sticks up and to the right. Turtles have small tails, not long curved ones, and the turtle's defining feature is its shell. The shell should be the hero feature instead.

From the player's perspective, the turtle looks like a cat with a shell rather than a turtle, which undermines the game's species distinctiveness goal.

## Solution

Revise the turtle's **Grown Pet** sprite and **Hatchling**:

1. **Remove the cat ears.** Replace the pointed cat ears with turtle-appropriate head features. Research shows turtles have no external ears; instead they have a smooth head with possible small ridges or bumps. The head should read as a turtle head without cat-like ears.

2. **Remove the tail.** Replace the tail with a wiggling shell that overlaps the body a bit and is visible from the front. The shell is the turtle's defining feature and should be prominent.

3. **Update CSS animations.** The shell should wiggle (animate) instead of the tail swaying/wagging.

4. **Update tests.** The pet asset contract test requires `tail`, `ear-l`, and `ear-r` classes and anchor boxes for them. These need to be reconciled with the new design.

## User Stories

1. As a player, I want the turtle to look like a turtle, not a cat with a shell, so that each species is instantly recognizable.
2. As a player, I want the turtle to have no cat ears, so that its head reads as a turtle head.
3. As a player, I want the turtle's shell to be visible from the front and overlapping its body, so that the shell is the turtle's hero feature.
4. As a player, I want the turtle's shell to wiggle, so that the turtle feels alive and distinct.
5. As a player, I want the turtle to have no long tail, so that it does not look like a cat or other long-tailed animal.
6. As a player, I want the turtle's hatchling to also have no cat ears and no tail, so that the baby turtle is consistent with the grown turtle.
7. As a developer, I want the pet asset contract test to pass for the turtle, so that the revised sprite and hatchling are validated like every other pet.

## Implementation Decisions

- **Head features instead of ears.** The turtle's head will have no external ears. Instead, small head ridges or bumps may be added to give the head turtle character. The `ear-l` and `ear-r` classes are required by the pet asset contract test; they will be retained as small head ridge groups positioned inside the ear anchor boxes, but they will not look like cat ears — no pointed triangles, no pink interiors, no cat-like twitch animation target (the CSS ear-twitch animation targets `.ear-l` and `.ear-r`, so those classes must remain for the animation system to work).

- **Shell replaces tail.** The tail group (`.tail`) is removed. A new shell group is added that:
  - Is positioned to overlap the body a bit (visible from the front)
  - Is visible from the front (paints over or alongside the body, not hidden behind it)
  - Wiggles (has a CSS animation)
  - Uses the `.tail` class so the existing CSS tail animations (tail-sway, tail-wag, super-tail-wag) apply to it, keeping the animation system intact

- **Shell position.** The shell will be positioned near the rear of the body, overlapping it slightly, and visible from the front. It will be a separate shell piece (like the edge of a turtle's shell sticking out) rather than the main body shell.

- **CSS animation.** The existing `.pet svg .tail` CSS rule targets `transform-origin: 86px 98px` and `animation: tail-sway`. The new shell group with class `tail` will inherit this animation. The transform-origin may need adjustment to match the shell's pivot point.

- **Test updates.** `test/pet-asset.test.ts` requires:
  - `tail` class — retained on the new shell group
  - `ear-l` and `ear-r` classes — retained as head ridge groups inside the ear anchor boxes
  - Tail base inside the tail anchor box `{ x: 84, y: 52, w: 34, h: 46 }` — the shell's base point must be in this box
  - Tail tip visible past head and body — the shell tip must clear the head and body
  - Ears inside ear anchor boxes — the head ridge groups must be inside the ear boxes

- **Hatchling.** The hatchling also has cat ears (`ear-l`, `ear-r` classes) and no tail currently. The hatchling's ears will be replaced with head ridges. The hatchling does not have a tail class currently, so no tail replacement is needed there unless the contract requires it.

- **Pattern layers.** The turtle's configured non-plain patterns are `speckles`, `bands`, and `socks`. Existing pattern layers on the tail will be removed with the tail. New pattern layers may be added to the shell if appropriate, following the coat art contract (clipped, hidden, marking role, ids prefixed with `turtle-`).

- **No config changes.** The turtle's **Pet Definition** in `public/config/game.json` is unchanged — only its SVG assets (`assets/turtle.svg` and `assets/turtle-hatchling.svg`) are revised.

## Testing Decisions

- **Good tests test external behavior, not implementation details.** The pet asset contract test validates the SVG structure automatically. It checks required classes, anchor boxes, pattern layers, gradient ids, and more.

- **Primary seam: `test/pet-asset.test.ts`.** This test iterates over every configured **Pet** and validates the turtle sprite and hatchling automatically. The revised assets must pass all existing checks:
  - Required classes present (`tail`, `ear-l`, `ear-r`, paws, faces)
  - Anchor boxes respected (tail base, ear positions, head, body, paws)
  - Tail tip clears head and body
  - Pattern layers for `speckles`, `bands`, `socks` are clipped, hidden, and use the marking role
  - All gradient/clip/pattern ids are unique and prefixed with `turtle-`
  - Palette role variables with correct fallbacks
  - Structural colors fixed (iris, blush, pad, shell gradients)

- **Prior art.** The capybara, kitten, reindeer, zebra, and sloth specs all added pets through the same asset contract test. The turtle revision follows the same pattern but modifies an existing pet rather than adding a new one.

- **CSS animation seam.** `src/style.css` targets `.pet svg .tail`, `.pet svg .ear-l`, `.pet svg .ear-r` for animations. The revised turtle must work with these existing selectors.

## Out of Scope

- Changing the turtle's **Pet Definition** in config (palettes, patterns, eggPrice, etc.)
- Changing the turtle's egg asset
- Adding or removing patterns or palettes
- Changes to other pets' assets
- Gameplay or engine changes

## Further Notes

- The turtle's current shell is the body ellipse (`cx="60" cy="100" rx="28" ry="17"`). The new shell piece is an additional shell element visible from the front, overlapping the body.
- Research on turtles: turtles have no external ears. Their heads are smooth with possible small scales or ridges. Their tails are small and stubby. The shell is their defining feature.
- The `.tail` class in CSS is animated with `tail-sway` (idle), `tail-wag` (walking), and `super-tail-wag` (super-happy). Repurposing this class for the shell means the shell will wiggle/sway with the same animations, which is appropriate for a "wiggling shell."
- The hatchling currently has no tail group, so the hatchling revision only concerns removing cat ears and replacing with head ridges.
