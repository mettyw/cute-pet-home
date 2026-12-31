# Spec: Multiple Pets of the same Pet Definition

**Status:** implemented

> Every ticket that changes behaviour must name the spec section it changes and ship
> the spec update in the same commit (see `docs/agents/issue-tracker.md`). This feature
> removes the rule that each **Pet Definition** can exist only once in the game. It amends
> the one-of-each rule of ADR-0010 and the already-owned receive guard of ADR-0016 while
> keeping their other rules, including the one-growing-**Pet**-at-a-time purchase rule
> and the last-**Pet** send guard.

## Problem Statement

The game currently allows only one **Pet** of each **Pet Definition** in a save: the
shop hides that animal's egg and refuses its purchase once an egg, **Hatchling**, or
**Grown Pet** of that definition exists, **Pet Exchange** refuses to receive a definition
any stage of which is already owned, and loading a save drops duplicate entries. A player
who wants two kittens, two capybaras, or another copy of a favourite animal cannot get
one, even though they can already keep several different animals together.

The restriction is also baked into the game's identity model: a saved **Pet** currently
uses its **Pet Definition** id as its own identity, so two **Pets** of the same definition
would collide in the save, the Room, the **Closet**, the **Makeup Mirror**, the
**Whistle chooser**, and **Pet Exchange**.

## Solution

Allow any number of **Pets** of the same **Pet Definition** to exist in a save. The shop
always offers every priced egg, buying it creates another independent **Pet** even when
the player already owns that animal, and receiving an **Exchange Code** for an already
owned animal creates another independent **Pet**. Saves keep every **Pet**, so duplicates
survive reloads and migrations.

Give every **Pet** a stable unique **Pet ID** distinct from its **Pet Definition** id.
Every per-**Pet** state and action targets that **Pet ID**, so two **Pets** of the same
definition have independent names, **Coats**, **Coat Section** choices, stages, progress,
outfits, positions, desires, motions, and controls. The shop's one-egg-or-**Hatchling**-
at-a-time rule, the rule that the last **Pet** cannot be sent, the **Exchange Code**
format, and all species-agnostic content rules stay unchanged.

## User Stories

