# 47: Accessory categories — wearing one excludes others in the same category

**What to build:** Group closet accessories into categories (e.g. sunglasses, hats, scarfs, shoes) and make wearing them mutually exclusive within a category: the pet cannot have two sunglasses, two hats, or two scarfs equipped at once. Equipping an accessory in a category automatically takes off any other equipped accessory in that category. The closet UI reflects the categories and the current equipped state per category.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Add a `category` field to outfit catalog items (e.g. 'sunglasses', 'hat', 'scarf', 'shoes') in `public/config/game.json`
- [ ] `equipOutfit` in `src/engine/shop.ts` unequips any other equipped outfit in the same category before equipping the new one
- [ ] Closet UI groups accessories by category and shows the equipped state per category (wear/take off toggles correctly with mutual exclusivity)
- [ ] The pet cannot have two accessories from the same category equipped simultaneously (room kitten and closet kitten both reflect this)
- [ ] Engine tests cover mutual exclusivity within accessory categories
- [ ] Build and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Closet** in `.scratch/kitten-game-v1/spec.md` (accessory categories are mutually exclusive) and add the `category` field to the `CatalogItem` type/config.
