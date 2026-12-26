# 07: Catalog and Room Items

**What to build:** The player opens a stable, fully visible catalog from the Room and buys Room Items with Coins: the sofa and trampoline at launch. A purchased item auto-appears at its fixed, authored position from the config; multiple items may share a position. Removing an item returns it to owned inventory for free. Everything bought stays owned forever.

**Blocked by:** 01 (Game shell: room, save, config), 05 (Memory minigame) — the player needs a way to earn Coins.

**Status:** ready-for-agent

- [ ] The catalog opens from the Room and shows every available item with its price; nothing is hidden or time-limited
- [ ] Buying the sofa or trampoline deducts its configured price (basic 1, most 2, standout 3) and auto-places the item at its fixed configured position
- [ ] Multiple items may occupy the same position
- [ ] Removing a placed item returns it to owned inventory for free; re-placing from inventory is also free
- [ ] Purchases are permanent; the save records owned and placed items and survives reload
- [ ] Engine tests verify: purchase flows, insufficient-coin rejection, auto-placement at configured positions, overlap allowance, free removal/re-place, and persistence
