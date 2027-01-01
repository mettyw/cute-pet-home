Status: done

## Summary

Remove the cat ears from the turtle's Hatchling (`public/assets/turtle-hatchling.svg`) and replace them with turtle-appropriate head features (small head ridges or bumps, no pointed triangles, no pink interiors).

## Spec section

This issue implements the "Remove the cat ears" part of the Solution in `.scratch/turtle-shell-revision/spec.md` for the Hatchling.

## Acceptance criteria

- The turtle hatchling has no pointed cat ears with pink interiors
- Head ridge groups replace the ear groups
- `test/pet-asset.test.ts` passes for the turtle hatchling

## Comments

Implemented: replaced pointed cat ear paths with small curved head-ridge shapes, removed pink interior fills (#ffb3cd), kept `ear-l`/`ear-r` classes and `turtle-hatch-`-prefixed clip paths. All 212 pet asset contract tests pass.
