# Architecture — cute-pet-home

This document is the single source of truth for the game's architecture. It consolidates
the ADRs in `docs/adr/`, the design decisions in `.scratch/*/spec.md`, and the domain
vocabulary in `GLOSSARY.md`. When an ADR or spec changes, this document must be updated
in the same commit.

## 1. System overview

**cute-pet-home** is a solo, kawaii 2D browser game for children. The player hatches a
pet from a free starter egg, cares for it through a hatchling stage, then keeps a
permanently grown pet that wanders a cozy, customizable room. The player earns coins by
playing short minigames and spends them on cosmetics (pet outfits, room items, pet eggs,
cookies). There is no monetization, no accounts, no chat, no analytics, and no
time-limited content.

### Core principles

- **No monetization pressure:** no decay, streaks, scarcity, caps, ads, or paid currency.
- **Active-play time only:** timers advance only while the page is visible; closing the
  game loses nothing.
- **Species-agnostic engine:** game rules never branch on pet species. New pets are pure
  content (a Pet Definition plus SVG assets).
- **Config-driven content:** all gameplay numbers and content live in
  `public/config/game.json`, loaded at startup and not editable in-game.
- **Local-first persistence:** saves live in browser `localStorage`; no server, no
  accounts, no general export/import. A **Pet Exchange** moves one **Grown Pet** directly
  between two devices through a self-contained **Exchange Code** (ADR-0016); the send QR
  encodes a game link built from the current page URL carrying the code, so opening it
  receives the **Pet** directly.

## 2. Module structure

```
src/
  engine/          Headless, pure game rules (testable without a browser)
    engine.ts      Engine state, createEngine, tick, resetGame, save/load
    pet.ts         Pet stage machine, Pet ID allocation/validation/repair, coat draw/resolution/section rules, wander, Pet Call planning, interaction, desire, expression
    shop.ts        Purchases: room items, pet eggs, outfits, cookies
    exchange.ts    Exchange Code codec, game-link build/parse, and Pet Exchange rules (send, receive, redeem)
    minigame.ts    Memory, cannon, cookie-jump round state
    prompts.ts     Room prompt completion
    debug.ts       Debug menu actions
    storage.ts     Save versioning and migration chain
    catalog.ts     Catalog lookup helpers and interaction classification (pet-play vs drop-dialog/fixture)
    room-layout.ts Dynamic Room layout, center-relative placement, collision resolution
    types.ts       Config, SaveState, PetState, Coat, CatalogItem, etc.
  ui/              Thin DOM adapter over the engine
    main.ts        Host: loads assets, renders, drives the frame loop
    room.ts        Room rendering, pet views, layout application
    room-depth.ts  Floor-depth paint ordering for pets and interactable objects
    pet-drag.ts    Pet drag controller with edge autoscroll
    edge-autoscroll.ts Shared edge zone, speed ramp, and RAF autoscroll runner
    pointer-capture.ts Shared trusted pointer capture helpers
    pet-coat.ts    Palette loading, coat section resolution, patch colors, CSS custom property application
    close-up.ts    Shared close-up Pet stage used by the Closet and Makeup Mirror dialogs
    closet.ts      Closet close-up view
    makeup-mirror.ts Makeup Mirror close-up and Coat Section color editor dialog
    catalog.ts     Shop and closet catalog rendering
    hud.ts         HUD (coin and cookie counters, settings button)
    settings.ts    Settings dialog (language, pet exchange send/receive actions, reset)
    exchange.ts    Pet Exchange dialog screens (send chooser, code, receive, received)
    whistle.ts     Whistle chooser dialog (Grown Pet picture list, Pet Call trigger, Call all pets)
    qr-code.ts     QR code SVG rendering (uqr adapter)
    qr-scanner.ts  Camera QR scanning (BarcodeDetector fast path, jsqr fallback)
    debug.ts       Debug menu UI
    dialog-layout.ts Shared dialog header/layout
    cannon.ts      Cannon minigame UI
    memory.ts      Memory minigame UI
    cookie-jump.ts Cookie Jump minigame UI
    reward.ts      Minigame reward animation
  i18n.ts          German/English translation table
  style.css        Shared styles, palette custom properties, pattern reveal rules
```

