# Spec: Zebra pet

**Status:** implemented

> This spec adds a fourth **Pet** (the zebra) as a purchasable egg. It follows ADR-0002
> (config-driven content), ADR-0003 (layered SVG assets), ADR-0006 (no save version bump
> needed for additive content), ADR-0007 (i18n), ADR-0010 (purchasable pet eggs, one of
> each pet), ADR-0011 (wardrobe and per-pet outfits), and ADR-0013 (random starting pet).
> Every ticket that changes behaviour must name the spec section it changes and ship the
> spec update in the same commit as the implementation (see
> `docs/agents/issue-tracker.md`). The main game spec is `.scratch/kitten-game-v1/spec.md`;
> the sections it changes are listed under **Spec delta** below.

## Problem Statement

The player can hatch a kitten from the free **Starter Egg** and buy capybara and reindeer
eggs in the shop, but there is no zebra **Pet** to hatch, dress, and care for. Players who
love bold black-and-white stripes have no fourth **Pet** to save up for, and the shop's
*Eggs* category empties as soon as the reindeer is bought.

## Solution

Add the zebra as a fourth **Pet Definition** with its own **Grown Pet** sprite,
**Hatchling**, **Starter Egg**, palette definition asset, and **Coat** palettes and
patterns, all drawn in the same anime-kawaii style and shared layout as the kitten,
capybara, and reindeer.

- **The zebra egg is sold in the shop's *Eggs* category for 5 Coins.** It is always
  available and is not guaranteed to be the starting **Pet**. Buying it adds the zebra to
  the game in the egg stage under the existing rules of ADR-0010: each **Pet** exists at
  most once, and only one **Pet** at a time may be in the egg stage or the **Baby Stage**.
- **The zebra grows up like every other Pet.** Its egg cracks and hatches, its
  **Hatchling** is fed through **Bottle Prompts**, and it becomes a **Grown Pet** that
  wanders the **Room** alongside the other **Pets**.
- **It looks and feels like part of the family.** The **Grown Pet** zebra has a soft
  chalk-white and pastel coat, upright rounded ears, a short dark mane, a glossy-eyed
  kawaii face with blush, rosy nose, cream muzzle, paw pads, a tufted tail, and the shared
  expressions, walk cycle, **Desires**, **Super-happy** celebration, and **Snack** eating.
  Its **Coat** uses natural zebra palettes (`snow`, `savanna`, `dusk`, `dun`) and patterns
  (`plain`, bold `stripes`, dark `socks`, and a `dorsal` stripe), with clipped marking
  layers in both the **Grown Pet** and **Hatchling**. Every existing outfit fits it and
  follows its animations.
- **It is content, not a new mechanic.** The zebra's name, egg, **Hatchling**, sprite,
  palettes, and patterns come from its **Pet Definition** and its art assets. It has its
  own name, **Closet**, and outfits like any other **Pet**, and existing saves keep
  everything and simply gain a new egg offer in the shop.

## User Stories