1. As a player who already owns a kitten, I want the kitten egg to remain for sale in the shop's Eggs category, so that I can get another kitten.
2. As a player, I want every priced **Pet Definition**'s egg to stay listed regardless of how many of that animal I own, so that no egg silently disappears when I buy one.
3. As a player, I want buying an egg of an animal I already own in any stage to succeed once no egg or **Hatchling** is waiting, so that duplicates can be acquired like any other **Pet**.
4. As a player, I want each bought egg to create a fresh **Pet** with its own drawn **Coat** and its own egg and **Baby Stage** targets, so that a second same-animal **Pet** is not a clone of the first.
5. As a player on a fresh save, I want all priced eggs shown but disabled with the one-egg-at-a-time hint while my **Starter Egg** is waiting, including the starter's own animal, so that I understand why I cannot buy yet.
6. As a player, I want the one-growing-**Pet**-at-a-time rule kept for every animal kind, so that I still raise at most one egg or **Hatchling** at a time.
7. As a player, I want every egg disabled when I cannot afford it, so that prices and affordability stay clear.
8. As a player, I want a **Pet Definition** without a price to stay out of the shop, so that unpriced content remains unavailable.
9. As a player, I want to buy another egg of the same animal after its earlier egg has grown up, so that I can collect many copies over time.
10. As a player, I want no cap on how many **Pets** of one animal I can own, so that the removed restriction leaves no hidden limit.
11. As a player, I want the Eggs category never to claim I already own every pet while eggs are for sale, so that shop copy stays truthful.
12. As a player, I want a failed egg purchase to charge no **Coins** and a successful one to charge exactly the egg price, so that duplicate buying stays fair.
13. As a player, I want every **Pet** to have its own stable identity separate from its animal kind, so that two **Pets** of the same kind never overwrite or control each other.
14. As a player, I want my save to keep every **Pet** even when several share the same **Pet Definition**, so that reloading never deletes a duplicate.
15. As a player, I want each **Pet**'s identity to stay stable across reloads during a session, so that controls and open dialogs keep referring to the same individual **Pet**.
16. As a player, I want each duplicate's **Pet Name**, **Coat**, **Coat Section** colors, stage, egg/baby progress, position, outfits, desires, expressions, and interactions stored separately, so that each is a full individual.
17. As a player, I want default names drawn separately for each new **Pet**, so that two same-animal **Pets** can have different names.
18. As a player, I want duplicate **Pet Names** allowed, so that removing the ownership restriction adds no new naming restriction.
19. As a player, I want my **Pets** kept in acquisition order with the starter first, then bought and received **Pets**, so that chooser lists stay predictable.
20. As a player with an older save, I want migration to keep every **Pet** and all of its progress, so that upgrading loses nothing.
21. As a player with malformed saved **Pet** identity data, I want loading to repair missing or duplicate identities, so that the save still loads with distinct **Pets**.
22. As a player, I want all grown **Pets** of the same animal rendered in the **Room** at the same time, so that I can see my duplicates together.
23. As a player, I want each duplicate to wander, face directions, show expressions, develop **Desires**, and react independently, so that they feel like separate living pets.
24. As a player, I want tapping one duplicate to affect only that **Pet**, so that its neighbour does not react.
25. As a player, I want dragging one duplicate to move only that **Pet**, so that the other same-animal **Pets** stay where they are.
26. As a player, I want dropping a **Snack** on one duplicate to feed only that **Pet**, so that only the targeted **Pet** eats.
27. As a player, I want raising a dragged **Pet** or an interacting **Pet** above objects to apply to that exact duplicate, so that depth exceptions never leak to sibling **Pets**.
28. As a player, I want other **Pets** to still be blocked from a **Room Item** while any **Pet** plays with it, so that the existing item-sharing rule covers duplicates.
29. As a player, I want a newly hatched egg of an animal I already own to open my naming prompt exactly once for the new **Hatchling**, so that stage tracking distinguishes it from its grown sibling.
30. As a player using debug actions, I want grow-up, instant hatch, and delete-last-pet to work correctly with duplicates, so that debug tools stay useful.
31. As a player, I want the **Whistle chooser** to list every grown duplicate as its own option with its own **Coat**, name, and animal kind, so that I can choose the exact one to call.
32. As a player, I want calling one duplicate with the **Whistle** to walk only that **Pet** to the viewport centre, so that its same-animal sibling is not called.
33. As a player, I want a called duplicate that is outside the viewport to auto-move and enter from the correct side, so that **Pet Call** works for duplicates across a wide **Room**.
34. As a player, I want dropping one duplicate on the **Wardrobe** to open that exact **Pet**'s **Closet**, so that I buy and equip outfits for the right animal.
35. As a player, I want outfits bought and equipped for one duplicate to stay on that **Pet** only, so that two same-animal **Pets** have separate wardrobes.
36. As a player, I want renaming one duplicate to leave the names of all other **Pets** unchanged, so that names stay per **Pet**.
37. As a player, I want dropping one duplicate on the **Makeup Mirror** to edit only that **Pet**'s **Coat Sections**, so that its same-animal sibling keeps its colors.
38. As a player, I want two same-animal **Pets** with different **Coats** to render their own colors everywhere they appear, so that I can tell them apart in the **Room**, **Closet**, **Makeup Mirror**, choosers, and saves.
39. As a player, I want Cookie Jump to keep using the active grown **Pet** as before while showing its own **Coat**, so that the **Minigame** is unaffected by duplicates.
40. As a sender, I want the **Pet Exchange** send chooser to list every eligible grown duplicate as a separate option, so that I can pick the exact **Pet** to send.
41. As a sender, I want the open send screen to remember the exact duplicate I chose, so that redeeming removes only that individual.
42. As a player, I want the **Exchange Code** format and version unchanged and still carrying the animal kind, **Coat**, and **Pet Name**, so that existing codes, QR scanners, and links keep working.
43. As a receiver, I want an **Exchange Code** for an animal I already own in any stage to be accepted, so that I can receive a duplicate **Pet**.
44. As a receiver, I want a received duplicate to join the **Room** as a new independent **Pet** with a new identity, decoded **Coat** and name, no outfits, and fresh state, so that it never overwrites an existing **Pet**.
45. As a receiver, I want the false "you already have this pet" rejection and message removed, so that the UI explains only real code problems.
46. As a receiver, I want reopening the same **Exchange Code** or game link to receive another copy, so that reusable self-contained codes behave consistently without the removed ownership guard.
47. As a receiver raising an egg or **Hatchling** of the same animal, I want receiving a grown duplicate of that animal to remain allowed, so that the one-growing-**Pet** rule is unaffected.
48. As a sender, I want redeeming the **Thank-you Code** to remove only the chosen duplicate and add the thank-you **Coins** once, leaving any same-animal sibling and its outfits intact.
49. As a sender, I want the last remaining **Pet** to stay unsendable, so that I can never give away my only companion.
50. As a sender, I want eggs and **Hatchlings** of a duplicated animal to stay unlisted for sending, so that only grown **Pets** travel.
51. As a receiver, I want invalid codes, unsupported versions, unknown animals, and invalid **Coats** to keep rejecting with no state change, so that duplicate reception adds no new error gaps.
52. As a player, I want received duplicates to survive a reload independently, so that exchanges persist.
53. As a player with a version 8 save, I want migration to give every saved **Pet** a unique **Pet ID** and keep its **Pet Definition** reference, name, **Coat**, stage, position, progress, and outfits unchanged, so that upgrading is invisible.
54. As a player with a version 1–7 save, I want the full migration chain to reach version 9 with unique **Pet** identities, so that very old saves keep working.
55. As a player, I want a version 9 save containing duplicate animals to round-trip exactly with stable **Pet IDs** and separate states, so that saving and loading preserves everyone.
56. As a player, I want unknown future save versions rejected and corrupt saves to start fresh as before, so that existing persistence safety is unchanged.
57. As a player, I want deleting or sending a **Pet** never to cause a later **Pet** to reuse its identity, so that identity collisions cannot happen after removal.
58. As a player, I want resetting the game to return to one random **Starter Egg** with a clean identity counter, so that reset behaviour is unchanged.
59. As a player using German or English, I want the updated shop and exchange copy localized in both languages with outdated ownership claims removed, so that both languages stay consistent.
60. As a developer, I want removing ownership restrictions to require no config or asset changes and no species-specific rules, so that adding another **Pet Definition** stays pure content.
61. As a developer, I want the glossary, ADRs, architecture, and living specs to replace the one-of-each rule with the new identity and duplicate rules, so that future work does not reintroduce the restriction.
62. As a player with two identical-looking, identically named same-animal **Pets**, I want them still selectable as two separate buttons or options in acquisition order, so that I can still target either one.
63. As a player using a screen reader, I want every same-animal chooser option and close-up to keep its accessible name and animal kind, so that duplicates remain distinguishable in controls.
64. As a developer, I want **Pet IDs** exposed consistently on rendered **Pet** controls as a stable hook while species attributes remain, so that browser tests and UI targeting can select the exact duplicate.

