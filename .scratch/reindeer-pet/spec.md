# Spec: Reindeer pet

**Status:** implemented

> This spec adds a third **Pet** (the reindeer) as a purchasable egg. It follows
> ADR-0002 (config-driven content), ADR-0003 (layered SVG assets), ADR-0006 (no save
> version bump needed for additive content), ADR-0007 (i18n), ADR-0010 (purchasable
> pet eggs, one of each pet), and ADR-0011 (wardrobe and per-pet outfits). Every ticket
> that changes behaviour must name the spec section it changes and ship the spec update
> in the same commit as the implementation (see `docs/agents/issue-tracker.md`). The
> main game spec is `.scratch/kitten-game-v1/spec.md`; the sections it changes are
> listed under **Spec delta** below.

## Problem Statement

The player can hatch a kitten from the free **Starter Egg** and buy a capybara egg in
the shop, but there is no reindeer **Pet** to hatch, dress, and care for. Players who
love cozy winter animals have no third **Pet** to save up for, and the shop's *Eggs*
category empties as soon as the capybara is bought.

## Solution

Add the reindeer as a third **Pet Definition** with its own **Grown Pet** sprite,
**Hatchling**, and egg, all drawn in the same anime-kawaii style and shared layout as
the kitten and capybara.

- **The reindeer egg is sold in the shop's *Eggs* category for 5 Coins.** It is always
  available and is not the starting **Pet**. Buying it adds the reindeer to the game in
  the egg stage under the existing rules of ADR-0010: each **Pet** exists at most once,
  and only one **Pet** at a time may be in the egg stage or the **Baby Stage**.
- **The reindeer grows up like every other Pet.** Its egg cracks and hatches, its
  **Hatchling** is fed through **Bottle Prompts**, and it becomes a **Grown Pet** that
  wanders the **Room** alongside the kitten and capybara.
- **It looks and feels like part of the family.** The **Grown Pet** reindeer has soft
  antlers, warm cream-and-tan fur, a rosy nose, glossy eyes, blush, and the shared
  expressions, walk cycle, **Desires**, **Super-happy** celebration, and **Snack**
  eating. Every existing outfit fits it and follows its animations.
- **It is content, not a new mechanic.** The reindeer's name, egg, **Hatchling**, and
  sprite come from its **Pet Definition**. It has its own name, **Closet**, and
  outfits like any other **Pet**, and existing saves keep everything and simply gain a
  new egg offer in the shop.

## User Stories

1. As a player, I want to buy a reindeer egg in the shop, so that I can hatch a new **Pet**.
2. As a player, I want the reindeer egg to cost 5 **Coins**, so that I can save up for it knowing its price.
3. As a player, I want the reindeer egg to look cute and match the kitten and capybara art, so that the shop feels consistent and cozy.
4. As a player, I want to tap the reindeer egg and see cracks appear, so that hatching it feels like hatching my other **Pets**.
5. As a player, I want to see a reindeer **Hatchling** sitting in its broken shell, so that the **Baby Stage** feels new and delightful.
6. As a player, I want **Bottle Prompts** to ask me to feed the reindeer **Hatchling**, so that growing it up works just like my other **Pets**.
7. As a player, I want the reindeer to grow into a **Grown Pet** that wanders the **Room**, so that it lives together with my kitten and capybara.
8. As a player, I want the reindeer to have a distinctive, soft kawaii look with antlers, so that I recognize it immediately as a reindeer.
9. As a player, I want the reindeer to show neutral, happy, very happy, and super-happy expressions, so that it feels as expressive as the other **Pets**.
10. As a player, I want the reindeer to walk with the shared walk cycle, face its direction of travel, and react to taps, so that it moves and plays like the other **Pets**.
11. As a player, I want the reindeer to develop **Desires** for **Snacks** and placed **Room Items**, so that caring for it feels rewarding.
12. As a player, I want my reindeer to become **Super-happy** with hearts when I fulfill a **Desire**, so that the celebration feels as joyful as with the kitten and capybara.
13. As a player, I want my reindeer to eat **Snacks** and play on **Room Items**, so that it participates in all the everyday play.
14. As a player, I want my reindeer to have its own cute default name and let me rename it, so that it feels like mine.
15. As a player, I want the reindeer to be called "Rentier" in German and "Reindeer" in English, so that the game speaks my language.
16. As a player, I want every existing outfit — sunglasses, hats, scarves, and shoes — to fit the reindeer, so that I can dress it in any look.
17. As a player, I want the reindeer's equipped outfits to follow its walk cycle and **Super-happy** hop, so that they stay aligned on its body.
18. As a player, I want the reindeer dropped on the **Wardrobe** to open the reindeer's own **Closet**, so that it is clear which **Pet** I am dressing.
19. As a player, I want outfits bought for the reindeer to belong to the reindeer only, so that each **Pet** keeps its own look.
20. As a player, I want the shop to hide the reindeer egg after I own the reindeer, so that I never pay for a duplicate.
21. As a player, I want the shop to stop me from buying the reindeer egg while another egg or **Hatchling** is waiting, so that I only grow one **Pet** at a time.
22. As a player, I want the shop to show the reindeer egg as disabled when I cannot afford it, so that I understand why I cannot buy it yet.
23. As a player, I want my reindeer to stay in the **Room** with its name, outfits, and position after a reload, so that nothing is lost.
24. As a player with an existing save, I want the reindeer egg to simply appear in the shop without losing my kitten, capybara, coins, or room, so that updating is seamless.
25. As a player, I want the reindeer to be available at any time of year rather than a limited-time offer, so that I can hatch it whenever I like.
26. As a developer, I want the reindeer to be only a **Pet Definition** plus SVG assets, so that no species-specific code is added to the engine.

