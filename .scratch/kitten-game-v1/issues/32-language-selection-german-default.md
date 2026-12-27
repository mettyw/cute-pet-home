# 32: Language selection — German texts, German default, stored choice

**What to build:** Add a language selection to the game. All user-facing texts are extracted into translations, German texts are provided, German is the default language, and the player's choice is stored (e.g. in localStorage) and restored on reload. A language selector lets the player switch languages at runtime.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] All user-facing strings extracted from `src/ui/*.ts` and `src/main.ts` into a translation layer (keys + per-language values)
- [ ] German translations provided for every string; German is the default language
- [ ] Language selector UI (e.g. in the room or a settings area) lets the player switch languages at runtime
- [ ] Player's language choice stored (localStorage) and restored on reload; persists across sessions
- [ ] All UI updates immediately when the language is switched (no reload required)
- [ ] Engine remains language-agnostic (no user-facing strings in engine code)
- [ ] Build and existing test suite pass with no regressions

## Comments
