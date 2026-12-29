# 52: Size interactable room objects from the Pet with a 120 cm child reference

**What to build:** The interactable room objects — sofa, trampoline, swing, and the Wardrobe fixture — are too small relative to the Grown Pet and read as doll furniture in a room meant to feel child-sized. Resize them from the Grown Pet's rendered sprite size using a 120 cm child as the real-world scale reference, with the couch as the anchor piece. Then re-space their fixed positions so the larger objects fit on the floor without overlapping. Record the scale contract in the design spec and docs so every future Room Item is sized the same way. Non-interactable items (rug, window), the Pet, and consumables stay out of scope.

**Blocked by:** None (can start immediately).

**Status:** done

## Scale reference

- Let `P` be the Grown Pet's rendered sprite width (and height, since the sprite is 1:1): `27.5cqw` on mobile, `22cqw` at desktop (`min-width: 720px`). Use the same pet-size variable for `.pet-wrap` and for furniture widths so item-to-pet proportions stay constant across breakpoints.
- For real-world scale, treat one pet sprite height as about **60 cm**; a **120 cm child** is therefore **2P** tall.
- The **couch (sofa) is the reference object**: a child-sized two-seater is about **120 cm wide × 60–65 cm tall**. Sizing the padded `sofa.svg` (viewBox 140×80; visible body 120×62 units) so the visible couch is 120 cm wide gives a rendered image width of **2.33P** (visible ≈2.0P × 1.03P = 120 × 62 cm).
- Size the other interactables against the same child reference and couch:

| Object | Real-world target | Rendered image width (`width` in pet units) | Desktop cqw (`P=22`) | Mobile cqw (`P=27.5`) | Today (`cqw` / ratio to pet) |
|--------|-------------------|--------------------------------------------|----------------------|-----------------------|------------------------------|
| Sofa (reference) | ~120 cm wide × 60–65 cm tall | **2.33P** | ~51.3cqw | ~64.2cqw | 40cqw / 1.82P desktop, 1.45P mobile |
| Trampoline | ~120 cm mat diameter, ~60 cm tall | **2.3P** | ~50.6cqw | ~63.3cqw | 37.5cqw / 1.70P desktop, 1.36P mobile |
| Swing | ~130–140 cm wide × ~105 cm tall, seat ~35 cm | **2.4P** | ~52.8cqw | ~66.0cqw | 30cqw / 1.36P desktop, 1.09P mobile |
| Wardrobe | ~145–150 cm tall × ~100–110 cm wide | **2.15P** | ~47.3cqw | ~59.1cqw | 22cqw / 1.0P desktop, 0.8P mobile |

The pet-relative unit is the source of truth; the cqw columns are the resulting rendered sizes. The total rendered width of all four items is ~9.2P, which fits across the 3×-wide room (~10.9P on mobile, ~13.6P on desktop) with room for gaps.

## Acceptance criteria

- [x] Introduce a single pet-size unit (`--pet-size`, `27.5cqw` mobile / `22cqw` desktop) used by `.pet-wrap` and for furniture sizing; catalog `width` becomes a multiple of the Grown Pet's sprite width (e.g. sofa `2.33`, trampoline `2.3`, swing `2.4`, wardrobe `2.15`), not `cqw`.
- [x] Update `src/ui/room.ts` and the `CatalogItem.width` type comment/default so catalog furniture renders at `width × pet size`; non-interactable fallbacks (rug, window) keep their current sizes.
- [x] Sofa, trampoline, swing, and Wardrobe render at the target sizes from the table on both phone (390×844) and desktop (1280×720), staying proportionally sized to the Grown Pet.
- [x] Re-space the fixed positions so all four enlarged interactables sit on the floor without overlapping each other at phone and desktop sizes and stay inside the room bounds (watch the tall Wardrobe on short desktop viewports). Suggested positions: trampoline `x≈12.5, y=78`; swing `x≈38, y=74`; sofa `x≈63.7, y=66`; wardrobe `x≈88, y≈68`.
- [x] Existing interactions still line up with the larger art: pet naps visibly on the sofa, bounces on the trampoline, rides the swing, and dropping on the Wardrobe still opens the Closet. Adjust interaction offsets/positions if an animation no longer meets its object.
- [x] Update tests: adjust existing position/spot assertions, add a config test for positive pet-relative widths, and add an e2e check (phone + desktop) that each interactable is at least ~2× the pet sprite width (Wardrobe tall/wide as tabled), stays within the room, and does not overlap the other placed interactables horizontally.
- [x] Update the docs below with the scale contract, reference table, and future-item guidance.
- [x] Build and existing test suite pass with no regressions.

## Docs to update

- [x] `.scratch/kitten-game-v1/spec.md` — **Room** (interactable objects sized in pet units from the 120 cm child/couch reference; fixed positions re-spaced), **Configuration** (catalog `width` is in Grown Pet widths, derived from the scale reference), and **Graphics and animation** (room item sizing follows the layout scale doc).
- [x] `docs/layout-scheme.md` — add an "Interactable object scale" section with the 120 cm child / pet = 60 cm reference, couch anchor, target table, pet-unit width mechanism, and position guidance; fix the "Sprite/furniture sizes" bullet that currently says catalog `width` is `cqw`.
- [x] `docs/art-style-guide.md` — add swing and wardrobe to the Room items list; replace the stale checklist line "room items ~18–40% of room width" with the scale table reference; note that visible artwork (not viewBox padding) determines perceived size.
- [x] `docs/pet-assets.md` — note that the Grown Pet sprite width is also the sizing unit for room objects (link to `docs/layout-scheme.md`).
- [x] Add `docs/adr/0012-room-item-scale-reference.md` (next free ADR number) recording the decision: pet-relative item sizing, the 60 cm pet / 120 cm child scale assumption, couch as reference, and that new Room Items must derive their size from this reference.

**Spec delta:** `.scratch/kitten-game-v1/spec.md` — **Room**, **Configuration**, **Graphics and animation** (named above; ship with the implementation commit).

## Comments

- Today the interactable widths are arbitrary viewport `cqw` values (sofa 40, trampoline 37.5, swing 30, wardrobe 22). At desktop the visible sofa is only ~94 cm wide/equivalent and shorter than the pet; the wardrobe is barely one pet wide, and on mobile the 25% larger pet makes furniture look even smaller. Sizing in pet units fixes both the absolute scale and the phone/desktop ratio drift.
- Related history: ticket 25 converted furniture to `cqw`; tickets `ec1fb5e` and `65e1bbc` previously enlarged sofa/trampoline ad hoc; ticket 36 checked furniture overlap before the starter toy was removed. `docs/art-style-guide.md` checklist still carries the old "18–40% of room width" wording.
- Implemented in `fcb43a6` (merged in `90c424c`): `--pet-size` is the single pet-relative unit, catalog `width` became a multiple of the Grown Pet's sprite width (sofa `2.33`, trampoline `2.3`, swing `2.4`, wardrobe `2.15`), fixed positions were re-spaced, and `docs/adr/0012-room-item-scale-reference.md` records the decision. The ticket file was stranded on `ticket/58-consolidate-agent-docs` and reaches `main` in the ticket 58 merge (`6064b37`); the remaining doc touch-ups (`docs/layout-scheme.md` bullet, `docs/pet-assets.md` sizing note, `docs/art-style-guide.md` swing/wardrobe list) ship in the follow-up cleanup commit.