## Implementation Decisions

- **Pet Definition.** Add a third entry to the config's pet list after the kitten and
  capybara: id `reindeer`, display name `Rentier` (German) and `Reindeer` (English),
  default names `Maple`, `Snowy`, `Pine`, `Clover`, `Juniper`, `Cocoa`, an
  `eggPrice` of `5`, and asset references for its **Grown Pet** sprite, **Hatchling**,
  and egg. The starting pet stays the kitten. The `Config` type and save schema do not
  change.
- **Grown Pet sprite.** A new layered SVG following `docs/art-style-guide.md` and the
  shared constraints in `docs/pet-assets.md`: `viewBox="0 0 120 120"`, the required
  groups and classes (`.tail`, `.paw-l`, `.paw-r`, `.ear-l`, `.ear-r`, `.eye`, and the
  four `.face.face-*` expressions), the shared eye, paw, tail, head, body, ear, and
  super-happy blush/sparkle anchors, and a tail on the right side. Art direction:
  anime-kawaii detail level with 3–5 gradients, warm cream-and-tan fur, soft rounded
  antlers, a rosy nose, glossy eyes with two highlights and eyebrows, cheek blush,
  chest fluff, paw pads, and 5–6 super-happy sparkles. Antlers and ears stay inside the
  shared head/ear zones so the hat and other outfit overlays still cover their anchors.
  Outlines use darker shades of the fill; one soft ground shadow; gradient ids are
  prefixed `rd-` so inlined Pet sprites never collide.
- **Hatchling.** A new SVG with `viewBox="0 0 120 120"`, a `.hatch` group for the bob
  animation, and `.eye` groups for blinking. A baby reindeer in a broken shell with
  small antler nubs, matching the reindeer's warm fur palette and the shared pet
  detail level, with unique gradient ids.
- **Egg.** A new SVG with `viewBox="0 0 100 120"`, an `.egg-body` group, and six
  `.cracks.cracks-1` … `.cracks-6` groups revealed progressively. A warm cream-tan
  shell with soft speckles and highlights matching the reindeer fur palette, cracks in
  a darker tan, with unique gradient ids.
- **Shop and economy.** The reindeer egg is listed in the *Eggs* category with its
  localized egg name and 5 **Coin** price. The existing `buyPetEgg` rules apply
  unchanged: no duplicate **Pet**, no purchase while another egg or **Hatchling** is
  waiting, no purchase without enough **Coins**. The category's "all pets owned"
  message appears only once the player owns the kitten, capybara, and reindeer.
- **Engine stays species-agnostic.** No engine, save, Room, HUD, Closet, or Wardrobe
  code changes. Hatching, the **Baby Stage**, growth, expressions, **Desires**,
  **Snack** feeding, **Room Item** play, naming, per-pet outfits, and persistence all
  resolve from the **Pet Definition** and the shared assets.
- **Localization.** The reindeer's display name and default names live in its **Pet
  Definition**; the egg name is derived through the existing localized egg-name helper
  ("Rentier-Ei" / "Reindeer egg"). No new translation keys are required.
