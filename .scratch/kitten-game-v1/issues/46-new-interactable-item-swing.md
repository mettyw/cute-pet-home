# 46: New interactable item — a swing

**What to build:** Add a new interactable room item: a swing. It needs a swing SVG asset, a fixed position in the room, a purchase price in the shop catalog, and an interaction (e.g. "swing") so the kitten can play on it. The pet shall also be able to develop a desire for the swing (item desire), and fulfilling it makes the pet super-happy with hearts, like the sofa and trampoline.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Add swing SVG asset (`public/assets/items/swing.svg`)
- [x] Add a swing catalog item (`kind: 'room'`, price, position, interaction: 'swing') to `public/config/game.json`
- [x] The swing is purchasable in the shop and auto-places at its configured position on purchase
- [x] Dragging the kitten onto the placed swing starts the swing interaction (animation)
- [x] The swing is a candidate for item desire (`itemDesireCandidates` includes it when owned and placed)
- [x] Fulfilling the swing desire triggers `showSuperHappy` + `showHearts`
- [x] Optionally add a room prompt for the swing (e.g. "Try the swing!")
- [x] Engine tests cover buying, placing, and interacting with the swing
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: `public/assets/items/swing.svg` (kawaii wooden swing per art style guide); `swing` catalog item (`kind: 'room'`, price 3, position x60/y74, width 30, `interaction: 'swing'`); `swing-ride` CSS animation on `data-interaction='swing'` (super-happy hop suppressed while swinging); i18n names (de/en) and `try-swing` room prompt; engine tests for buying/placing the swing and for the swing item desire (super-happy + hearts); e2e coverage for the swing prompt (own + interact) and prompt-card overlap.
- Spec delta (2026-12-28): update **Pet behavior** (item desire candidates include the swing) and **Economy** (swing catalog item) in `.scratch/kitten-game-v1/spec.md`; add the swing to `docs/art-style-guide.md` room-item rules and `docs/layout-scheme.md` positions.