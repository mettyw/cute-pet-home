# ADR-0006: Versioned local save with migration

## Status

Accepted

## Context

Progress is stored in `localStorage` under `kitten-game-save`. The save shape grows as
features are added (cookies, desires, outfits), and a stale or corrupt save must never
crash the game or silently lose progress.

## Decision

`SaveState` carries a `version` field. `loadSave` parses the JSON, rejects unknown
versions, and runs a migration chain (`migrateSave`) that upgrades older versions to
the current one and fills newly added fields with safe defaults. `toSave` always writes
the current version. A corrupt save returns `null` and the game starts fresh.

## Consequences

- Adding a persisted field means bumping the version, adding a migration step, and
  adding a test that an old save loads with the new field defaulted.
- Unknown future versions are rejected rather than half-loaded.
- The save remains a plain JSON object; no server or export/import in this version.
