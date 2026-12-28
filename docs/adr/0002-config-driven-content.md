# ADR-0002: Config-driven content and balance

## Status

Accepted

## Context

Gameplay numbers (stage ranges, prices, minigame parameters, pet behaviour timings,
catalog contents, room positions, prompts) must be tunable without touching code, and
the catalog must be data so new items are content, not features.

## Decision

One developer-maintained JSON file, `public/config/game.json`, holds all gameplay and
content data. It is fetched at startup and typed as `Config` in `src/engine/types.ts`.
The config is not editable in-game. Incidental code/CSS numbers stay in code.

## Consequences

- Adding a room item, outfit, prompt, or minigame tuning value is a config edit.
- `Config` and `game.json` must stay in sync; a config-shape test guards the required
  keys.
- New config sections require updating the `Config` type, the JSON, and the test
  fixtures that build a `Config` literal.
