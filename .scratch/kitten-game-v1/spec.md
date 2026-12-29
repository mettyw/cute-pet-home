# Spec: Kitten pet-home game, first version

**Status:** in progress

> This is the living spec for the game. Every ticket that changes behaviour must name the
> spec section it changes and ship the spec update in the same commit (see
> `docs/agents/issue-tracker.md`).

## Problem Statement

A child wants a cozy browser game where they hatch and care for a cute pet, play short games, and decorate its home. Most similar games are built around monetization: energy timers, premium currency, ads, and social pressure. The player (an elementary-school child) wants a game that is simply fun, safe, and theirs — with no accounts, no chat, no purchases, and no punishment for stepping away.

## Solution

A solo, kawaii 2D browser game. The player receives a free starter egg containing a pet chosen at random from all available pets — the kitten, capybara, or reindeer — feeds the hatchling a few bottles, and then keeps a permanently grown pet that wanders a cozy room. Outfits are bought for a pet in its Closet, which opens when the pet is dropped on the always-present Wardrobe. The shop sells eggs for every pet the player does not own yet for coins (including the kitten if another pet was drawn as the starter); bought pets hatch and grow up the same way, and every grown pet lives in the room together. Two short, no-pressure minigames (memory and cannon) each award exactly one coin per completed round. Coins buy stable, always-available cosmetics: pet outfits (sunglasses, shoes, hats, scarfs), room items (sofa, trampoline) that appear at fixed positions, pet eggs, and cookies that a pet can eat. The grown kitten shows facial expressions, occasionally develops a snack or item desire, and becomes super happy with hearts when a desire is fulfilled. The game is available in German (default) and English, saves automatically in the browser, collects no data, and never nags. All gameplay numbers and content data live in one developer-maintained JSON config loaded at startup. A debug menu is available only with the `?debug` GET parameter.

## User Stories

