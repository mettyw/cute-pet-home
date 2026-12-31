# 82: Add three 1-Coin accessories — a cute bow, cool sneakers, and funny googly glasses

**What to build:** Add three new wearable **Outfits** to the **Closet** — one cute, one cool, and one funny — each sold per **Pet** for 1 gold **Coin** (the game's existing coin currency, `price: 1`; no new currency or balance field). They follow `docs/art-style-guide.md` (anime kawaii, pastel palette, medium outfit detail: 1–2 gradients, clean shapes, one highlight, one small star/heart accent at most, darker-shade 2–3 unit outlines, never black, no text, no filters/raster/external fonts) and `docs/pet-assets.md` (every outfit fits every **Pet** through the shared overlay anchors). They reuse the existing Closet categories, card/action behavior, per-Pet ownership, category mutual exclusivity, walk/facing overlay motion, and save rules with no engine, UI, or save changes.

**Catalog entries** in `public/config/game.json` (append after the existing outfits; `kind: "outfit"`, `price: 1`, `position: { x: 0, y: 0 }`, `interaction: null`):
- `hat-bow` — category `hat` — cute: **Cute bow** / **Süße Schleife**
- `shoes-sneakers` — category `shoes` — cool: **Cool sneakers** / **Coole Turnschuhe**
- `sunglasses-googly` — category `sunglasses` — funny: **Funny googly glasses** / **Lustige Kulleraugen-Brille**

**i18n:** add the German and English item names above to `itemNames` in `src/i18n.ts`.

**Art assets** in `public/assets/outfits/` (super cute and polished, readable at Closet-card and pet-head size, rendered cleanly over every **Coat**):
- `hat-bow.svg` — `viewBox="0 0 60 40"`, cute: a plump pastel-pink ribbon bow centered on the head top between the ears — two soft rounded loops, a rounded center knot, two short rounded ribbon tails dipping down. One soft pink linear gradient (e.g. `#ffd6e0` → `#ff8fab`) with a darker rose outline (`#f06e93` / `#e0526f`, stroke 2–2.5, round joins), a tiny golden heart (or star) accent at the knot (`#ffd93d` with `#f0b429` outline), and a white top-left highlight. Prefix SVG ids with `bow-` (e.g. `bow-ribbon`). Must read clearly on light and dark coats.
- `shoes-sneakers.svg` — `viewBox="0 0 60 24"`, cool: a pair of chunky rounded sneakers placed at the same left/right positions as `shoes.svg` (left shoe around x 4–24, right shoe around x 36–56, y 3–20) so they cover both paws. Cool sky-blue-to-periwinkle gradient uppers (e.g. `#d6f0ff` → `#7fc8f5` or `#d4c4f8` → `#8a6fd0`) with a darker-shade outline (stroke 2–2.5), crisp white chunky sole and toe cap, a couple of simple white lace dashes, one small golden star accent on each shoe, and a white top-left highlight arc. Prefix SVG ids with `sneakers-`.
- `sunglasses-googly.svg` — `viewBox="0 0 60 24"`, funny: oversized round googly-eye glasses drawn on the same eye geometry as the other sunglasses so the eyes land on the pet's eyes when overlaid — two big white googly eyes inside playful pastel round frames (eyes centered at cx 15 and cx 45, cy 11.5, outer radius ~10.5, a small bridge arc between them and short temple arms to the edges). Each eye has a wobbly dark-brown pupil (e.g. `#4a3b32`, never black) offset in different directions (one up-left, one down-right) for a silly cross-eyed look, plus a tiny white pupil highlight; one pastel gradient for the frame (e.g. `#ffd6e0` → `#ff8fab` or the sky-blue accents) with a darker-shade outline (stroke 2–3), and one small golden star accent at the bridge. Prefix SVG ids with `googly-`.

**Overlay CSS** in `src/style.css` (both the room `.pet-overlay-<id>` and the Closet `.closet-overlay-<id>` rules, using the existing anchors and aspect ratios):
- `hat-bow`: room `width: 42%; top: 8.6%; left: 29%`; closet `width: 38%; top: 10%; left: 31%` (same box as `hat-beanie`, covering the head top band between the ears).
- `shoes-sneakers`: room `width: 40%; bottom: -1%; left: 30%`; closet `width: 33%; bottom: 0.5%; left: 33.5%` (same box as `shoes`, covering both paws).
- `sunglasses-googly`: room `width: 45%; top: 33.5%; left: 27.5%`; closet `width: 38%; top: 35%; left: 31.5%` (same box as `sunglasses-cute`, covering both eyes).

**Asset contract:** add `hat-bow: 'head'`, `shoes-sneakers: 'paws'`, and `sunglasses-googly: 'eyes'` to `OUTFIT_ANCHORS` in `test/pet-asset.test.ts` so the existing fit-every-outfit test checks the new overlays against every configured **Pet**.

**Closet behavior (already provided by existing code):** each item appears in its category (`hats`, `shoes`, `sunglasses`), shows the 1-Coin Buy action when unowned and the Wear/Take off toggle once owned, and is owned per **Pet**. Mutual exclusivity in each category works as before: wearing the bow takes off `hat-beanie`, wearing the sneakers takes off `shoes`, wearing the googly glasses takes off `sunglasses-cool` / `sunglasses-cute`; all three can be worn together. Equipped overlays render in the Room and Closet close-up (including the Makeup Mirror close-up), follow the walk cycle, facing mirror, and Super-happy hop, and persist across reloads like the other outfits.

**Spec:** `docs/pet-assets.md` — **Grown Pet sprite** (outfit overlays table: add rows for the bow, sneakers, and googly glasses with their sprite box and anchor); `docs/specs/closet-outfits.md` — **Closet** / **Outfits** (outfit roster now includes the cute bow, cool sneakers, and funny googly glasses; all fit every **Pet**, categories unchanged); `docs/specs/economy-catalog.md` — **Prices** / **Catalog** (Outfits bullet: the three additional 1-Coin outfits); `docs/specs/game-overview.md` — **Solution** (outfit list in the cosmetics sentence); `.scratch/kitten-game-v1/spec.md` — **User Stories** (add outfit stories if needed), **Implementation Decisions — Closet / Configuration** where the outfit roster or catalog contents are described. Spec delta: update these sections in the same commit as the implementation.

**Blocked by:** None (the Closet, categories, overlay anchors, and per-Pet outfit rules already exist).

**Status:** done

- [x] `hat-bow` (`hat`), `shoes-sneakers` (`shoes`), and `sunglasses-googly` (`sunglasses`) exist in `public/config/game.json` as `kind: "outfit"`, `price: 1`, `position: { x: 0, y: 0 }`, `interaction: null`
- [x] The German and English item names are added to `src/i18n.ts`
- [x] `hat-bow.svg`, `shoes-sneakers.svg`, and `sunglasses-googly.svg` exist under `public/assets/outfits/` with the specified viewBoxes and prefixed ids, following `docs/art-style-guide.md` (pastel gradients, darker-shade outlines never black, top-left highlight, one small star/heart accent at most, no text)
- [x] Room and Closet overlay CSS rules exist for all three ids at the specified anchor positions
- [x] `OUTFIT_ANCHORS` in `test/pet-asset.test.ts` maps the three ids to `head`, `paws`, and `eyes`; the asset contract test passes for every configured **Pet**
- [x] Each accessory appears in its Closet category, costs 1 **Coin**, can be bought per **Pet** (disabled at 0 Coins), equipped/taken off for free, and worn with the other categories' items
- [x] Wearing the bow replaces the beanie, the sneakers replace the shoes, and the googly glasses replace either sunglasses pair; all three can be worn at once
- [x] Bought/equipped state persists across reloads, and the overlays render in the Room and Closet close-up and follow walking/facing/Super-happy motion
- [x] Unit and Playwright e2e coverage confirms the 1-Coin purchase, closet/room overlays (`wearing-<id>` / `.pet-overlay-<id>`), category mutual exclusivity, and reload persistence for the three accessories
- [x] Specs and docs listed under **Spec** are updated in the same commit as the implementation
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments

Implemented: added three 1-Coin accessories (hat-bow, shoes-sneakers, sunglasses-googly) to config/game.json, added i18n names, created outfit SVG assets, added overlay CSS rules to style.css, updated OUTFIT_ANCHORS in pet-asset.test.ts, added e2e tests for purchase/mutual exclusivity/reload persistence, and updated specs (pet-assets.md, closet-outfits.md, economy-catalog.md, game-overview.md, kitten-game-v1/spec.md).
