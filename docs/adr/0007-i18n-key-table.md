# ADR-0007: i18n key table with German default

## Status

Accepted

## Context

The game must be playable in German (default) and English, with all user-facing text
translated and the choice persisted. The engine must stay language-agnostic.

## Decision

`src/i18n.ts` holds a typed translation table (`translations.de` / `translations.en`)
keyed by `TranslationKey`, plus localized item and toy names. `translate(language, key)`
returns the string. The selected language is stored in `localStorage` under
`kitten-game-language` and defaults to German. UI renderers receive the current
`Language` and translate at render time; the engine never contains user-facing strings.

## Consequences

- Adding a UI string means adding the key to both languages; TypeScript enforces the
  key exists in both tables.
- Adding an item or toy means adding its localized name to `itemNames`/`toyNames`.
- Switching language re-renders the UI immediately; no reload required.
