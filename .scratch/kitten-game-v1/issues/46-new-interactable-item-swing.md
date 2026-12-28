# 46: New interactable item — a swing

**What to build:** Add a new interactable room item: a swing. It needs a swing SVG asset, a fixed position in the room, a purchase price in the shop catalog, and an interaction (e.g. "swing") so the kitten can play on it. The pet shall also be able to develop a desire for the swing (item desire), and fulfilling it makes the pet super-happy with hearts, like the sofa and trampoline.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Add swing SVG asset (`public/assets/items/swing.svg`)
- [ ] Add a swing catalog item (`kind: 'room'`, price, position, interaction: 'swing') to `public/config/game.json`
- [ ] The swing is purchasable in the shop and auto-places at its configured position on purchase
- [ ] Dragging the kitten onto the placed swing starts the swing interaction (animation)
- [ ] The swing is a candidate for item desire (`itemDesireCandidates` includes it when owned and placed)
- [ ] Fulfilling the swing desire triggers `showSuperHappy` + `showHearts`
- [ ] Optionally add a room prompt for the swing (e.g. "Try the swing!")
- [ ] Engine tests cover buying, placing, and interacting with the swing
- [ ] Build and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Pet behavior** (item desire candidates include the swing) and **Economy** (swing catalog item) in `.scratch/kitten-game-v1/spec.md`; add the swing to `docs/art-style-guide.md` room-item rules and `docs/layout-scheme.md` positions.