## Implementation Decisions

### Identity and domain vocabulary

- Introduce **Pet ID**: the stable, unique identifier of one individual **Pet** in a save, distinct from its **Pet Definition** id. Two **Pets** of the same **Pet Definition** have different **Pet IDs**. The id is opaque to players and never displayed.
- Split the overloaded persisted **Pet** identity. In engine state and saved **Pets**, `id` becomes the unique **Pet ID** and a new `definitionId` field carries the **Pet Definition** id. Every existing species lookup (assets, display name, default names, allowed palettes/patterns, **Coat** resolution and section validation, `data-pet` species attributes, **Exchange Code** definition index) uses `definitionId`; every individual-**Pet** lookup and callback uses the **Pet ID**.
- **Pet ID** allocation uses a persisted monotonic counter on the engine state and save (`nextPetId`). Every creation path — fresh starter, bought egg, received **Pet Exchange** — allocates the next id and increments the counter. Within a save, ids are never reused after a **Pet** leaves by exchange or debug deletion; reset discards the save and starts a fresh save with a clean counter starting at 1. The exact text form is internal, for example `pet-1`, `pet-2`; only uniqueness and stability are contractual.
- The engine state's `pets` array remains the acquisition order: starter first, then bought and received **Pets** in order. Adding a duplicate appends a new entry; restoring preserves array order.
- Pet operations that act on one individual take a **Pet ID**, not a **Pet Definition** id: drag/tap/snack targeting, interaction ownership checks, **Coat Section** edits, **Closet** and **Makeup Mirror** targeting, **Whistle** callbacks, **Pet Exchange** send choice and redemption, and per-**Pet** UI session state. Egg purchases still take a **Pet Definition** id because they create a new **Pet** of that definition.
- Per-**Pet** session state in the host (wander/autonomous/call motion, active **Closet** **Pet**, active **Makeup Mirror** **Pet**, active **Exchange** send **Pet**, hatch-name-prompt stage snapshots, pointer-over slow-down, dragged **Pet** depth exception) is keyed by **Pet ID**. Existing species-level structures (loaded views, palette assets) stay keyed by **Pet Definition** id.
- Rendered **Pet** roots and **Pet** chooser options keep the existing species attribute (`data-pet` = **Pet Definition** id) and add a unique **Pet ID** attribute (`data-pet-id`) so drag, depth, dialog targeting, and browser tests can address one of several same-definition **Pets**. Close-up stages and **Pet** chooser avatars/buttons also expose the unique **Pet ID**. Accessible names and the order of options stay based on the **Pet**'s own name, **Pet Definition** display name, and acquisition order.
- Restoring a save never deduplicates by **Pet Definition** id: every saved entry becomes a **Pet** in order. An unknown or missing `definitionId` still falls back to the first configured **Pet Definition** per entry. A missing, empty, malformed, or duplicate **Pet ID** is replaced with a freshly allocated id, and the counter is raised above every restored **Pet** id so all restored **Pets** have distinct stable identities.
- **Pet Names** remain non-unique. Two **Pets** may share the same name, **Pet Definition**, and even **Coat**; they are still separate entries identified by **Pet ID**, listed in acquisition order, and selectable as separate controls.

