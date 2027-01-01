Status: done

## Summary

Remove the tail from the turtle's Grown Pet sprite (`public/assets/turtle.svg`) and replace it with a wiggling shell that overlaps the body a bit and is visible from the front. The shell group carries the `.tail` class so the existing CSS tail animations (tail-sway, tail-wag, super-tail-wag) apply to it.

## Spec section

This issue implements the "Remove the tail, replace with wiggling shell" part of the Solution in `.scratch/turtle-shell-revision/spec.md`.

## Acceptance criteria

- The turtle sprite has no tail group
- A shell group with class `tail` is present, overlapping the body and visible from the front
- The shell's base point is inside the tail anchor box `{ x: 84, y: 52, w: 34, h: 46 }`
- The shell tip clears the head and body
- `test/pet-asset.test.ts` passes for the turtle sprite (tail base, tail tip visible)

## Comments

Implemented: removed the old curved tail group, added a shell group with class `tail` positioned at base (84,98) inside the tail anchor box, with scute lines making it read as a shell edge rather than a tail. The shell tip (106,60) clears both head and body. All 212 pet asset contract tests pass.