1. As a player, I want to buy a zebra egg in the shop, so that I can hatch a new **Pet**.
2. As a player, I want the zebra egg to cost 5 **Coins**, so that I can save up for it knowing its price.
3. As a player, I want the zebra egg to look cute and match the other pets' art, so that the shop feels consistent and cozy.
4. As a player, I want to tap the zebra egg and see cracks appear, so that hatching it feels like hatching my other **Pets**.
5. As a player, I want to see a zebra **Hatchling** sitting in its broken shell, so that the **Baby Stage** feels new and delightful.
6. As a player, I want **Bottle Prompts** to ask me to feed the zebra **Hatchling**, so that growing it up works just like my other **Pets**.
7. As a player, I want the zebra to grow into a **Grown Pet** that wanders the **Room**, so that it lives together with my other **Pets**.
8. As a player, I want the zebra to have a distinctive, soft kawaii look with bold stripes and a dark mane, so that I recognize it immediately as a zebra.
9. As a player, I want the zebra to show neutral, happy, very happy, and super-happy expressions, so that it feels as expressive as the other **Pets**.
10. As a player, I want the zebra to walk with the shared walk cycle, face its direction of travel, and react to taps, so that it moves and plays like the other **Pets**.
11. As a player, I want the zebra to develop **Desires** for **Snacks** and placed **Room Items**, so that caring for it feels rewarding.
12. As a player, I want my zebra to become **Super-happy** with hearts when I fulfill a **Desire**, so that the celebration feels as joyful as with my other **Pets**.
13. As a player, I want my zebra to eat **Snacks** and play on **Room Items**, so that it participates in all the everyday play.
14. As a player, I want my zebra to have its own cute default name and let me rename it, so that it feels like mine.
15. As a player, I want the zebra to be called "Zebra" in German and English, so that the game speaks my language.
16. As a player, I want every existing outfit — sunglasses, hats, scarves, and shoes — to fit the zebra, so that I can dress it in any look.
17. As a player, I want the zebra's equipped outfits to follow its walk cycle and **Super-happy** hop, so that they stay aligned on its body.
18. As a player, I want the zebra dropped on the **Wardrobe** to open the zebra's own **Closet**, so that it is clear which **Pet** I am dressing.
19. As a player, I want outfits bought for the zebra to belong to the zebra only, so that each **Pet** keeps its own look.
20. As a player, I want the shop to hide the zebra egg after I own the zebra, so that I never pay for a duplicate.
21. As a player, I want the shop to stop me from buying the zebra egg while another egg or **Hatchling** is waiting, so that I only grow one **Pet** at a time.
22. As a player, I want the shop to show the zebra egg as disabled when I cannot afford it, so that I understand why I cannot buy it yet.
23. As a player, I want my zebra to stay in the **Room** with its name, outfits, and position after a reload, so that nothing is lost.
24. As a player with an existing save, I want the zebra egg to simply appear in the shop without losing my other **Pets**, coins, or room, so that updating is seamless.
25. As a player, I want the zebra to be available at any time rather than a limited-time offer, so that I can hatch it whenever I like.
26. As a player, I want the zebra to draw from its own natural palettes and patterns, so that every zebra looks like a distinct, animal-appropriate individual.
27. As a developer, I want the zebra to be only a **Pet Definition** plus SVG assets and a palette definition asset, so that no species-specific code is added to the engine.

## Implementation Decisions

- **Pet Definition.** Append a fourth entry to the config's pet list after the reindeer:
  id `zebra`, display name `Zebra` (German and English), default names `Ziggy`, `Zara`,
  `Zuri`, `Stella`, `Pepper`, `Domino`, palettes `snow`, `savanna`, `dusk`, `dun`,
  patterns `plain`, `stripes`, `socks`, `dorsal`, `eggPrice` 5, and asset references for
  its **Grown Pet** sprite, **Hatchling**, egg, and palette definition asset. The kitten
  remains the first configured **Pet** and the fallback default; the `Config` type and save
  schema do not change.
- **Grown Pet sprite.** A new layered SVG following `docs/art-style-guide.md` and
  `docs/pet-assets.md`: `viewBox="0 0 120 120"`, the required groups and classes (`.tail`,
  `.paw-l`, `.paw-r`, `.ear-l`, `.ear-r`, `.eye`, and the four `.face.face-*` expressions),
  and the shared eye, paw, tail, head, body, ear, and super-happy blush/sparkle anchors.
  Art direction: anime-kawaii detail level with a chalk-white coat, upright rounded ears,
  a short dark mane and tufted dark tail tip, a cream muzzle, glossy eyes with two
  highlights and eyebrows, cheek blush, paw pads, and 5–6 super-happy sparkles. Outlines
  use darker shades of the coat; one soft ground shadow; gradient ids are prefixed `zb-`,
  and pattern/clip ids are prefixed `zebra-`.
- **Coat palettes and patterns.** `zebra-palettes.json` maps `snow` (default),
  `savanna`, `dusk`, and `dun` to all seven palette roles with warm, animal-appropriate
  colors and readable marking contrast. The sprite and **Hatchling** each carry clipped,
  hidden marking layers for `stripes`, `socks`, and `dorsal`, painted only with the
  `marking` role; `plain` has no layer. `src/style.css` gains reveal selectors for the new
  pattern ids `stripes` and `dorsal` (`socks` already has one).
- **Hatchling.** A new SVG with `viewBox="0 0 120 120"`, a `.hatch` group for the bob
  animation, `.eye` groups for blinking, and the same coat contract with `zebra-`-prefixed
  hatch clips and pattern layers. A baby zebra with upright ears, a dark mane tuft, and a
  broken ivory shell with soft zebra-stripe details.
- **Egg.** A new SVG with `viewBox="0 0 100 120"`, an `.egg-body` group, and six
  `.cracks.cracks-1` … `.cracks-6` groups revealed progressively. An ivory shell with soft
  charcoal zebra-stripe bands, speckles, and highlights, with a unique `zb-egg-shell`
  gradient id.