### Shop and egg purchases

- Remove the ownership check from the egg purchase rule. Buying an egg succeeds when the **Pet Definition** exists in config, has an `eggPrice`, the player can afford it, and no **Pet** is currently in the egg stage or **Baby Stage**; it fails without charging otherwise. Ownership of one or many **Pets** of that definition — or any other definition — no longer blocks the purchase.
- Keep the one-growing-**Pet**-at-a-time rule unchanged: a purchase is refused while any egg or **Hatchling** is waiting, regardless of animal kind. The busy state and hint stay; affordability disabling stays; unpriced definitions remain unsold.
- A successful purchase deducts the price and appends a new egg at the **Hatch Center** start position with a new **Pet ID**, its `definitionId`, a freshly drawn **Coat** (base palette and pattern with all **Coat Section** choices equal to the drawn palette), freshly drawn tap and feed targets, empty outfits, and fresh session state. Buying the same definition again later draws independently and builds an independent **Pet**.
- The shop's Eggs category stops filtering out owned definitions. It lists every **Pet Definition** with an `eggPrice` every time the category renders, including the animal of the **Starter Egg**, current eggs/Hatchlings, and already grown duplicates. Each card keeps the existing egg art, animal name, price, Buy action, busy hint, and disabled rules.
- Remove the "you already have every pet" shop state and its localized copy. If a config has no priced **Pet Definition** at all, show a neutral localized empty-eggs-for-sale message instead of an ownership claim; no ownership-based empty state remains.
- Existing egg-card test ids stay by **Pet Definition** id (`catalog-egg-<definitionId>`, action and busy-hint ids), since there is one card per definition and multiple eggs are bought from the same card over time.

### Pet Exchange

- Remove the already-owned receive rejection. Receiving a valid **Exchange Code** or game link always adds a new independent **Grown Pet** at the **Hatch Center** start position with a new **Pet ID**, the decoded **Pet Definition** id as `definitionId`, the decoded **Coat** and **Pet Name**, zeroed egg/baby progress, no outfits, and fresh session state. It succeeds even if the same **Pet Definition** exists in any stage, including another grown **Pet** of the same definition, and while an egg or **Hatchling** is growing.
- Remove `already-owned` from the receive rejection result, the exchange UI error mapping, and both localized error tables. All other rejections stay and never change state: invalid code, unsupported version, unknown **Pet Definition**, invalid **Coat**.
- The **Exchange Code** format, version, capacity caps, encoding fields, and link/QR/scanner behavior stay exactly as they are. The code carries the **Pet Definition** index, **Coat**, and **Pet Name** — not a **Pet ID**. Since codes are self-contained and reusable, the same code may be received repeatedly and each reception creates another independent **Pet**; reopening the same link also receives another copy.
- Send eligibility rules stay: only grown **Pets** whose name/coat are encodable, and only while more than one **Pet** exists in total. Eligibility, `sendablePets`, `canSendPet`, the send chooser, and the open send screen are keyed by **Pet ID**; the send chooser lists every eligible grown **Pet** in acquisition order, including multiple entries for the same **Pet Definition**, each using its own **Coat**, name, and display name.
- The open send screen stores the chosen **Pet ID**. Redeeming a matching **Thank-you Code** removes exactly that **Pet** (its outfits vanish with it), adds the configured thank-you **Coins** atomically, and leaves same-definition siblings and every other save field unchanged. The held code must still decode to that **Pet**'s **Pet Definition** id and the supplied code must still equal the held code; mismatch, missing/reused pet, non-grown pet, and last-remaining-**Pet** rejections stay unchanged.