1. As a player, I want to open the game in a browser and start playing immediately, so that I don't need an account or a download.
2. As a player, I want the game to work on a phone held upright and on a desktop, so that I can play wherever I am.
3. As a player, I want a cute, colorful, kawaii art style, so that the game feels warm and inviting.
4. As a player, I want the game to never show ads or ask for money, so that play is never interrupted or gated.
5. As a player, I want to receive one free starter egg when I begin, so that I can hatch my first pet right away.
6. As a player, I want to tap the egg to make cracks appear, so that hatching feels like something I do.
7. As a player, I want hatching to take a short while with cute animations, so that the egg feels special without being a chore.
8. As a player, I want rapid tapping to not speed up hatching, so that the pacing stays calm.
9. As a player, I want the egg to hatch only after its deliberate taps, so that hatching feels earned and never happens on a timer.
10. As a player, I want to see my kitten as a hatchling sitting in its broken shell, so that the baby stage feels real.
11. As a player, I want to see picture-bubble prompts telling me the hatchling wants its bottle, so that I know what to do without reading.
12. As a player, I want to drag the bottle from my inventory onto the hatchling, so that feeding is a playful action.
13. As a player, I want the bottle to be free and reusable, so that feeding never costs anything.
14. As a player, I want the hatchling to grow up after a short while and the right number of feeds, so that the opening sequence ends in a walking kitten.
15. As a player, I want growth to pause while a bottle prompt is waiting, so that I never miss part of the story by playing a minigame.
16. As a player, I want nothing bad to happen if I ignore a prompt or close the game, so that my pet is always fine when I return.
17. As a player, I want my grown kitten to wander around the room on its own, so that it feels alive.
18. As a player, I want to tap or click my kitten for a playful reaction, so that I can interact with it.
19. As a player, I want to drag my kitten onto a room item to see it play with that item, so that I can trigger cute animations on demand.
20. As a player, I want my kitten to sometimes use room items by itself, so that watching the room is fun.
21. As a player, I want my kitten to stay grown forever with no further care timers, so that the game stays relaxed.
22. As a player, I want my room to start furnished with a rug, so that it feels like a home from the first minute.
23. As a player, I want to buy room items with coins, so that I can make the room mine.
24. As a player, I want bought room items to appear at their own spot in the room, so that decorating is one simple tap.
25. As a player, I want to remove a room item back into my inventory for free, so that I can change my mind.
26. As a player, I want items to be allowed to share a spot, so that the fixed positions never block a purchase.
27. As a player, I want to open a closet and see my kitten up close, so that dressing up feels special.
28. As a player, I want to buy pet sunglasses, shoes, hats, and scarfs, so that my kitten can look different.
29. As a player, I want to equip and change outfits freely at no cost, so that trying looks is always fun.
30. As a player, I want to give my kitten a name, so that it feels like mine.
31. As a player, I want a cute default name suggested for my kitten, so that I can just accept it.
32. As a player, I want my kitten's name stored only on my device, so that it stays private.
33. As a player, I want to play a memory game with picture cards of kitten toys, so that I can earn coins in a familiar, gentle game.
34. As a player, I want the memory game to have no timer and no penalty for mismatches, so that it never feels stressful.
35. As a player, I want the memory game to shuffle its cards each round, so that replays stay fresh.
36. As a player, I want to play a cannon game where I aim and fire at a target, so that I have a second way to earn coins.
37. As a player, I want the cannon game to show a trajectory preview, so that aiming feels fair and learnable.
38. As a player, I want the cannon game to have no timer and no penalty for misses, so that it stays relaxed.
39. As a player, I want the play button to start a random minigame, so that replays stay varied.
40. As a player, I want every completed minigame round to award exactly one coin, so that rewards are predictable and fair.
41. As a player, I want to start with one coin, so that I can buy something after my very first game.
42. As a player, I want basic items to cost one coin, most two, and a few three, so that everything is reachable in a few rounds.
43. As a player, I want the catalog to show everything that exists, so that there are no surprises or hidden items.
44. As a player, I want everything I buy to stay mine forever, so that my collection only grows.
45. As a player, I want to replay minigames as often as I like, so that there are no daily limits.
46. As a player, I want optional picture suggestions like "try the trampoline", so that I get ideas without being told what to do.
47. As a player, I want completing a suggestion to give a small celebration, so that it feels nice without becoming a grind.
48. As a player, I want my progress saved automatically in my browser, so that I never lose my room or kitten.
49. As a player, I want my save to survive closing the game, so that I can come back any time.
50. As a player, I want the game to pause its timers when the page is hidden or my device sleeps, so that no progress happens without me.
51. As a parent, I want no chat, no user-to-user features, and no personal data collection, so that my child plays in a safe space.
52. As a parent, I want no analytics or tracking, so that my child's play stays private.
53. As a developer, I want all timers, counts, prices, and item positions in one JSON config, so that I can tune the game without touching code.
54. As a developer, I want the config loaded at startup and not editable in-game, so that the game's balance stays under my control.
55. As a developer, I want the game logic to be testable without a browser, so that I can verify the rules quickly and reliably.
56. As a player, I want to buy cookies in the shop and feed them to my kitten, so that I can treat it.
57. As a player, I want my kitten to sometimes crave a snack or a room item, so that the room feels alive.
58. As a player, I want my kitten to become super happy with hearts when I fulfil its desire, so that caring for it feels rewarding.
59. As a player, I want my kitten to show facial expressions (neutral, happy, very happy, super happy), so that it feels expressive.
60. As a player, I want my kitten to walk with a walk cycle and face its direction of travel, so that moving around looks alive.
61. As a player, I want interactable room items to highlight while I drag the kitten over them, so that I know where I can drop it.
62. As a player, I want a short reward animation when I finish a minigame, so that earning a coin feels satisfying.
63. As a player, I want to switch the game language between German and English, so that I can play in my language.
64. As a player, I want the shop and closet to group items into categories with scrollable lists, so that they stay usable on a phone as the catalog grows.
65. As a player, I want the room to be wider than the screen and pan by touch drag, so that the room feels spacious.
66. As a developer, I want a debug menu behind a `?debug` GET parameter, so that I can test game states quickly without affecting normal play.
67. As a player, I want to buy a capybara egg in the shop, so that I can hatch a second pet.
68. As a player, I want the shop to stop offering a pet I already own and to explain when an egg cannot be bought yet, so that I never pay for a duplicate or get stuck.
69. As a player, I want my grown pets to live in the room together, each with its own name, moods, and play, so that both feel alive.
70. As a player, I want to drop a pet on the wardrobe to open that pet's closet, so that it is clear which pet I am dressing.
71. As a player, I want the wardrobe always in my room, so that I can dress my pets at any time.
72. As a player, I want outfits bought for one pet to belong to that pet, so that each pet has its own look.
73. As a player, I want an optional suggestion to visit the wardrobe, so that I discover how to dress my pet.
74. As a player, I want a pet to slow down while my mouse or finger is over it, so that it is easier to catch for a tap or a drag.
75. As a player, I want to buy a reindeer egg in the shop, so that I can hatch a new Pet.
76. As a player, I want the reindeer egg to cost 5 Coins, so that I can save up for it knowing its price.
77. As a player, I want the reindeer egg to look cute and match the kitten and capybara art, so that the shop feels consistent and cozy.
78. As a player, I want to tap the reindeer egg and see cracks appear, so that hatching it feels like hatching my other Pets.
79. As a player, I want to see a reindeer Hatchling sitting in its broken shell, so that the Baby Stage feels new and delightful.
80. As a player, I want Bottle Prompts to ask me to feed the reindeer Hatchling, so that growing it up works just like my other Pets.
81. As a player, I want the reindeer to grow into a Grown Pet that wanders the Room, so that it lives together with my kitten and capybara.
82. As a player, I want the reindeer to have a distinctive, soft kawaii look with antlers, so that I recognize it immediately as a reindeer.
83. As a player, I want the reindeer to show neutral, happy, very happy, and super-happy expressions, so that it feels as expressive as the other Pets.
84. As a player, I want the reindeer to walk with the shared walk cycle, face its direction of travel, and react to taps, so that it moves and plays like the other Pets.
85. As a player, I want the reindeer to develop Desires for Snacks and placed Room Items, so that caring for it feels rewarding.
86. As a player, I want my reindeer to become Super-happy with hearts when I fulfill a Desire, so that the celebration feels as joyful as with the kitten and capybara.
87. As a player, I want my reindeer to eat Snacks and play on Room Items, so that it participates in all the everyday play.
88. As a player, I want my reindeer to have its own cute default name and let me rename it, so that it feels like mine.
89. As a player, I want the reindeer to be called "Rentier" in German and "Reindeer" in English, so that the game speaks my language.
90. As a player, I want every existing outfit — sunglasses, hats, scarves, and shoes — to fit the reindeer, so that I can dress it in any look.
91. As a player, I want the reindeer's equipped outfits to follow its walk cycle and Super-happy hop, so that they stay aligned on its body.
92. As a player, I want the reindeer dropped on the Wardrobe to open the reindeer's own Closet, so that it is clear which Pet I am dressing.
93. As a player, I want outfits bought for the reindeer to belong to the reindeer only, so that each Pet keeps its own look.
94. As a player, I want the shop to hide the reindeer egg after I own the reindeer, so that I never pay for a duplicate.
95. As a player, I want the shop to stop me from buying the reindeer egg while another egg or Hatchling is waiting, so that I only grow one Pet at a time.
96. As a player, I want the shop to show the reindeer egg as disabled when I cannot afford it, so that I understand why I cannot buy it yet.
97. As a player, I want my reindeer to stay in the Room with its name, outfits, and position after a reload, so that nothing is lost.
98. As a player with an existing save, I want the reindeer egg to simply appear in the shop without losing my kitten, capybara, coins, or room, so that updating is seamless.
99. As a player, I want the reindeer to be available at any time of year rather than a limited-time offer, so that I can hatch it whenever I like.
100. As a developer, I want the reindeer to be only a Pet Definition plus SVG assets, so that no species-specific code is added to the engine.
101. As a player, I want my first pet to be chosen at random from all available pets, so that every new game starts with a pleasant surprise.
102. As a player, I want to be able to buy the egg of any pet I did not start with, including the kitten, so that no pet is permanently missable.
103. As a player, I want a settings menu for language and starting over, so that I can switch languages and reset my game from one place.
104. As a player, I want the room to autoscroll left or right while I drag a Pet to the left or right screen edge, so that I can carry it across the wide room in one drag.