### Responsibility boundaries

| Layer | Responsibility | Knows about |
|-------|---------------|-------------|
| `engine/` | All game rules, state transitions, randomization | `Config`, `SaveState`, `PetState`; never the DOM |
| `ui/` | DOM rendering, input handling, asset loading | Engine state, `Config`, palette assets |
| `i18n.ts` | Translation strings | Nothing (pure table) |
| `style.css` | Visual styling, layout, animations | DOM classes and data attributes |

The engine is **headless and pure with respect to time**: it advances only when the host
calls `tick(state, seconds)`. The host pauses clock-driven behaviour when the page is
hidden. Randomness is drawn inside the engine via `Math.random()` and recorded in the
save where it must survive a reload (tap target, feed target, starting pet, coat).

### Dialog views and the shared close-up editor

`ui/dialog-layout.ts` owns the shared header, top-left back button, title, and decorations
used by the shop, Closet, Makeup Mirror, minigame, Settings, and exchange screens.
`ui/close-up.ts` owns the shared close-up Pet stage used by both the Closet and Makeup
Mirror: the stage box and Pet sizing, the inline Pet sprite with its coat attributes and
palette custom properties, expression, accessible `role="img"` label, and equipped-outfit
overlays. The Closet and Makeup Mirror dialogs differ only in their content beneath that
shared header and stage.

`ui/makeup-mirror.ts` builds the Makeup Mirror color editor on those shared pieces. It
renders a vertical category rail with one button per visible Coat Section
(`visibleCoatSections`: Fur and Belly always, Markings only for non-`plain` patterns) and
a current-color patch per section resolved from the species palette definition asset via
the section's representative role (`sectionPatchColor`: `furMid`, `bellyDark`, `marking`),
with German/English section labels and accessible patch labels. Selecting a category
fills a horizontal free option list with one button per Pet Definition palette in config
order; each option uses the representative-role patch color, an accessible section and
position label with no palette ID leakage, active styling and `aria-pressed` for the
current selection, and no price, coin, Buy/Wear, or disabled-affordability state.
Choosing an option calls the pure engine `setCoatSection` rule, then the host saves and
re-renders the dialog so the shared close-up Pet, category patch, and selected option
update together while Coins and ownership stay untouched. Palette patches fall back
safely when a role is missing or invalid. The host (`main.ts`) keeps the active section
in session state (defaulting to the first visible section, clamped to the visible sections
whenever the mirror renders for a Pet whose pattern hides the active section, never
saved), clears it on reset, retains it across mirror openings, and re-renders the dialog
on language changes. Across a dialog re-render the editor restores focus to the rebuilt
control with the same test id, so choosing an option via keyboard leaves focus on the
newly selected option and repeated keyboard changes work.

## 3. Key architectural decisions (ADRs)

All ADRs in `docs/adr/` are **Accepted**. Summary:

| ADR | Decision |
|-----|----------|
| 0001 | Pure headless engine with a host-injected clock |
| 0002 | Config-driven content and balance |
| 0003 | Layered SVG assets with CSS-driven animation |
| 0004 | Room percentage coordinates (superseded by 0015) |
| 0005 | Minigame starter registry |
| 0006 | Versioned local save with migration |
| 0007 | i18n key table with German default |
| 0008 | Debug menu behind a GET parameter |
| 0009 | Pointer-drag horizontal room panning (amended by 0014 and 0017) |
| 0010 | Purchasable pet eggs, one growing Pet at a time, any number per definition |
| 0011 | Wardrobe opens a Pet's Closet; outfits bought per Pet |
| 0012 | Room items sized from the Pet with a 120 cm child reference |
| 0013 | Random starting Pet and every Pet purchasable |
| 0014 | Pet drag edge autoscroll (amends 0009, amended by 0017) |
| 0015 | Dynamic center-relative Room layout (supersedes 0004's fixed-canvas scheme) |
| 0016 | Pet exchange via self-contained Exchange Codes and a thank-you handshake (amended 2026-12-29: manual code entry hidden; send QR encodes a client-built game link that receives the Pet on open; amended by 0019: reserved colour digits carry Fur/Belly/Markings palette offsets; amended by 0020: already-owned receive guard removed, codes reusable, send/redeem target exact Pet ID) |
| 0017 | Room edge tap-and-hold autoscroll and shared 8% edge zone (amends 0009 and 0014) |
| 0018 | Hatch-anchor clearance and opening framing of the egg with the Wardrobe (amends 0015) |
| 0019 | Per-section Coat palettes, dialog Room Item classification, and reused Exchange Code colour digits |
| 0020 | Unique **Pet ID** identity, save v9 migration, and any number of **Pets** per **Pet Definition** (amends 0010, 0013, and 0016) |

## 4. Data model

### Save state (`SaveState`, version 9)

```ts
interface SaveState {
  version: 9;
  pets: SavedPet[];        // one entry per Pet, each with its own Coat
  nextPetId: number;       // monotonic counter for unique Pet IDs
  coins: number;
  cookies: number;
  ownedItems: string[];    // room items only; outfits are per-Pet
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
}
```

### Pet state (`PetState`)

Each `PetState` carries: `id` (the unique **Pet ID**), `definitionId` (the **Pet
Definition** id), `name`, `coat` (base palette, pattern, and Fur/Belly/Markings section palettes), `stage`
(`egg` \| `hatchling` \| `grown`), `position` (center-relative cqw x + Room-height
percent y), egg/baby progress, grown moods (expression, reaction, desire, interaction,
eating, hearts), and `ownedOutfits` / `equippedOutfits`. Session-only fields
(`lastTapAtSeconds`, moods, tap clock) start fresh on every load. Per-Pet **Pet Call**
targets live in the UI's session-only motion map beside the wander and autonomous
targets, never in `PetState` or the save.

### Config (`Config`)

One JSON file (`public/config/game.json`) holds: `startingCoins`, `starterFurniture`,
`egg`, `baby`, `memory`, `cookieJump`, `cannon`, `cookies`, `exchange` (`thankYouCoins`
bonus for redeeming a **Thank-you Code**), `pets` (list of `PetDefinition`), `pet`
(movement/desire/expression tuning), `catalog` (room items, outfits, fixtures),
`roomPrompts`, `cookieJump`.

The **Exchange Code** format caps the config: at most 100 **Pet Definitions**, and at
most 8 palettes and 8 patterns per definition.

### Minigame timing (`cookieJump`)

`cookieJump` configures Cookie Jump's upward scroll speed, target cookie count, timing
window, jump arc duration, cookie spacing, and horizontal cookie range. The pure engine
owns the timing rule (`cookieJumpHalfWindow`, `isCookieJumpInWindow`) used by both the
landing/miss checks and the UI. The UI derives the landing ring's diameter from that
window, keeps cookie elements alive across frames so the target pulse animation runs,
disables Jump with a waiting cue until the target cookie enters the ring, then lights
the ring and enables the "Jump now!" button; a successful jump arcs the pet onto the
target cookie's frozen screen position. See `docs/specs/minigames.md`.


### Pet ID

**Pet ID** (`pet-state.id`, persisted and allocated from `nextPetId`, ADR-0020) is the stable unique
identity of one **Pet** in a save. It is distinct from the **Pet Definition** id
(`definitionId`), so several **Pets** of one definition coexist with independent names,
coats, outfits, stages, progress, positions, and UI targeting. Species logic (assets,
display names, palettes, patterns, **Exchange Code** index, `data-pet`) resolves through
`definitionId`; individual Pet operations and `data-pet-id` attributes use the **Pet ID**.
Within a save, ids are never reused after a **Pet** leaves (**Pet Exchange** or debug
deletion); reset discards the save and starts a fresh save with a clean counter starting
at 1. Restoring preserves every entry in acquisition order, including multiple **Pets**
of one definition, and never deduplicates by definition.

### Pet Definition

```ts
interface PetDefinition {
  id: string;
  displayName: { de: string; en: string };
  defaultNames: string[];
  palettes: string[];   // allowed Coat palette IDs (first = default)
  patterns: string[];   // allowed Coat pattern IDs (plain first = default)
  assets: PetAssets;    // sprite, hatchling, egg, palettes
  eggPrice?: number;    // price in Coins; absent = not for sale
}
```

### Coat

A `Coat` is `{ palette: string; pattern: string; fur: string; belly: string; markings: string }`:
the drawn base Palette and Pattern (drawn independently and uniformly from the Pet
Definition's allowed lists at Pet creation, stored with the Pet, and never redrawn) plus
one chosen Palette ID per **Coat Section** (**Fur**, **Belly**, **Markings**), starting
equal to the drawn Palette. The section-to-role mapping is fixed: Fur controls `furLight`,
`furMid`, `furDark`, `outline`; Belly controls `bellyLight`, `bellyDark`; Markings
controls `marking`. Section options are the Pet Definition's existing palettes in config
order. A pure engine operation (`setCoatSection`) validates the section and palette
against the Pet Definition, updates only that Pet's chosen section, rejects unknown
sections or palettes without changing state, treats choosing the current color as a
no-op, and costs no Coins with no mirror-ownership requirement. Resolution falls back
deterministically: unknown/missing base palette → the definition's first palette; unknown
pattern → `plain`; missing/malformed/unknown section → the resolved base palette. Rendered
Pet roots apply each section palette's roles as `--pet-*` custom properties while
`data-palette` stays the drawn base palette and `data-pattern` the drawn pattern; missing
or invalid roles leave the SVG fallback colors in place. The Makeup Mirror dialog
(`ui/makeup-mirror.ts`) edits these section choices on the shared close-up stage: its
category rail shows current section colors as representative-role patches and its
horizontal option list offers the Pet Definition's palettes for free in config order;
palette IDs stay internal, the active section is session-only UI state, and choosing an
option applies via `setCoatSection`, saves, and re-renders the dialog so the Pet and all
patches update immediately.

### Pet Exchange

A one-way move of one **Grown Pet** between two devices (ADR-0016, amended by ADR-0020). The **Exchange Code**
is a self-contained, versioned string: 25 base-36 characters (`0-9 A-Z`) in five groups
of five separated by hyphens, packing the version, the zero-based **Pet Definition**
index, five base-8 colour digits (palette index, pattern index, and Fur/Belly/Markings
palette index offsets relative to the base palette modulo 8), a 16-letter **Pet Name**,
and a 3-character checksum. Legacy codes with zero section offsets decode to the
uncustomized base-palette look; a decoded section palette index outside the receiving
definition's palette list rejects as `invalid-coat`. The sending device shows the code
only as a QR code encoding a game link built at runtime from the current page URL with
`?exchange=<code>`; opening that link consumes and strips the parameter and runs the
same receive path, persisting the received screen with the **Thank-you Code**. The
receiving device (by link, in-app camera scan, or hidden code form) decodes the raw code
or link against its own config and adds a new independent **Grown Pet** with a new **Pet
ID** at the Hatch Center start spot with the decoded name and **Coat**, no outfits, fresh
session fields, and zeroed progress, rejecting an unknown **Pet Definition** and allowing
duplicates of a definition already owned in any stage. Codes carry the **Pet Definition**,
**Coat**, and **Pet Name** rather than an individual identity, so reopening the same code
or link receives another copy. The receiver then displays the same code as the
**Thank-you Code** (its QR stays the raw canonical string); redeeming it on the sending
device removes the exact chosen **Pet ID** and adds `exchange.thankYouCoins` **Coins**
atomically while another **Pet** remains, leaving same-animal siblings and their outfits
unchanged. Send eligibility, chooser entries, and open send-screen state are keyed by
**Pet ID**, so every eligible grown duplicate is listed separately in acquisition order. The codec,
game-link build/parse, and exchange rules live in the pure engine. The Settings dialog
shows Send a Pet and Receive a Pet directly (no secondary Pet Exchange menu); each opens
the shared-layout exchange dialog. Send shows a chooser of eligible Grown Pets with each
Pet's sprite and Coat plus name and species, then the chosen **Pet**'s code as a QR code
only (no code text box) with a hidden **Thank-you Code** entry form; Receive has a
hidden code entry form; both screens offer a scan action and the receive success screen
shows the arriving **Pet**'s **Thank-you Code** QR (no text box). The top-left back button
returns from the code screen to the chooser and from the top-level exchange screens to
Settings (or closes to the Room for a game link); there is no bottom back-to-choices
button or grown-only hint label. QR codes are rendered as SVG by the bundled `uqr` encoder in
`ui/qr-code.ts`, and the Send and Receive screens can scan codes with the camera through
`ui/qr-scanner.ts` (`getUserMedia`, `BarcodeDetector` for `qr_code` where available,
bundled `jsqr` decoder fallback). Scanned strings (raw codes or game links) use the same
normalised decode path as the hidden code entry forms and deep links, and the camera
stream stops on detection, stop action, dialog close, or flow completion. Both
dependencies live in UI adapters; the engine stays dependency-free (using only the
standard `URL`/`URLSearchParams` API for links).

## 5. Room layout and depth

### Dynamic center-relative layout (ADR-0015)

The Room canvas is anchored at the **Hatch Center** (horizontal origin 0 at the
egg/Hatchling center). Its width is derived from placed objects' resolved footprints
plus a 2 cqw edge margin, never narrower than one viewport, and grows left/right as
Room Items are placed. Every placed object has a center-relative placement:
`position.x` is a signed cqw offset from the Hatch Center, `position.y` is top-down
Room-height percent. The growth-stage egg/Hatchling footprint at the Hatch Center is a
reserved immovable obstacle; placed objects intersecting it shift outward first, then
collision resolution shifts intersecting placed footprints outward until all boxes are
disjoint. The canvas fits the resolved boxes plus margin. The opening view frames the
growth anchor and the always-present Wardrobe together within the pan bounds; when the
Makeup Mirror is placed its resolved footprint is included in the union so the egg,
Wardrobe, and mirror are all at least partially visible at once.

### Room panning and edge autoscroll (ADR-0009, 0014, 0017)

The Room pans horizontally by dragging the background within the dynamic pan bounds, with
`touch-action: none` on `#room` while the `.room` layer is rendered. The edge zone is the
last 8% of the Room viewport width on each side (or beyond): holding a dragged Pet there,
or tapping and holding the room background there, autoscrolls at up to 600px/s with a
0.25s frame cap. Interactive elements never start panning or edge autoscroll; leaving the
zone stops autoscroll and continues as a direct 1:1 pan; release, cancel, blur, and a
hidden page stop both. The shared zone, ramp, and `requestAnimationFrame` runner live in
`ui/edge-autoscroll.ts`, with trusted pointer capture helpers in `ui/pointer-capture.ts`.

Touch pointer drags pan the room content with the finger: swiping left moves the layer
left (content follows the swipe left, view advances right; `translateX` becomes more
negative), swiping right moves the layer right (view moves back left; `translateX`
becomes less negative). Mouse and pen pointer drags keep the existing direction
(dragging right translates the layer left). The sign flip applies only to
`pointerType === 'touch'` in `movePan` (`src/main.ts`); edge autoscroll directions,
interactive-element exclusions, pointer capture/release, `touch-action: none`, pan
preservation across re-renders/resizes, and all other Room behaviour are unchanged.

The **Whistle** control is a viewport-fixed round icon button at the bottom-right of the
Room view, shown only while at least one **Grown Pet** exists and rendered as a fixed
sibling of the panning `.room` layer so it never pans, never starts panning or edge
autoscroll, and paints above Room content. It opens the shared-layout **Whistle chooser**
(`ui/whistle.ts`), which lists every **Grown Pet** in acquisition order as a picture
button with its **Coat**, **Pet Name**, and species. A **Pet Call** maps the visible
100-cqw viewport span from the current layout and pan to a fixed target at the viewport
centre and a random floor height within the walkable floor bounds (drawn once per call
and used for both the target and any out-of-view auto-move start position), and walks a
visible Pet there with the existing wandering movement, so the Pet may walk diagonally
and arrive at a different height than it started. A Pet whose rendered sprite box
overlaps the span stays put; a wholly out-of-view Pet is auto-moved first to just outside
the nearer horizontal viewport edge (half a Pet width plus a 1-cqw margin, at that same
random floor height, clamped into the walkable floor bounds) and enters from that side,
so it is visible in the viewport within 1 second of choosing it on phone and desktop
sizes even across a wide Room. The chooser also offers a **Call all pets** button that
applies that same per-Pet **Pet Call** rule to every **Grown Pet** independently (its own
random floor height, auto-move, and viewport-centre target), closes the chooser with one
render, and resumes each Pet's wandering on arrival; dragging one called Pet cancels only
that Pet's call. Calls are session-only UI motion state and never change the save or
config.

### Pet names

Pet names are not rendered in the Room or the HUD. The Closet dialog header shows only the
Pet's name next to the back button, with an edit icon after the name in the same line that
opens the rename prompt (`ui/closet.ts`, `ui/dialog-layout.ts`).

### Floor-depth ordering

Grown Pets and interactable placed objects share one vertical floor-depth order based on
each element's rendered ground-contact line (bottom of the center-anchored layout box).
Elements lower on screen paint in front; Pets win ties. Non-interactable decorations
(rug, window) stay beneath Pets. Every placed catalog object with a non-null `interaction`
participates, including the dialog **Makeup Mirror**; only pet-play Room Items create play
interaction spots, while the **Makeup Mirror** opens its dialog on a **Grown Pet** drop.
A wandering Pet cannot vertically cross an interactable object's bottom border while its
ground-contact point is over the object's horizontal footprint; it routes around a
reachable side (or stops at the border). The shared layout also derives each interactable
object's completely-hidden zone (Pet centers where its rendered footprint box covers the
whole Pet sprite box and the Pet ground line is behind the object's); wandering targets
and paths exclude and route around those zones through visible floor space, hidden starts
walk out to visible floor, and unreachable targets are re-picked within bounded retries so
a wandering Pet is never completely hidden or stalled, including with oversized items.
Partial occlusion remains, and Pet Call, drag, and interaction snapping keep their direct
movement rules. Dragged Pets and interacting Pets are bounded exceptions that paint above
their context. Depth is refreshed on movement, renders, drag state changes, and viewport
resize/orientation.

### Room edge indicators

Two decorative CSS trims (`.room-edge-indicator`) sit inside the panning `.room` layer
at its left and right borders, spanning the full canvas height, so they pan with the
Room and mark the true canvas edges. They are hidden from assistive tech, non-interactive,
and paint beneath placed items, Pets, and the growth layer. No config, engine, or save
state is involved, and the seamless background tile is unchanged. See
`docs/specs/room-layout.md`.

## 6. Pet lifecycle

1. **Egg stage:** random deliberate taps (3–6), each revealing a crack; rapid tapping
   does not accelerate; hatches only when the drawn tap count is reached.
2. **Baby stage:** random bottle feeds (2–4); a prompt stays due until fed; grows up
   after the last feed.
3. **Grown stage:** permanent; wanders autonomously, shows expressions, develops Desires,
   reacts to taps, plays with pet-play Room Items, eats Snacks. The **Makeup Mirror** is a
   drop-dialog Room Item: dropping a Grown Pet on it opens the Makeup Mirror dialog (shared
   with the Closet close-up stage) with no play interaction, hearts, expression change, or
   Desire satisfaction, and it is never a Desire or autonomous play target. A Grown Pet can
   also be called with the **Whistle** (**Pet Call**): calling a Pet sets a session-only
   walk-to-viewport-centre target at a random floor height within the walkable floor
   bounds (drawn once per call) using the existing wandering movement, auto-moving a
   wholly out-of-view Pet to just outside the nearer viewport edge at that same height
   (clamped into the walkable floor bounds) so it is visible within 1 second, ends any
   active Room Item interaction without satisfying a Desire or completing a prompt, and
   resumes normal wandering on arrival; starting a drag cancels the call.

## 7. Persistence and migration

Save version 9. Migration chain: v1→v2 (cookies) →v3 (active pet id) →v4 (per-Pet
state) →v5 (one random Coat per saved Pet) →v6 (center-relative cqw positions) →v7
(normalised Pet Names with default fallback) →v8 (copy each saved base palette into the
Fur, Belly, and Markings section choices) →v9 (move the old definition id to
`definitionId`, allocate a unique **Pet ID** per entry, and add `nextPetId`). Unknown
future versions are rejected; corrupt saves start fresh. A restored Pet keeps its saved Coat and never redraws it; invalid
base palette/pattern halves fall back to species defaults and invalid/missing sections
fall back to the resolved base palette. A restored Pet Name is normalised with the same
rule (empty stays empty).

## 8. Adding a new Pet

A new Pet is pure content: a Pet Definition in `public/config/game.json` plus SVG assets
(sprite, hatchling, egg, palette definition). No engine changes. See
`docs/agents/adding-a-pet.md` for the checklist.

## 9. Testing strategy

- **Engine unit tests** (vitest): headless, pure, inject clock ticks, assert observable
  outcomes.
- **Config shape test**: validates `public/config/game.json` against the `Config` type.
- **Pet asset contract test**: validates every configured pet's SVG against
  `docs/pet-assets.md`.
- **Browser e2e tests** (Playwright): observable DOM behavior through visible state and
  test ids. The Pet Exchange tests also drive the hidden code-entry forms through their
  test ids (setting the value and submitting) so code entry stays covered while hidden
  from players, and open the send QR's game link in a receiver context so direct link
  receipt is covered without a camera. The **Whistle** and **Pet Call** behavior is
  covered only through this existing Playwright seam (no new unit seam or harness):
  control placement and fixedness, hidden-until-grown, chooser layout/list/coating,
  touch ghost-tap safety, visible-pet call geometry/speed/facing/random called floor height within the floor bounds/resume (including repeated calls landing at different heights),
  out-of-view auto-move for Pets on either side of a panned wide Room (shipped-speed
  1-second click-to-visible budget, nearer-side entry, canvas-edge clamping, and
  arrival/resumption), interaction interruption, drag cancellation, re-call, multi-pet
  independence, **Call all pets** (button label/accessibility, simultaneous calls with
  independent random heights, per-Pet drag cancellation, out-of-view auto-move for each
  Pet, arrival/resumption, and side-effect/save guards), and side-effect/save guards are
  asserted through rendered UI and browser-observable Pet positions at phone and desktop
  sizes.

Run `npm run test:all` (typecheck + unit + build + e2e) before finishing any change.

## 10. Domain vocabulary

Uses the glossary terms in `GLOSSARY.md`: Pet, Pet ID, Pet Name, Pet Definition, Starter Egg,
Hatchling, Baby Stage, Bottle Prompt, Grown Pet, Room, Minigame, Coin, Cosmetic, Closet,
Wardrobe, Room Item, Makeup Mirror, Room Prompt, Snack, Desire, Super-happy, Accessory
Category, Coat, Coat Section, Palette, Pattern, Pet Exchange, Exchange Code,
Thank-you Code, Whistle, Whistle chooser, Pet Call.