### Save schema and migration

- Bump the save version from 8 to 9. The current save holds the existing fields (`pets`, `coins`, `cookies`, `ownedItems`, `placedFurniture`, `completedPrompts`, `interactedItems`) plus the `nextPetId` counter. Each saved **Pet** holds its unique `id` (**Pet ID**), `definitionId` (**Pet Definition** id), and all existing saved fields (name, coat, stage, position, egg/baby progress, owned/equipped outfits). Session-only fields stay unsaved.
- Add a v8 → v9 migration step: for each saved **Pet** in order, copy its old `id` (the **Pet Definition** id) into `definitionId`, allocate a fresh unique **Pet ID**, and set `nextPetId` after the last allocated id. Preserve every other **Pet** field and every non-**Pet** field unchanged. If a hand-edited v8 save contains multiple entries with the same old id, migrate all of them; the migration never deduplicates. Older saves continue through the existing chain and then through v8 → v9.
- `toSave` always writes version 9 with **Pet IDs**, `definitionId` values, and the current `nextPetId` counter. Engine state created from a fresh save starts its starter egg with the first allocated **Pet ID** and the advanced counter; reset returns to that fresh state. Restoring preserves **Pet IDs** and all independent per-**Pet** state, and applies the identity repair rule for missing or duplicate ids.
- Debug actions continue to operate over the whole `pets` list: instant hatch and grow-up affect all non-grown **Pets**, purchase reset clears outfits on every **Pet**, and delete-last-pet removes the last acquired **Pet** while the counter keeps advancing so no later purchase or receipt reuses its **Pet ID**.

### Localization and documentation

- Remove the obsolete localized keys for "already have every pet" and "already have this pet" in both German and English; add a neutral localized no-eggs-for-sale copy if the priced-empty shop state is kept. Keep the one-egg-at-a-time hint, all other shop/exchange copy, and all other translations unchanged.
- Record the decision in the domain vocabulary and ADRs: add **Pet ID** to the glossary, remove the "can be bought once that **Pet** is not owned" wording from **Pet Definition**, and update **Pet Exchange** wording if it mentions unique ownership. Amend ADR-0010 to keep purchasable eggs and the one-growing-**Pet**-at-a-time rule while removing the one-of-each rule; amend ADR-0016 to remove the already-owned receive guard while keeping the code format, send/redeem handshake, and guards; update ADR-0013's consequence about hidden/unowned eggs. A new ADR may record the multiple-**Pets**-per-definition and **Pet ID** decision while referencing those amendments.
- Update the architecture document and living specs so the data model, save version/migration chain, **Pet Exchange** rules, shop egg rules, **Pet** lifecycle/coats notes, and adding-a-**Pet** guidance all reflect that multiple **Pets** of a **Pet Definition** are allowed and individually identified. No config schema, catalog data, pet assets, or palette/pattern limits change.

## Testing Decisions

- Good tests here assert observable behaviour through the existing public engine rules and the rendered browser UI, not private helper names or internal map structures. The core risk is identity cross-talk between two same-definition **Pets**, so tests should prove that duplicates can be acquired/received, both persist, and an action on one leaves the other unchanged, rather than merely asserting that a field named `definitionId` exists. Migration and save tests may assert the persisted version/shape because the save schema is an explicit contract.
- **Seams (confirmed with the user):** use the two existing seams only — the pure-engine Vitest suites and the Playwright browser e2e suite. No new test harness, no new DOM-unit layer, and no new config-shape or asset-contract seam are needed because config and art do not change.

### Seam 1 — existing pure-engine Vitest suites

Extend the existing shop, engine, save/storage, pet, checkout, debug, and exchange test suites (and their config fixtures) to cover:

- **Shop:** buying the same **Pet Definition** again while a grown copy exists succeeds and deducts its price; buying repeats across egg → hatchling → grown → next egg; the one-growing-**Pet** refusal still blocks all eggs while an egg or **Hatchling** waits, including the same definition; unpriced/unknown/insufficient-coin refusals and no-charge guarantees remain; every purchase gets a distinct **Pet ID** and independent coat/progress; acquisition order preserved.
- **Identity and per-Pet isolation:** two **Pets** of the same definition created via purchase or restore keep distinct **Pet IDs** and independent names, coats, **Coat Section** edits, outfits, stages, positions, and session state; per-**Pet** operations target only the requested **Pet ID**; lookups by **Pet ID** are unambiguous; acquisition order and the counter behave after delete/send/reset.
- **Save/migration:** a v8 save migrates to v9 with every **Pet** given a unique **Pet ID**, its `definitionId` preserved, and its name/coat/stage/position/progress/outfits and all non-**Pet** save fields unchanged; a hand-edited v8 save containing duplicate definitions keeps all entries; older v1–v7 saves still chain to v9; v9 round-trips duplicate definitions with stable ids and separate states; missing/duplicate ids on load are repaired uniquely; future versions still reject; corrupt saves still start fresh.
- **Exchange:** receiving a code for a definition already owned in egg, hatchling, or grown stage succeeds and adds an independent **Grown Pet** with a new **Pet ID**, fresh state, no outfits, and unchanged coins/items/cookies/other pets; receiving while a same-definition egg/Hatchling grows remains allowed; receiving the same code/link twice adds two copies; invalid/unsupported/unknown/invalid-coat rejections still change nothing; send eligibility, chooser data, and `canSendPet` use **Pet ID** and include duplicates; redeem removes only the chosen **Pet ID** and adds Coins once while siblings keep their outfits and state; last-**Pet** and non-grown guards remain; received duplicates survive round-trip.
- **Debug:** grow-up/instant hatch work over duplicate definitions; deleting the last **Pet** does not reuse its **Pet ID** on the next purchase; reset restores a single starter with a clean counter.
- Update existing engine test fixtures and assertions from the old definition-id-only saved shape to the new v9 shape, and change old tests that asserted duplicate purchase/receive rejection or the deduplicating restore into the new duplicate-allowed expectations.

### Seam 2 — existing Playwright browser e2e suite

Extend the existing browser tests, using the existing save seeding and room/UI test hooks plus the new unique **Pet ID** hook where two same-definition **Pets** must be targeted:

