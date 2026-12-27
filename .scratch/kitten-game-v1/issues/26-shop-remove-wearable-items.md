# 26: Shop sells room items only; wearables purchasable from the wardrobe only

**What to build:** The shop currently lists every catalog item, including wearable outfits (sunglasses, shoes). Remove wearable items from the shop so they can only be bought from the wardrobe (closet). The shop should show room items only (bed, rug, window, toy, sofa, trampoline), while the closet keeps selling and equipping outfits.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Shop catalog filtered to room items only (`kind === 'room'`); wearable outfits no longer listed in the shop
- [x] Outfits remain purchasable and equippable from the wardrobe (closet) only
- [x] Buying a room item in the shop still places it and awards/removes coins as before
- [x] Closet behavior unchanged (buy/wear/take off outfits)
- [x] Engine tests cover that shop purchase is restricted to room items
- [x] Build and existing test suite pass with no regressions

## Comments

- Implemented in `99bfbe5` (subagent fix, reviewed directly): `buyRoomItem` added to the engine (rejects non-room items, delegates to `buyItem`); shop wiring uses it, closet keeps `buyItem`; `renderCatalog` filters to `kind === 'room'`. 4 new engine tests + 1 new e2e test (outfit cards absent from shop, closet path unchanged). Merged as `edcc3eb`.
- Supersedes ticket 13 (broken outfit images in the shop): the outfit cards are gone entirely, so the broken `assets/items/` image paths no longer render anywhere.