- **Outfits.** All existing outfits fit the reindeer through the shared sprite anchors;
  outfits remain bought per **Pet** and equipped only in that **Pet**'s **Closet**
  (ADR-0011).
- **Persistence.** Save version stays 4 with no migration. Existing saves load
  unchanged and gain the reindeer as a purchasable egg; once bought, the reindeer is
  stored as another entry in the save's pet list.

## Testing Decisions

- **Good tests test external behavior, not implementation details.** Asset contract
  tests validate the published SVG structure and anchors; config tests validate the
  **Pet Definition** shape; browser tests drive the shop and **Room** through visible
  DOM and test ids and assert what the player sees.
- **Seam 1 — config + asset contract (existing, automatic).**
  `test/config.test.ts` and `test/pet-asset.test.ts` already iterate over every
  configured **Pet**. Adding the reindeer **Pet Definition** automatically verifies:
  unique id, localized display names, default names, asset references, a positive
  `eggPrice` for a non-starting **Pet**, the shared sprite viewBox/classes/expressions
  and anchors, outfit overlay coverage, egg cracks, **Hatchling** structure, and
  unique sprite gradient ids across **Pets**. No new asset test seam is needed.
- **Seam 2 — browser end-to-end (existing).** Add one focused test to
  `test/e2e/game.spec.ts`: with the kitten and capybara already grown, buy the
  reindeer egg from the *Eggs* category, verify the 5-**Coin** price and that the egg
  renders the reindeer egg asset, play through tapping, hatching, **Bottle Prompts**,
  and growth, and assert the grown `data-pet="reindeer"` **Pet** appears with its own
  sprite and Wardrobe name label alongside the other **Pets**' labels. The test captures the hatch naming
  prompt, checks its message and that its default name is one of the reindeer's
  `defaultNames`, and accepts a chosen name that the Wardrobe name label and saved pet record
  reflect. It then buys and equips an outfit in the reindeer's own **Closet** (asserting
  the outfit stays on the reindeer only), parks the reindeer at a known floor position
  and checks the save records it, and reloads to assert the chosen name, outfit, and
  saved position survive. Follow the existing capybara hatch-and-grow test's pattern of
  shortening the egg and baby config through route interception.
- **Existing e2e tests to update.** Update the test that pins the configured pet list
  to include the reindeer; update the eggs-shop tests that assume the capybara is the
  only purchasable egg or that buying the capybara empties the category, so they cover
  the reindeer egg being listed, disabled while busy or unaffordable, and remaining
  for sale after the capybara is bought.
- **No new engine unit tests.** The engine is already species-agnostic and its
  purchase, egg, **Baby Stage**, naming, **Desire**, **Closet**, and save behavior are
  covered with arbitrary configured **Pets**; the new **Pet Definition** adds no rule
  to test there.
- **Prior art.** The capybara asset contract, the "buy the capybara egg" and "bought
  capybara egg hatches and grows up beside the kitten" e2e tests, and the config shape
  test.

## Out of Scope

- Species-specific gameplay for the reindeer (stats, diets, antler growth, special
  **Desires**, or reindeer-only **Room Items**).
- New outfits or accessories made only for the reindeer; all existing outfits simply
  fit it.
- Changing the starting **Pet** or letting the player choose a different starting
  **Pet**.
- Removing a **Pet** (still governed by ADR-0010).
- Limited-time, seasonal, or event-gated availability; the reindeer egg is always for
  sale.
- Save version bump or migration; existing saves load unchanged.
- Additional **Pets** beyond the kitten, capybara, and reindeer.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` this feature changes:

- **Solution**: the shop also sells a reindeer egg for coins, and the reindeer hatches
  and grows up beside the kitten and capybara.
- **User Stories**: append the reindeer stories above.
- **Out of Scope**: the pet-types line becomes "Breeding or more pet types beyond the
  kitten, capybara, and reindeer."

## Further Notes

- Follow `docs/agents/adding-a-pet.md` for the implementation checklist and
  `docs/art-style-guide.md` for the asset requirements. The asset contract checks the
  reindeer automatically once it is in the config; the kitten's sprite remains the
  reference example.
- The reindeer has no holiday dependency: it is a permanent, always-available **Pet**
  consistent with the game's no-pressure, no-limited-time-content principle.
- Keep the shared anchors exact: the antlers are the reindeer's signature detail, but
  they must not push the ears, head, eyes, paws, or tail outside the boxes every
  outfit and animation relies on.