## Implementation Decisions

- **Greenfield project.** No existing code. The game is a browser app; the concrete framework/tooling choice is left to the implementation tickets.
- **Core state engine as a deep module.** All game rules live in one headless engine module: pet stage machine (egg → hatchling → grown), active-play timers, bottle prompts, coin balance, catalog and inventory, outfit equipping, room item placement/removal, minigame round state, and room prompt completion. The engine is pure with respect to time: it advances only when the host tells it a clock tick has occurred, and it reports whether stage progress is currently paused (pending prompt, hidden page).
- **Pet stage machine.** Egg stage: a random number of deliberate taps (6–12) with short animations between them; rapid tapping does not accelerate progress; the egg hatches only when the drawn number of taps is reached — there is no timer, so time alone never hatches it. Baby stage: duration drawn randomly (90–120s); a random count of bottle prompts (2–5) spaced through the stage; growth pauses while a prompt is pending and resumes after feeding; both feeds and elapsed time are required to grow up. Grown stage: permanent, no timers.
- **Active-play time only.** Stage timers advance only while the game is visible and running. The host pauses the clock when the page is hidden or the device sleeps. No real-world waiting, no catch-up, no offline progression.
- **Minigames.** Memory: 4 pairs (8 cards) of kitten-toy pictures, shuffled each round, no timer, no mismatch penalty. Cannon: a ballistic target game — the player sets angle and power, sees a trajectory preview, and fires at a random target; no timer, no penalty for misses. The play button starts a random minigame from the available starters. Each completed round awards exactly one coin regardless of performance and plays a short, self-dismissing reward animation (coin pop with sparkles and confetti). The toy-hunt minigame was removed (ticket 30).
- **Economy.** Starting balance: 1 coin. Prices: basic items 1, most 2, standout items 3. Catalog is stable and fully visible; purchases are permanent; removing a room item returns it to owned inventory for free; no refunds needed since nothing is consumed. A fresh save draws its first Pet uniformly at random from all configured Pet Definitions; that Pet hatches from the free Starter Egg. Every Pet Definition carries an `eggPrice`; a pet egg is bought in the shop's *Eggs* category for that many coins and adds the pet in the egg stage, so any pet that was not drawn (including the kitten) can still be bought later. Owned pets, including the drawn starter, are not sold. Each pet can exist only once in any stage (ADR-0010), and only one pet at a time may be in the egg stage or the Baby Stage, so an egg can be bought only while no egg or Hatchling is waiting. Outfits are bought per Pet: an outfit belongs to one Pet only, and another Pet needs its own copy (ADR-0011). Cookies are a depletable consumable: the player starts with a configured number, buys a bundle for a configured price in the shop, and feeding consumes one cookie (feeding is refused when the jar is empty).
- **Room.** Single room, portrait-first responsive layout on phones, wider view on desktop. The room is wider than the visible viewport (default width is triple the current size) and pans horizontally by dragging the room background (mouse or touch) — no mouse wheel, no scrollbar; the HUD and action buttons stay fixed and do not scroll with the room content. Dragging a Pet to the left or right edge of the room viewport autoscrolls the room in that direction while the Pet stays under the pointer: the edge zone is within 48px inside either edge plus everything at or beyond the edge, panning ramps from 0 at the zone's inner boundary to 600px/s at and beyond the edge, autoscroll also starts on pointerdown when the drag begins inside the zone, and it stops when the pointer moves back out of the edge zone or the drag ends (release, pointercancel, window blur, or page hidden); the dragged Pet follows the pointer without the `.pet-wrap` left/top CSS transition lagging behind. The room view sets `touch-action: none` on `#room` (scoped with `#room:has(> .room)`) so the browser does not claim the touch gesture for native scrolling and cancel a touch pan after the first move; the shop and closet dialogs render into `#room` too and keep their touch-scrollable lists. Starter furniture is the rug and the Wardrobe (the window was removed from starter furniture by ticket 39). The Wardrobe is a fixture: a catalog entry with `kind: "fixture"`, `interaction: "closet"`, and its position and width in config; fixtures are listed in `starterFurniture`, always placed even in saves made before they existed, never listed in the shop, and can never be bought. Room items auto-place at fixed, authored positions on purchase; multiple items may occupy the same position; removal is free. The walkable floor bounds live in `src/engine/pet.ts` (`ROOM_MIN_X`/`ROOM_MAX_X`/`ROOM_MIN_Y`/`ROOM_MAX_Y`) and are documented in `docs/layout-scheme.md`. Interactable room objects (sofa, trampoline, swing, wardrobe) are sized as a multiple of the Grown Pet's sprite width (`--pet-size`, `27.5cqw` mobile / `22cqw` desktop) via `width × pet size`; non-interactable fallbacks (rug, window) keep their fixed sizes. Grown Pets and interactable placed objects share one vertical floor-depth order inside the panning Room layer: each element paints according to its rendered ground-contact line (the bottom of its center-anchored rendered box from rendered layout geometry), with the element lower on screen in front, the Pet in front on an exact tie, and the whole Pet wrapper moving as one unit. Every placed catalog object with a non-null `interaction` participates automatically — the Wardrobe fixture and every interactable Room Item (sofa, trampoline, swing, and any future one) — with no hardcoded ids and no new config fields; non-interactable decorations (rug, window) stay beneath Pets, and existing Pet-versus-Pet ordering is unchanged. Depth order is refreshed as Pets move, after every Room render, and on Room container layout changes (viewport resize or orientation); horizontal panning and fixed viewport UI stacking are unaffected. The egg, Hatchling, and their in-room prompt bubbles are not depth-sorted: they paint in a uniform growth layer above all floor-depth participants, and a dragged Pet is lifted above that layer. A dragged Pet paints above every interactable object and every other Pet until it is dropped, when it resumes the normal floor order — unless the drop starts a play interaction, in which case the interacting Pet paints above the object it is playing with while other Pets and objects keep their floor order relative to that object; the interaction exception ends with the interaction. Both exceptions are re-derived from live drag/interaction state after every Room re-render and never leave stale state once the drop, drag cancel, or interaction ends.
- **Pet behavior.** The grown kitten wanders autonomously; tap/click yields a playful reaction; dragging the kitten onto a room item triggers that item's short animation; the kitten also occasionally uses items on its own. While the kitten is dragged over an interactable placed object (sofa, trampoline — any placed object with an interaction), the object wiggles slightly and shows a soft shadow all around to indicate it is interactable; the highlight appears on hover during the drag and disappears when the kitten leaves or is dropped. Dropping on a highlighted object still starts the item's play interaction. The kitten walks with a walk cycle and faces its direction of travel; equipped accessories (sunglasses, hats, scarfs, shoes) follow the kitten's walk cycle, facing direction, and super-happy hop — bobbing and waddling with it, mirroring horizontally when it faces left, and returning to their normal positions when it stops — so they stay aligned with the sprite. The kitten shows facial expressions (neutral, happy, very happy, super happy) with a cooldown between random changes; neutral is the most common state. The kitten occasionally develops a desire — a snack craving or a desire for a placed, owned, interactable item — and stays neutral while a desire is active. Fulfilling a desire (feeding a snack or dragging the kitten onto the desired item) makes the kitten super happy and shows hearts; a snack without a craving only makes it happy. There are no needs, stats, decay, or penalties. Every Grown Pet shares the same wandering speed rule: it moves at the configured `pet.wanderSpeed` (6.8 room-% per second, 15% slower than the earlier 8), and moves 60% slower (`pet.pointerOverSpeedFactor`, 0.4) while the mouse pointer or a finger is over it, making it easier to catch. A Grown Pet's floor-depth line is the bottom of its rendered sprite box (its feet/ground point), and its whole wrapper — sprite, equipped accessories, and attached desire bubbles, hearts, and eating visuals — paints as one unit in the shared floor-depth order against interactable placed objects; the existing Pet-versus-Pet ordering by vertical position is preserved. While picked up and dragged (pointer, touch, or HTML5 drag fallback) a Grown Pet stays painted above every interactable object and every other Pet so it remains visible, catchable, and usable as a drop target, and the drag-over highlight keeps appearing and clearing normally; dropping it on the floor returns it to floor depth (behind an object whose ground line is nearer the viewer than the Pet's, in front otherwise), while dropping it on a play item snaps it to the interaction spot and paints it above that object. While napping, bouncing, or riding the swing, the Pet paints above the object it is interacting with regardless of its ground line and sorts relative to other Pets and objects at that object's floor depth; when the interaction ends it rejoins the normal depth order and emerges from behind the object as it walks forward. Drag and interaction exceptions are re-derived from live drag/interaction state after every Room re-render, clear on drop, drag cancel, or interaction end, and never leak to other Pets.
- **Closet.** A close-up view of one Pet where that Pet's owned outfits and accessories (sunglasses, shoes, hats, scarfs) can be bought, freely equipped, and changed at no cost. The Closet opens when a Grown Pet is dropped on the Wardrobe (ADR-0011); there is no closet icon button. Outfits are bought per Pet: an outfit bought in a Pet's Closet belongs to that Pet only, and another Pet needs its own copy. The Closet groups accessories into categories (sunglasses, hats, scarfs, shoes) with a vertical category rail and a horizontal item list; the shop groups room items, snacks, and pet eggs the same way. Outfits are bought and equipped from the closet only; the shop has no outfit category. Accessories in the same category are mutually exclusive per Pet (ticket 47). Dropping a Pet on the Wardrobe completes the optional 'visit the wardrobe' Room Prompt.
- **Dialog screens.** The shop, closet, and minigame screens use one shared fixed dialog layout: a header with a top-left arrow-left back button (icon-only, accessible `backToRoom` label), the screen title, and decorations, with the screen content centered below. Every dialog returns to the room through that back button and has no bottom back button; the shop, closet, and minigame screens keep the `leave-catalog`, `leave-closet`, and `leave-minigame` test ids (tickets 49, 60).
- **Settings.** A hamburger settings icon anchored at the right of the HUD row opens a modal dialog overlay above the game (ticket 62). The overlay reuses the shared dialog header (top-left back button with the `leave-settings` test id, title, decorations) inside a centered card; the back button or Escape closes it without changing game state. While open, the background game is inert and focus moves into the dialog; changing language keeps focus on the chosen language, and closing or resetting returns focus to the settings icon. The dialog contains the language selector (moved out of the HUD) and a reset-game button that asks for confirmation before resetting to a fresh save with a newly drawn starting Pet; the chosen language is kept.
- **Naming.** A cute default name from the Pet's default names is suggested. The naming dialog opens automatically when a Pet hatches from its egg, prefilled with that default, accepts a nickname, keeps the default on cancel or blank input, and saves immediately. The player can rename a Grown Pet later by tapping its name label. The name lives only in the local save.
- **Persistence.** Automatic save to browser local storage on every state change; restore on load. No accounts, no server, no export/import in this version. Saves carry a `version` field; unknown versions are rejected and a fresh game starts. The save stores one entry per **Pet** (version 4); a version 3 save is migrated so its **Pet** keeps its name, progress, and outfits. Each **Pet** carries its own stage, position, egg and baby progress, moods, and outfits; coins, cookies, room items, placed furniture, prompts, pause, and the minigame round stay shared. The randomly drawn starting **Pet** is stored as the first entry and is never redrawn on reload; migrating a v2 save and falling back from an unknown or missing pet id use the first configured **Pet** (the kitten).
- **Localization.** All user-facing strings live in `src/i18n.ts` with German and English translations; German is the default. The player's language choice is stored in localStorage and restored on reload; it is selected from the settings dialog (ticket 62). The engine stays language-agnostic.
- **Debug menu.** A developer debug menu is shown only when the `?debug` GET parameter is present. It offers add coins, add cookies, instant hatch, grow up, reset purchases, and reset game. It is absent from normal play and does not affect the save unless an action is used.
- **Privacy.** No analytics, telemetry, or personal data collection of any kind.
- **Configuration.** One developer-maintained JSON config holds all gameplay/balance numbers and content data: stage durations and ranges, tap and feed counts, minigame sizes, coin payout and prices, starting coins, pet movement speed and pointer-over slowdown factor, catalog contents, and fixed room-item positions. Loaded at startup; not editable in-game. Incidental code/CSS numbers stay in code. Catalog `width` for room items and fixtures is a multiple of the Grown Pet's sprite width (`--pet-size`), not a `cqw` viewport percent; non-interactable fallbacks keep fixed sizes.
- **Graphics and animation.** SVG-based art: separate SVG files per object (room, items, outfits, UI, minigame art); every configured **Pet** is a layered SVG with named groups for simple CSS/JS idle animations (blink, tail, bounce); pose frames or a sprite sheet only if layered motion proves insufficient. Art and pose data live in asset files; the JSON config references named assets and holds animation durations/repeats, not artwork itself. All assets follow `docs/art-style-guide.md`; pet sprites, eggs, and Hatchlings follow `docs/pet-assets.md`. See docs/research/game-graphics-animation-storage.md. The Grown Pet sprite width (`--pet-size`, `27.5cqw` mobile / `22cqw` desktop) is the single reference unit for `.pet-wrap` and for sizing interactable room objects; room items render at `catalog.width × pet size`. Floor-depth painting uses each element's rendered ground-contact line — a Pet's sprite-box bottom near its feet, an interactable object's ground shadow/base near the bottom of its rendered art — computed from rendered layout geometry rather than object centers, so artwork and layering agree across viewport sizes and aspect ratios; `docs/layout-scheme.md` documents the depth-layering contract.
- **Domain language.** The spec uses the project glossary terms: Pet, Starter Egg, Hatchling, Baby Stage, Bottle Prompt, Grown Pet, Room, Minigame, Coin, Cosmetic, Closet, Wardrobe, Room Item, Room Prompt, Snack, Desire, Super-happy, Accessory Category (see GLOSSARY.md).

## Testing Decisions

- **Good tests test external behavior, not implementation details.** A test drives the engine through its public intent functions and asserts observable outcomes (stage transitions, coin balance, inventory contents, prompt state, pause/resume behavior), never internal fields or call order.
- **Primary seam: the core state engine.** The engine is headless and pure with respect to time: tests inject clock ticks and inspect resulting state. All rules below are tested here: stage machine transitions and randomized ranges (drawn within configured bounds), random starting-pet selection and its persistence, deterministic fallback to the first configured pet, rapid-tap immunity, tap-only hatching, bottle prompt pausing growth, feed-count gating, coin awards, purchase/equip/remove flows, minigame round completion, room prompt completion, save/restore round-tripping, and config-driven values (changing the config changes behavior).
- **Secondary seam: the DOM/UI layer.** A thin adapter over the engine, covered by end-to-end browser tests: a fresh save shows the randomly chosen pet's egg and hides its egg in the shop; playing a minigame to completion awards a coin; buying and removing a room item persists across reload; the closet equips an outfit; a hovering pointer slows a wandering pet; the page-hidden pause behavior is exercised at the engine level rather than in the browser.
- **Config shape test.** A test asserts that `public/config/game.json` matches the `Config` type's required keys, so new config sections cannot silently drift from the type.
- **Prior art.** None — this is the first code in the repo. These tests set the pattern for future features.

## Out of Scope

- Breeding or more pet types beyond the kitten, capybara, and reindeer.
- Additional rooms and room-unlock milestones (future expansion).
- Save export/import (QR code, file, or text) — deferred.
- Accounts, cloud sync, chat, or any user-to-user features.
- Ads, in-app purchases, subscriptions, paid currency, or any monetization.
- Analytics, telemetry, or personal data collection.
- Daily caps, login streaks, timed offers, loot boxes, or any time-limited content.
- Sound design and music (can be added later without structural change).
- Additional languages beyond German and English.
- Choosing a specific starting Pet for a new save or rerolling the starting Pet after the save exists.

## Further Notes

- The game's defining constraint is the absence of monetization pressure: every mechanic that would normally exist to extract engagement or money (decay, streaks, scarcity, caps) is deliberately excluded. Any future feature should be checked against this principle.
- All timers are active-play time; the game must never create obligations. A child who closes the game mid-egg or mid-baby-stage loses nothing.
- The random ranges (tap count, feed count, baby duration) are per-save draws recorded in the save, so a reload does not redraw them.
- The egg has no timer: it hatches only after its drawn number of deliberate taps.
- Research notes that informed this spec: docs/research/pet-game-inspiration.md (genre patterns, child-safety posture) and docs/research/game-graphics-animation-storage.md (SVG asset and animation strategy).
