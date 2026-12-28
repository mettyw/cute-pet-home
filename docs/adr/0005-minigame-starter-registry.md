# ADR-0005: Minigame starter registry

## Status

Accepted

## Context

The play button starts a random minigame, and new minigames (memory, cannon, and the
planned cookie-jump) must plug in without rewriting the entry point.

## Decision

Each minigame is a round type in `MinigameRound` (`src/engine/types.ts`) with its own
`start*Round`, completion check, and `complete*Round` function in
`src/engine/minigame.ts`. A `minigameStarters` array lists the starter functions;
`startRandomMinigame` picks one at random. Each minigame has a matching UI renderer in
`src/ui/`.

## Consequences

- Adding a minigame means: extend `MinigameKind`/`MinigameRound`, add start/complete
  functions, add the starter to `minigameStarters`, add a UI renderer, and wire it in
  `main.ts`'s `render()`.
- Every completed round awards exactly one coin via its `complete*Round` function.
- Engine tests cover each round's rules; e2e tests cover the coin award and reward
  animation.