- **Shop and economy.** The zebra egg is listed in the *Eggs* category with its localized
  egg name and 5 **Coin** price. The existing `buyPetEgg` rules apply unchanged. The
  category's "all pets owned" message appears only once the player owns the kitten,
  capybara, reindeer, and zebra.
- **Engine stays species-agnostic.** No engine, save, Room, HUD, Closet, or Wardrobe code
  changes. Hatching, the **Baby Stage**, growth, expressions, **Desires**, **Snack**
  feeding, **Room Item** play, naming, per-pet outfits, **Coat** draws, and persistence
  all resolve from the **Pet Definition** and the shared assets.
- **Localization.** The zebra's display name and default names live in its **Pet
  Definition**; the egg name is derived through the existing localized egg-name helper
  ("Zebra-Ei" / "Zebra egg"). No new translation keys are required.
- **Outfits.** All existing outfits fit the zebra through the shared sprite anchors;
  outfits remain bought per **Pet** and equipped only in that **Pet**'s **Closet**
  (ADR-0011).
- **Persistence.** Save version stays 5 with no migration. Existing saves load unchanged
  and gain the zebra as a purchasable egg; once bought, the zebra is stored as another
  entry in the save's pet list with its own **Coat**.

## Testing Decisions

- **Good tests test external behavior, not implementation details.** Asset contract
  tests validate the published SVG structure and anchors; config tests validate the
  **Pet Definition** shape; browser tests drive the shop and **Room** through visible
  DOM and test ids and assert what the player sees.
- **Seam 1 — config + asset contract (existing, automatic).**
  `test/config.test.ts` and `test/pet-asset.test.ts` iterate over every configured
  **Pet**. Adding the zebra **Pet Definition** automatically verifies unique id, localized
  display names, default names, asset references, positive `eggPrice`, shared sprite
  galleries and anchors, outfit overlay coverage, egg cracks, **Hatchling** structure,
  palette roles and contrast, pattern layers, and globally unique asset ids.
- **Seam 2 — browser end-to-end (existing, extended).** Update the pinned configured pet
  list and the eggs-category tests to account for the zebra egg (listed, priced, disabled
  while busy or unaffordable, and remaining for sale after the capybara/reindeer is
  bought). Add one focused test mirroring the reindeer purchase flow: seed the kitten,
  capybara, and reindeer as grown, buy the zebra egg for 5 **Coins** and verify the
  *Eggs* category then shows the all-owned message, hatch and feed the zebra, assert the
  grown `data-pet="zebra"` **Pet** renders its own sprite and Wardrobe name label alongside the other
  **Pets**' labels with a coat from its own lists, buy and equip an outfit in the zebra's own
  **Closet**, park it at a known position, and reload to verify its name, outfit, and
  position persist.
- **No new engine unit tests.** The engine is already species-agnostic and its purchase,
  egg, **Baby Stage**, naming, **Desire**, **Closet**, and save behavior are covered with
  arbitrary configured **Pets**; the new **Pet Definition** adds no rule to test there.

## Out of Scope

- Species-specific gameplay for the zebra (stats, diets, special **Desires**, or
  zebra-only **Room Items**).
- New outfits or accessories made only for the zebra; all existing outfits simply fit it.
- Changing the starting **Pet** rules or letting the player choose a different starting
  **Pet**.
- Changing the **Coat** selection rules, adding a coat picker, or removing a **Pet**
  (still governed by ADR-0010).
- Limited-time, seasonal, or event-gated availability; the zebra egg is always for sale.
- Save version bump or migration; existing saves load unchanged.
- Additional **Pets** beyond the kitten, capybara, reindeer, and zebra.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` this feature changes:

- **Solution**: the list of available pets includes the zebra, and the shop sells a
  zebra egg for coins.
- **User Stories**: story 111 includes the zebra among the species with their own color
  themes; the zebra stories 153–178 are appended.
- **Implementation Decisions → Configuration**: the shipped animals list adds zebra
  palettes and patterns.
- **Out of Scope**: the pet-types line becomes "Breeding or more pet types beyond the
  kitten, capybara, reindeer, and zebra."

## Further Notes

- Follow `docs/agents/adding-a-pet.md` for the implementation checklist and
  `docs/art-style-guide.md` for the asset requirements.
- The zebra has no limited-time dependency: it is a permanent, always-available **Pet**
  consistent with the game's no-pressure, no-limited-time-content principle.
- The zebra's iconic stripes are its primary **Pattern**; the clean `plain` base art keeps
  the dark mane, tail tuft, upright ears, and kawaii horse-like face readable on its own.
