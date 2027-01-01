Status: done

## Summary

Run `test/pet-asset.test.ts` for the turtle and fix any failures caused by the sprite and hatchling revisions. The test validates required classes, anchor boxes, pattern layers, gradient ids, palette variables, and more.

## Spec section

This issue implements the "Update tests" part of the Solution in `.scratch/turtle-shell-revision/spec.md`.

## Acceptance criteria

- `npm test -- test/pet-asset.test.ts` passes for the turtle
- All turtle sprite and hatchling contract checks pass

## Comments

Implemented: all 212 pet asset contract tests pass for the turtle. Full test suite (618 tests across 16 files) passes with no regressions.
