# Spec: Debug menu

**Status:** current

> Consolidates the debug menu rules from the living game spec. Implements ADR-0008
> (debug menu behind a GET parameter).

## Overview

A developer debug menu is shown only when the `?debug` GET parameter is present. It is
absent from normal play and does not affect the save unless an action is used.

## Actions

The debug menu offers:
- Add coins
- Add cookies
- Instant hatch
- Grow up
- Reset purchases
- Reset game

Debug actions go through the normal save path. A hide button (ticket 48) can remove the
panel for the session without a reload.

## Debug panel

`isDebugEnabled(window.location.search)` checks for the `debug` query parameter. When
present, `src/ui/debug.ts` renders a panel into `#debug`. When absent, the `#debug`
container is removed from the DOM.
