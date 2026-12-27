# 26: Shop sells room items only; wearables purchasable from the wardrobe only

**What to build:** The shop currently lists every catalog item, including wearable outfits (sunglasses, shoes). Remove wearable items from the shop so they can only be bought from the wardrobe (closet). The shop should show room items only (bed, rug, window, toy, sofa, trampoline), while the closet keeps selling and equipping outfits.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Shop catalog filtered to room items only (`kind === 'room'`); wearable outfits no longer listed in the shop
- [ ] Outfits remain purchasable and equippable from the wardrobe (closet) only
- [ ] Buying a room item in the shop still places it and awards/removes coins as before
- [ ] Closet behavior unchanged (buy/wear/take off outfits)
- [ ] Engine tests cover that shop purchase is restricted to room items
- [ ] Build and existing test suite pass with no regressions

## Comments
