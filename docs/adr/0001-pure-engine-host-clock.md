# ADR-0001: Pure headless engine with a host-injected clock

## Status

Accepted

## Context

The game rules (stage machine, timers, economy, minigames, desires) must be testable
without a browser and must never fast-forward when the tab is hidden or the device
sleeps. The UI is a thin DOM adapter that renders engine state and forwards player
intent.

## Decision

All game rules live in `src/engine/` as pure functions over an `EngineState` object.
The engine never reads the wall clock: the host calls `tick(state, seconds)` with a
clamped delta and calls `setPaused(state, true)` when the page is hidden. Randomness
is drawn inside the engine via `Math.random()` and recorded in the save where it must
survive a reload (tap target, feed target, baby duration).

## Consequences

- Engine tests inject ticks and assert observable state; no DOM or fake timers needed.
- The host is responsible for clamping frame deltas (0.25 s cap) and pausing on
  `visibilitychange`; a bug there is a host bug, not an engine bug.
- New timed mechanics must be expressed as `tick`-driven state, not `setTimeout`.
