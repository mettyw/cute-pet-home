# Spec: Localization

**Status:** current

> Consolidates the i18n rules from the living game spec. Implements ADR-0007
> (i18n key table with German default).

## Overview

All user-facing strings live in `src/i18n.ts` with German and English translations. German
is the default. The player's language choice is stored in `localStorage` under
`kitten-game-language` and restored on reload; it is selected from the settings dialog.
The engine stays language-agnostic — it never contains user-facing strings.

## Translation keys

`translate(language, key)` returns the string. TypeScript enforces that every key exists
in both language tables. Adding a UI string means adding the key to both languages.

Item and toy names are also localized (`itemNames`/`toyNames` in `src/i18n.ts`).

## Language selection

Switching language re-renders the UI immediately; no reload required. The language
selector lives in the settings dialog (moved out of the HUD by ticket 62).