- **Shop:** the Eggs category keeps every priced egg card visible before and after buying; the starter's species card is present (busy-disabled while the starter egg waits); after buying and growing one copy, the same egg remains purchasable and a second same-definition grown **Pet** appears in the **Room** with its own **Coat** and name; buying a duplicate deducts Coins once, busy/unaffordable states and hints stay; the old "all pets owned" empty state and copy are gone.
- **Duplicates in the Room and dialogs:** two grown **Pets** of the same definition render as two elements with the species attribute and distinct **Pet ID** attributes; independently dragging, tapping, dropping a **Snack** on, calling via the **Whistle chooser**, opening the **Closet** (rename/outfits), opening the **Makeup Mirror** (coat section edit), and floor-depth/dragged exceptions target the chosen duplicate and leave the sibling unchanged; a newly bought second egg of the same definition hatches and opens the naming prompt once for the new **Hatchling**; the save round-trip after reload keeps both **Pets** and their distinct looks/states.
- **Exchange:** receiving an **Exchange Code** for an animal already owned (and while another same-definition pet exists) succeeds and shows the arrived **Grown Pet**; reopening the same code/link adds another copy instead of showing an already-owned error; the send chooser lists both same-definition grown **Pets** and choosing/redeeming one removes only that one, leaves the sibling visible with its outfits, and awards the thank-you **Coins**; all previously covered rejection screens except already-owned stay; both saves persist after reload.
- Update existing browser tests that assumed one **Pet** per definition: egg cards are no longer hidden after purchase or when owned, the "all pets owned" assertions are replaced, receive-already-owned expectations become successful duplicate receipts (including link reopen), save-version assertions move to 9, and test fixtures/helpers seed and read `definitionId`/**Pet IDs** correctly. Existing single-of-each-species tests should keep passing with the species attribute unchanged.
- Prior art: the multi-pet-prep engine/e2e pet-definition tests, the Pet Exchange two-context browser tests and codec/engine suite, the Makeup Mirror per-Pet coat-section tests, the Whistle multi-Pet independence tests, the Closet per-Pet outfit tests, and the existing shop egg tests.

## Out of Scope

- Removing the one-growing-**Pet**-at-a-time rule. At most one egg or **Hatchling** may wait, and the busy state/hint stay.
- Removing the last-**Pet** send guard or allowing eggs/**Hatchlings** to travel in a **Pet Exchange**.
- Changing the **Exchange Code** version, length, fields, capacity limits, QR/link/scanner behavior, or encoding a **Pet ID** in the code.
- Changing the fresh-save random starter draw, the starter being free, or reset behavior beyond allocating the new **Pet** identity/counter.
- Adding a new **Pet Definition**, pet art, config fields, config schema changes, catalog items, outfit behavior, or palette/pattern changes.
- Breeding, pet trading/swaps, a new pet-management screen, renaming species, or a player-facing "remove Pet" feature; existing debug delete and **Pet Exchange** send remain the only ways a **Pet** leaves.
- Enforcing unique **Pet Names** or changing the **Pet Name** length/alphabet rule.
- Changing **Room** layout, floor-depth ordering rules, item-blocking rules, **Desire** rules, or **Minigame** selection beyond making them target the exact **Pet ID**.
- Preventing a sender that never redeems from keeping its **Pet**, or making reusable **Exchange Codes** single-use; the existing cooperative exchange model and its duplicate-receipt consequence stand.

## Further Notes

- The saved **Pet** schema renames its old overloaded identity field: old saves keep the old value as `definitionId`, while the new `id` is a fresh **Pet ID**. Migration tests should cover both the normal single-Pet v8 save and a hand-edited v8 save with duplicate definitions so no entry is silently dropped.
- Because the **Exchange Code** does not encode an individual identity, two same-definition **Pets** with the same **Coat** and **Pet Name** produce the same code. That is acceptable: the code is reusable, receiving creates a new **Pet**, and the send flow keeps the chosen **Pet ID** in session state so redeeming removes only that individual.
- The `data-pet` species attribute stays for assets/coat styling and existing single-animal selectors; `data-pet-id` is the stable per-**Pet** hook for duplicate-aware UI and tests. The counter and **Pet IDs** are internal implementation identity, not player-facing content.
- Existing saves never contained duplicates under app rules, but migration should still preserve any duplicate entries present in a hand-edited v8 save; restoring must no longer deduplicate.
- Delete-last-pet and send removal must never roll back or reuse `nextPetId`, so identity stays monotonic within a save and reset creates a fresh state.

## Spec delta

This feature's implementation must ship the matching spec/documentation updates in the same commits:

- `GLOSSARY.md`: add **Pet ID**; update **Pet Definition** and **Pet Exchange** wording that assumes one of each **Pet**.
- ADR-0010 (remove one-of-each rule while retaining purchasable eggs and one-growing-**Pet**-at-a-time), ADR-0016 (remove already-owned receive guard; code format and guards otherwise unchanged), ADR-0013 (update hidden/unowned egg consequence), and optionally a new ADR for multiple **Pets** per **Pet Definition** and **Pet ID** identity.
- `docs/architecture.md`: ADR summary, **Pet** data model (`id`, `definitionId`, `nextPetId`), save version 9, **Pet Exchange** receive/send/redeem wording, and identity-sensitive module responsibilities.
- `docs/specs/economy-catalog.md`: **Pet eggs** rules (no one-of-each, always-listed priced eggs, retained busy rule and copy, truthful empty state).
- `docs/specs/pet-exchange.md`: no already-owned rejection, reusable-code duplicate receipt consequence, **Pet ID**-targeted sending/redemption, unchanged code format.
- `docs/specs/persistence-save.md`: save version 9 schema, per-**Pet** `id`/`definitionId`, `nextPetId`, v8 → v9 migration and identity repair.
- `docs/specs/pet-coats.md`, `docs/specs/game-overview.md`, and `docs/agents/adding-a-pet.md`: remove one-of-each/owned-egg claims and describe duplicate **Pets** as independent individuals with their own **Coats** and **Pet IDs**.
- Update all affected engine, shop, exchange, e2e, and i18n tests in the same changes; bump save-version fixtures to 9 and remove obsolete already-owned/all-pets-owned copy assertions.
