# 43: Add hats and scarfs to the pet layout system; implement one purchasable hat and one purchasable scarf

**What to build:** Extend the pet's overlay layout system to support head decorations (hats) and neck decorations (scarfs). Add SVG assets and CSS overlay positioning for a hat and a scarf (both in the closet close-up and on the room kitten), add one purchasable hat and one purchasable scarf as `kind: 'outfit'` catalog items, and make them purchasable/equippable from the closet like the existing sunglasses and shoes.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Add hat SVG asset (`public/assets/outfits/hat-*.svg`) and scarf SVG asset (`public/assets/outfits/scarf-*.svg`)
- [ ] Add CSS overlay positioning classes for the hat and scarf on the closet kitten (`.closet-overlay-*`) and on the room kitten (`.kitten-overlay-*`)
- [ ] Add one purchasable hat catalog item (`kind: 'outfit'`) and one purchasable scarf catalog item (`kind: 'outfit'`) to `config/game.json`
- [ ] Hat and scarf are purchasable and equippable from the closet (buy/wear/take off), like sunglasses and shoes
- [ ] Equipped hat and scarf render on the room kitten and the closet kitten
- [ ] Engine tests cover buying and equipping the hat and scarf
- [ ] Build and existing test suite pass with no regressions

## Comments
