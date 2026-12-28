# 32: Language selection — German texts, German default, stored choice

**What to build:** Add a language selection to the game. All user-facing texts are extracted into translations, German texts are provided, German is the default language, and the player's choice is stored (e.g. in localStorage) and restored on reload. A language selector lets the player switch languages at runtime.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] All user-facing strings extracted from `src/ui/*.ts` and `src/main.ts` into a translation layer (keys + per-language values)
- [x] German translations provided for every string; German is the default language
- [x] Language selector UI (e.g. in the room or a settings area) lets the player switch languages at runtime
- [x] Player's language choice stored (localStorage) and restored on reload; persists across sessions
- [x] All UI updates immediately when the language is switched (no reload required)
- [x] Engine remains language-agnostic (no user-facing strings in engine code)
- [x] Build and existing test suite pass with no regressions

## Comments

- Implemented in `b705130` + review fixes `a746728`, `df883d4` (worktree branch `ticket/32-language-selection`), integrated as `148c0ee`. `src/i18n.ts` holds the translation layer (de/en, German default, localStorage key `kitten-game-language`); language selector sits upper-right in the room; 6 new i18n engine tests.
- Merge with ticket 35 resolved: name label stays in the HUD row (localized), room drops its name label, language selector upper-right. E2e vite server now passes `--bypass-lock` (the live demo on 5173 holds Vite's project lock); layout test window selector uses `img[src$="window.svg"]` since alt text is localized. 100 engine + 14 e2e green, tsc clean.
