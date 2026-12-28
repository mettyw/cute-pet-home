# Spec: Kitten pet-home game, first version

**Status:** ready-for-agent

## Problem Statement

A child wants a cozy browser game where they hatch and care for a cute pet, play short games, and decorate its home. Most similar games are built around monetization: energy timers, premium currency, ads, and social pressure. The player (an elementary-school child) wants a game that is simply fun, safe, and theirs — with no accounts, no chat, no purchases, and no punishment for stepping away.

## Solution

A solo, kawaii 2D browser game. The player hatches one kitten from a free starter egg, feeds the hatchling a few bottles, and then keeps a permanently grown kitten that wanders a cozy room. Two short, no-pressure minigames each award exactly one coin per completed round. Coins buy stable, always-available cosmetics: pet outfits (sunglasses, shoes) and room items (sofa, trampoline) that appear at fixed positions. The game saves automatically in the browser, collects no data, and never nags. All gameplay numbers and content data live in one developer-maintained JSON config loaded at startup.

## User Stories

1. As a player, I want to open the game in a browser and start playing immediately, so that I don't need an account or a download.
2. As a player, I want the game to work on a phone held upright and on a desktop, so that I can play wherever I am.
3. As a player, I want a cute, colorful, kawaii art style, so that the game feels warm and inviting.
4. As a player, I want the game to never show ads or ask for money, so that play is never interrupted or gated.
5. As a player, I want to receive one free starter egg when I begin, so that I can hatch my first pet right away.
6. As a player, I want to tap the egg to make cracks appear, so that hatching feels like something I do.
7. As a player, I want hatching to take a short while with cute animations, so that the egg feels special without being a chore.
8. As a player, I want rapid tapping to not speed up hatching, so that the pacing stays calm.
9. As a player, I want the egg to hatch by itself after its time is up, so that I can never get stuck.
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
22. As a player, I want my room to start furnished with a bed, rug, window, and toy, so that it feels like a home from the first minute.
23. As a player, I want to buy room items with coins, so that I can make the room mine.
24. As a player, I want bought room items to appear at their own spot in the room, so that decorating is one simple tap.
25. As a player, I want to remove a room item back into my inventory for free, so that I can change my mind.
26. As a player, I want items to be allowed to share a spot, so that the fixed positions never block a purchase.
27. As a player, I want to open a closet and see my kitten up close, so that dressing up feels special.
28. As a player, I want to buy pet sunglasses and shoes, so that my kitten can look different.
29. As a player, I want to equip and change outfits freely at no cost, so that trying looks is always fun.
30. As a player, I want to give my kitten a name, so that it feels like mine.
31. As a player, I want a cute default name suggested for my kitten, so that I can just accept it.
32. As a player, I want my kitten's name stored only on my device, so that it stays private.
33. As a player, I want to play a memory game with picture cards of kitten toys, so that I can earn coins in a familiar, gentle game.
34. As a player, I want the memory game to have no timer and no penalty for mismatches, so that it never feels stressful.
35. As a player, I want the memory game to shuffle its cards each round, so that replays stay fresh.
36. As a player, I want to play a hidden-toy hunt where I find toys in a cozy picture, so that searching is rewarded.
37. As a player, I want the hunt to show me picture clues of the toys to find, so that I know what to look for.
38. As a player, I want the hunt to have no timer and no penalty for wrong taps, so that it stays relaxed.
39. As a player, I want the hidden toys to move around between rounds, so that replays stay interesting.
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

## Implementation Decisions

