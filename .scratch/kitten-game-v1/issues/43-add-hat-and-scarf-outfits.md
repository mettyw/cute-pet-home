# 43: Add hats and scarfs to the pet layout system; implement one purchasable hat and one purchasable scarf

**What to build:** Extend the pet's overlay layout system to support head decorations (hats) and neck decorations (scarfs). Add SVG assets and CSS overlay positioning for a hat and a scarf (both in the closet close-up and on the room kitten), add one purchasable hat and one purchasable scarf as `kind: 'outfit'` catalog items, and make them purchasable/equippable from the closet like the existing sunglasses and shoes.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Add hat SVG asset (`public/assets/outfits/hat-*.svg`) and scarf SVG asset (`public/assets/outfits/scarf-*.svg`)
- [x] Add CSS overlay positioning classes for the hat and scarf on the closet kitten (`.closet-overlay-*`) and on the room kitten (`.kitten-overlay-*`)
- [x] Add one purchasable hat catalog item (`kind: 'outfit'`) and one purchasable scarf catalog item (`kind: 'outfit'`) to `config/game.json`
- [x] Hat and scarf are purchasable and equippable from the closet (buy/wear/take off), like sunglasses and shoes
- [x] Equipped hat and scarf render on the room kitten and the closet kitten
- [x] Engine tests cover buying and equipping the hat and scarf
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented on branch `ticket/43-hat-scarf` (commit 7ef8f4e). Added `hat-beanie` (3 coins) and `scarf-cozy` (2 coins) as `kind: 'outfit'` catalog items with SVG assets, CSS overlay positioning for the closet and room kittens, and de/en item names. Buy/wear/take-off works through the existing closet flow. Engine tests in `test/shop.test.ts` and e2e tests in `test/e2e/game.spec.ts` cover buying, equipping, persistence, and insufficient coins.

Cleanup: restored the compact `public/config/game.json` formatting that the ticket commit had reformatted, refined the hat and scarf SVG shapes and overlay positions so they sit on the head and neck, and documented the new overlay anchors in `docs/layout-scheme.md`.
