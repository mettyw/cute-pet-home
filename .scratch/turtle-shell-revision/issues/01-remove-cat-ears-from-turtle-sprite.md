Status: done

## Summary

Remove the cat ears from the turtle's Grown Pet sprite (`public/assets/turtle.svg`) and replace them with turtle-appropriate head features (small head ridges or bumps, no pointed triangles, no pink interiors). The `ear-l` and `ear-r` classes are retained as head ridge groups inside the ear anchor boxes so the existing CSS ear-twitch animation continues to work.

## Spec section

This issue implements the "Remove the cat ears" part of the Solution in `.scratch/turtle-shell-revision/spec.md`.

## Acceptance criteria

- The turtle sprite has no pointed cat ears with pink interiors
- `ear-l` and `ear-r` classes are present as head ridge groups inside the ear anchor boxes
- `test/pet-asset.test.ts` passes for the turtle sprite (ear anchor boxes respected)

## Comments

Implemented: replaced pointed cat ear paths with small curved head-ridge shapes inside the ear anchor boxes, removed pink interior fills (#ffb3cd), kept `ear-l`/`ear-r` classes and `turtle-`-prefixed clip paths. All 212 pet asset contract tests pass.