- **Greenfield project.** No existing code. The game is a browser app; the concrete framework/tooling choice is left to the implementation tickets.
- **Core state engine as a deep module.** All game rules live in one headless engine module: pet stage machine (egg → hatchling → grown), active-play timers, bottle prompts, coin balance, catalog and inventory, outfit equipping, room item placement/removal, minigame round state, and room prompt completion. The engine is pure with respect to time: it advances only when the host tells it a clock tick has occurred, and it reports whether stage progress is currently paused (pending prompt, hidden page).
- **Pet stage machine.** Egg stage: total duration drawn randomly from the configured range (30–60s); a random number of deliberate taps (6–12) with short animations between them; rapid tapping does not accelerate progress; the egg auto-hatches when the duration elapses. Baby stage: duration drawn randomly (90–120s); a random count of bottle prompts (2–5) spaced through the stage; growth pauses while a prompt is pending and resumes after feeding; both feeds and elapsed time are required to grow up. Grown stage: permanent, no timers.
- **Active-play time only.** Stage timers advance only while the game is visible and running. The host pauses the clock when the page is hidden or the device sleeps. No real-world waiting, no catch-up, no offline progression.
- **Minigames.** Memory: 4 pairs (8 cards) of kitten-toy pictures, shuffled each round, no timer, no mismatch penalty. Toy hunt: 5 hidden toys in a cozy illustration with pictogram clues, positions varied per round, no timer, no wrong-tap penalty. Each completed round awards exactly one coin regardless of performance.
- **Economy.** Starting balance: 1 coin. Prices: basic items 1, most 2, standout items 3. Catalog is stable and fully visible; purchases are permanent; removing a room item returns it to owned inventory for free; no refunds needed since nothing is consumed.
- **Room.** Single room, portrait-first responsive layout on phones, wider view on desktop. Starter furniture (bed, rug, window, toy) is present from the start and not part of the catalog. Room items auto-place at fixed, authored positions on purchase; multiple items may occupy the same position; removal is free.
- **Pet behavior.** The grown kitten wanders autonomously; tap/click yields a playful reaction; dragging the kitten onto a room item triggers that item's short animation; the kitten also occasionally uses items on its own. While the kitten is dragged over an interactable placed object (sofa, trampoline — any placed furniture with an interaction), the object wiggles slightly and shows a soft shadow all around to indicate it is interactable; the highlight appears on hover during the drag and disappears when the kitten leaves or is dropped. Dropping on a highlighted object still starts the item's play interaction. No needs, moods, or stats.
- **Closet.** A close-up view of the kitten where owned outfits and accessories (sunglasses, shoes at launch) can be freely equipped and changed at no cost.
- **Naming.** A cute default name is generated and shown; the player may type a nickname. The name lives only in the local save.
- **Persistence.** Automatic save to browser local storage on every state change; restore on load. No accounts, no server, no export/import in this version.
- **Privacy.** No analytics, telemetry, or personal data collection of any kind.
- **Configuration.** One developer-maintained JSON config holds all gameplay/balance numbers and content data: stage durations and ranges, tap and feed counts, minigame sizes, coin payout and prices, starting coins, catalog contents, and fixed room-item positions. Loaded at startup; not editable in-game. Incidental code/CSS numbers stay in code.
- **Graphics and animation.** SVG-based art: separate SVG files per object (room, items, outfits, UI, minigame art); the kitten as a layered SVG with named groups for simple CSS/JS idle animations (blink, tail, bounce); pose frames or a sprite sheet only if layered motion proves insufficient. Art and pose data live in asset files; the JSON config references named assets and holds animation durations/repeats, not artwork itself. See docs/research/game-graphics-animation-storage.md.
- **Domain language.** The spec uses the project glossary terms: Pet, Starter Egg, Hatchling, Baby Stage, Bottle Prompt, Grown Pet, Room, Minigame, Coin, Cosmetic, Closet, Room Item, Room Prompt (see GLOSSARY.md).

## Testing Decisions

- **Good tests test external behavior, not implementation details.** A test drives the engine through its public intent functions and asserts observable outcomes (stage transitions, coin balance, inventory contents, prompt state, pause/resume behavior), never internal fields or call order.
- **Primary seam: the core state engine.** The engine is headless and pure with respect to time: tests inject clock ticks and inspect resulting state. All rules below are tested here: stage machine transitions and randomized ranges (drawn within configured bounds), rapid-tap immunity, auto-hatch at duration end, bottle prompt pausing growth, feed-count gating, coin awards, purchase/equip/remove flows, minigame round completion, room prompt completion, save/restore round-tripping, and config-driven values (changing the config changes behavior).
- **Secondary seam: the DOM/UI layer.** A thin adapter over the engine, covered by a small number of end-to-end browser tests: fresh save shows the egg; playing a minigame to completion awards a coin; buying and removing a room item persists across reload; the closet equips an outfit; the page-hidden pause behavior is exercised at the engine level rather than in the browser.
- **Prior art.** None — this is the first code in the repo. These tests set the pattern for future features.

## Out of Scope

- Breeding or additional pet types (design is extensible, but version one ships one kitten).
- Additional rooms and room-unlock milestones (future expansion).
- Save export/import (QR code, file, or text) — deferred.
- Accounts, cloud sync, chat, or any user-to-user features.
- Ads, in-app purchases, subscriptions, paid currency, or any monetization.
- Analytics, telemetry, or personal data collection.
- Daily caps, login streaks, timed offers, loot boxes, or any time-limited content.
- Sound design and music (can be added later without structural change).
- Localization beyond the initial language.

## Further Notes

- The game's defining constraint is the absence of monetization pressure: every mechanic that would normally exist to extract engagement or money (decay, streaks, scarcity, caps) is deliberately excluded. Any future feature should be checked against this principle.
- All timers are active-play time; the game must never create obligations. A child who closes the game mid-egg or mid-baby-stage loses nothing.
- The random ranges (hatch duration, tap count, feed count) are per-save draws recorded in the save, so a reload does not redraw them.
- Research notes that informed this spec: docs/research/pet-game-inspiration.md (genre patterns, child-safety posture) and docs/research/game-graphics-animation-storage.md (SVG asset and animation strategy).
