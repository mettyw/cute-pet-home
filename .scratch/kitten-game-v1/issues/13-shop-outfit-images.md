# 13: Shop shows the outfit pictures

**What to build:** In the shop, both outfit cards (sunglasses and shoes) show broken-image placeholders: the shop renders every catalog item's picture from the room-items folder, but outfit pictures live in the outfits folder. Render each item's picture from the folder that matches its kind, so every shop card shows a picture.

**Blocked by:** None (can start immediately).

**Status:** wontfix

- [ ] The shop shows pictures for sunglasses and shoes
- [ ] Room-item pictures in the shop are unchanged
- [ ] The closet still shows outfit pictures correctly

## Comments

- Superseded by ticket 26 (closed `edcc3eb`): the shop no longer lists wearable outfits at all, so the broken outfit image paths (`assets/items/` instead of `assets/outfits/`) no longer render anywhere. Outfits are bought and shown in the closet, which already uses the correct paths.
