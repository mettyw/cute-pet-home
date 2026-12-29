# ADR-0008: Debug menu behind a GET parameter

## Status

Accepted

## Context

Developers need to jump to game states (grown pet, coins, cookies, reset) without
playing through the opening or editing localStorage by hand. The debug UI must never
appear in normal play or affect the save unless used.

## Decision

`isDebugEnabled(window.location.search)` checks for the `debug` query parameter. When
present, `src/ui/debug.ts` renders a panel into `#debug` with actions from
`src/engine/debug.ts` (add coins, add cookies, instant hatch, grow up, reset purchases)
and the shared `resetGame` action from `src/engine/engine.ts` (ticket 62). When absent,
the `#debug` container is removed from the DOM. Debug actions go through the normal save
path.

## Consequences

- Debug actions are engine functions and are unit-tested in `test/debug.test.ts`.
- The debug panel is not localized beyond the normal i18n keys.
- A hide button (ticket 48) can remove the panel for the session without a reload.
