# Spec: Whistle — call a Pet into the viewport

**Status:** implemented

> Every ticket that changes behaviour must name the spec section it changes and ship the
> spec update in the same commit (see `docs/agents/issue-tracker.md`). This feature adds a
> **Whistle** control to the Room screen that opens a **Pet** chooser and calls a chosen
> **Grown Pet** into the current Room viewport. It follows ADR-0001 (pure engine with a
> host-injected clock), ADR-0002 (config-driven content), ADR-0003 (layered SVG assets),
> ADR-0007 (i18n key table), ADR-0009/0014/0017 (horizontal Room panning and edge
> autoscroll), and ADR-0015 (dynamic center-relative Room layout). The main game spec is
> `.scratch/kitten-game-v1/spec.md`; the sections it changes are listed under **Spec
> delta** below.

## Problem Statement

A **Grown Pet** wanders the whole **Room**, and the Room canvas can be much wider than the
visible screen once **Room Items** are placed. On a phone the player only sees one
viewport-width slice at a time, so a **Pet** — especially one chosen among several —
can easily be somewhere off-screen. The player has to hunt for it by panning around the
Room, or wait for it to wander back into view. Waiting is slow when the **Pet** is far
away, and there is no direct way to say "come here" to a particular **Pet**.

## Solution

Add an always-available **Whistle** control and a **Pet Call**:

- **Whistle button.** A round icon button fixed at the bottom-right corner of the Room
  view, in the same style as the other icon action buttons. It does not pan with the
  **Room**, and it is shown whenever the player has at least one **Grown Pet**.
- **Pet chooser dialog.** Pressing the **Whistle** opens a full-screen dialog with the
  shared dialog layout — a top-left back button, a localized title, and the header
  sparkles. It lists every **Grown Pet** as a picture button showing that **Pet**'s
  sprite with its **Coat**, its **Pet Name**, and its species. Pressing a **Pet**'s
  picture calls that **Pet** and closes the dialog back to the **Room**. The back button
  closes the dialog without calling anyone.
- **Calling a Pet.** The chosen **Grown Pet** walks into the visible viewport:
  - If the **Pet** is already visible in the current viewport (including partially
    visible at an edge), it stays where it is and walks straight to the horizontal centre
    of the viewport on the floor.
  - If the **Pet** is outside the current viewport, it is automatically moved ("auto
    move") to just outside the nearer horizontal viewport edge, clamped to the walkable
    floor bounds, and then walks into view. This avoids a long walk across the whole
    Room.
  - The called **Pet** is visible in the viewport within 1 second of pressing its picture.
  - It walks at normal wandering speed to the horizontal centre of the viewport at a
    random floor height within the walkable floor bounds (drawn once per call), using
    the same walk cycle, facing, floor bounds, and depth ordering as normal wandering.
  - Once it reaches the centre of the viewport, it resumes normal random wandering (and
    autonomous play) as if nothing happened.
- **Calling all pets.** A full-width **Call all pets** button at the bottom of the
  chooser calls every **Grown Pet** at once. Each **Grown Pet** is called independently
  using the same per-Pet **Pet Call** rule: each gets its own random floor height drawn
  once per call, its own auto-move to just outside the nearer viewport edge when it is
  out of view, and its own call target at the horizontal centre of the viewport. Each
  ends any active **Room Item** interaction without satisfying a **Desire** or completing
  a **Room Prompt**, resets its own wander/autonomous targets, and resumes normal
  wandering on arrival. Starting to drag one called **Pet** cancels only that **Pet**'s
  call. After all pets are called, the chooser closes and the Room renders once. The
  button carries test hook `whistle-call-all` and the localized label German "Alle rufen"
  / English "Call all pets".
- Nothing else changes: no **Coins**, **Cookies**, **Desires**, expressions, **Room
  Prompts**, save fields, save version, or config values are involved. A **Pet Call** is
  free, unlimited, and session-only.

## User Stories

1. As a player, I want a whistle button at the bottom-right of the Room screen, so that I can call a Pet whenever I want.
2. As a player, I want the whistle button to stay fixed in the bottom-right corner while the Room pans, so that it is always reachable no matter where I am in the Room.
3. As a player, I want the whistle button to sit above the Room artwork without overlapping the snack box or the other fixed controls, so that it never blocks my other actions.
4. As a player, I want the whistle button to look like the game's other round icon buttons, so that it fits the cozy style and is easy to recognize.
5. As a player, I want the whistle button to have a localized label and tooltip in German and English, so that I understand what it does in my language.
6. As a player, I want pressing the whistle button to open a Pet chooser dialog, so that I can choose which Pet to call.
7. As a player, I want the Pet chooser to show only my Grown Pets, so that I am never offered an egg or a Hatchling that cannot walk.
8. As a player, I want each chooser entry to show the Pet's real picture with its Coat, so that I recognize each Pet at a glance.
9. As a player, I want each chooser entry to show the Pet's name and species, so that I can tell similar Pets apart.
10. As a player, I want the chooser to list my Grown Pets in the order I got them, so that the list stays predictable when I have several Pets.
11. As a player, I want pressing a Pet's picture to call that Pet, so that one tap is enough.
12. As a player, I want the chooser to close back to the Room as soon as I press a Pet's picture, so that I can watch the Pet come.
13. As a player, I want a top-left back button in the chooser, so that I can return to the Room without calling any Pet.
14. As a player, I want the chooser's back button to look and behave like the back button in every other dialog, so that navigation stays consistent.
15. As a player on a touch device, I want tapping the whistle button, a Pet picture, or the back button to not trigger a ghost tap on the next screen, so that navigation stays safe.
16. As a player, I want the whistle button to stay hidden while I only have an egg or a Hatchling, so that I am not offered a button that cannot call anyone yet.
17. As a player, I want the whistle button to appear as soon as I have a Grown Pet, so that I can start calling it right away.
18. As a player, I want the chosen Grown Pet to walk into the visible viewport, so that I can see it arrive.
19. As a player, I want a called Pet that is already visible in the viewport to stay where it is and walk straight to the viewport's centre, so that visible Pets do not jump around.
20. As a player, I want a called Pet that is outside the viewport to be automatically moved to just outside the nearest viewport edge first, so that I do not have to wait for it to cross the whole Room.
21. As a player, I want a Pet to the left of the viewport to enter from the left edge, so that it comes from the side where it was.
22. As a player, I want a Pet to the right of the viewport to enter from the right edge, so that it comes from the side where it was.
23. As a player, I want the called Pet to be visible in the viewport within 1 second of pressing its picture, so that the whistle feels responsive.
24. As a player, I want the called Pet to walk to the horizontal centre of the viewport, so that it comes to where I am looking.
25. As a player, I want the called Pet to stay on the floor at its current height while it walks, so that it does not walk up the wall.
26. As a player, I want the called Pet to walk at its normal wandering speed, so that the call feels like natural Pet movement.
27. As a player, I want the called Pet to show its normal walk cycle and face the direction it walks, so that the call looks like normal wandering.
28. As a player, I want the called Pet to keep its normal reactions and expressions while walking, so that nothing looks strange.
29. As a player, I want the called Pet to resume random wandering once it reaches the centre of the viewport, so that the Room stays alive after the call.
30. As a player, I want a called Pet that is busy playing with a Room Item to stop and come when called, so that the whistle always works.
31. As a player, I want calling a Pet away from a Room Item not to satisfy its Desire or complete a Room Prompt, so that the whistle is not a shortcut.
32. As a player, I want a dragged Pet to cancel its call, so that I stay in direct control whenever I grab it.
33. As a player, I want calling one Pet to leave every other Pet untouched, so that only the Pet I chose comes.
34. As a player, I want calling a second Pet while the first is still on its way to work independently, so that I can call another Pet without interrupting the first.
35. As a player, I want calling the same Pet again to send it to the centre of my current viewport, so that I can re-call it after panning.
36. As a player, I want a **Call all pets** button in the chooser that calls every Grown Pet at once, so that all my Pets come to me together.
37. As a player, I want each Pet called by **Call all pets** to walk independently to the viewport centre at its own random floor height, so that the calls do not interfere with each other.
38. As a player, I want dragging one called Pet to cancel only that Pet's call, so that the other called Pets keep walking.
39. As a player, I want the call to respect the walkable floor bounds, so that a Pet is never moved outside the Room or off the floor.
40. As a player at a Room edge where there is no space outside the viewport, I want the call to place the Pet as close to the viewport edge as the Room allows, so that it stays a valid Pet position and still comes.
41. As a player, I want calling a Pet not to pan the Room, so that my current view stays where I put it.
42. As a player, I want calling a Pet not to change my Coins, Cookies, Desires, expressions, or Room Prompts, so that the whistle only affects movement.
43. As a player, I want the whistle to be free and always available with no cooldown or limit, so that play stays relaxed and pressure-free.
44. As a player, I want the call to be session-only and not stored in my save, so that reloading returns my Pets to normal wandering.
45. As a player on a phone or on a desktop, I want the whistle button and chooser to work at both sizes, so that the feature works wherever I play.
46. As a player with many Grown Pets, I want the chooser list to scroll inside the dialog, so that every Pet stays reachable.
47. As a player using a screen reader, I want the whistle button and every Pet picture button to have clear accessible names, so that I can use the feature without seeing the pictures.
48. As a player, I want the whistle icon to follow the cozy art style and read as a recognizable blue classic whistle, not a pink tool or key, and I want the whistle button and every Pet picture button and back button to remain keyboard accessible.
49. As a player, I want the whistle button to not start Room panning or edge autoscroll when I press it, so that controls never fight over my touch.
50. As a player, I want the chooser to use the shared dialog layout with its title and sparkles, so that every dialog in the game feels the same.
51. As a player, I want the whistle feature's icon to follow the game's cozy art style, so that it feels part of the Room.
52. As a developer, I want the call rule to be species-agnostic and driven by the existing Pet and Room data, so that new Pets work with the whistle with no extra content.
53. As a developer, I want the call to reuse the existing wandering movement, so that floor bounds, barriers, pointer slowdown, walk animation, and depth ordering stay consistent.
54. As a player, I want the chooser to keep the rest of the game running while it is open, so that the Room never freezes.
55. As a player, I want the chooser to be the only new screen and not change the shop, closet, minigame, settings, or Pet Exchange dialogs, so that existing flows keep working as before.

## Implementation Decisions

### Domain terms

- Add **Whistle**: the fixed control at the bottom-right of the Room view that opens the **Pet chooser** to call a **Grown Pet**. Always available when at least one **Grown Pet** exists; free, unlimited, no cooldown. Avoid: bell, horn, call button.
- Add **Pet Call** (or **Call**): choosing a **Grown Pet** in the **Whistle** chooser so it walks to the horizontal centre of the current Room viewport, auto-moving it to just outside the nearer viewport edge when it is not visible. Avoid: summon, recall, command, teleport (when naming the whole behaviour; the auto-move is only one step of a call).
- Add **Whistle chooser** (or **Pet chooser**): the dialog opened by the **Whistle**, listing every **Grown Pet** as a picture button. Avoid: pet menu, selector.

### Whistle control

- The **Whistle** is a new viewport-fixed control on the Room screen, rendered at the bottom-right corner of the Room view only while the player has at least one **Grown Pet** (the same condition the snack box uses). With only an egg or a **Hatchling** the control is absent, so the chooser can never be empty.
- It is a real focusable button in the game's round icon-button style: the same circular pastel button, bottom edge, and soft plum shadow as the top action buttons, with a classic whistle icon SVG drawn in the same simple 64x64 flat-icon style as the existing icon assets. The whistle uses a non-pink blue fill (`#d6f0ff` to `#a8dcff` to `#7fc8f5`), a darker blue outline, a blue mouthpiece/slot accent, a top-left white highlight, and at most one gold sparkle; it has a rounded chamber, straight mouthpiece with a visible blow end, narrow top sound slot, lanyard ring, and sound-wave arcs, with no text or raster art.
- It lives as a fixed sibling of the panning Room canvas layer in the Room view, so it never moves when the Room pans, and it paints above Room content at the action-button stacking level. The existing interactive-element guard treats it as a control, so pressing it never starts Room panning or edge autoscroll.
- It activates on `click` after the pointer or tap ends (never on `pointerdown`), per the UI style guide, so the chooser cannot open under a live touch.
- Accessible name, tooltip, and `aria-haspopup="dialog"` come from the localized button label (new German/English i18n entries: German "Pfeife", English "Whistle"). Test hook: `open-whistle`.

### Whistle chooser dialog

- Opens as a full-screen dialog in the Room view using the shared dialog layout: top-left icon-only arrow-left back button with the standard "Back to room" accessible label/tooltip (existing i18n key) and a screen-specific leave hook (`leave-whistle`), a localized title (new German/English i18n entries: German "Haustier rufen", English "Call a pet"), and the shared header sparkles. Content is centered below the fixed header and scrolls if needed, matching the other dialogs.
- The content lists every **Grown Pet** in acquisition order — never eggs or **Hatchlings** — as a full-width picture button per **Pet**: the **Pet**'s sprite rendered with its **Coat** and a neutral face (the same rendered look as the **Pet** in the **Room** and the Pet Exchange send chooser), its **Pet Name** in display form, and its species display name. Each option carries test hook `whistle-pet` and `data-pet` set to the **Pet Definition** id.
- Pressing a **Pet** option activates on click: the chooser closes back to the **Room** and that **Pet** is called. Pressing the back button closes the chooser back to the **Room** without calling any **Pet**.
- The chooser is session UI state like the shop, closet, and exchange screens: it replaces the Room content while open, the HUD stays, the frame loop keeps running, and closing re-renders the Room with the same pan. Opening/closing the chooser does not pause, save, or change the game state. Resetting the game also clears the chooser and any in-progress calls.

### Pet Call rule

- **Visible viewport span.** When a **Pet** is chosen, the visible horizontal span of the Room view is mapped into the Room's center-relative cqw coordinates from the current dynamic Room layout and current pan using the existing layout/coordinate helpers (no new coordinate scheme). Because 1 cqw is 1% of the Room view's width, the visible span is 100 cqw wide; its horizontal midpoint is the **viewport centre**.
- **Visible in the viewport.** A **Pet** is visible in the viewport when its rendered sprite box (width equal to the current **Grown Pet** size, centered on its position) overlaps the visible horizontal span. Pets are always vertically inside the Room view because the Room view shows the full Room height.
- **Auto-move when out of view.** If the called **Pet**'s whole sprite box lies left of the visible span (or wholly right of it), the **Pet** is immediately moved to just outside the nearer horizontal viewport edge: its centre is placed half a **Pet** width plus a small named edge margin beyond that edge (left edge for a **Pet** on the left, right edge for a **Pet** on the right), at the same random floor height drawn for the call, then clamped into the current walkable floor bounds. The edge margin is a small named constant (e.g. 1 cqw) chosen so the **Pet**'s sprite crosses into the viewport well under 1 second at the configured wander speed. A **Pet** that is already visible (including partially visible at the viewport edge) is not moved.
- **Call target.** The target is the horizontal centre of the visible viewport at a random floor height within the walkable floor y-range (`bounds.minY` to `bounds.maxY`), drawn once per call and clamped into the walkable floor y-range; the same drawn height is also used for any out-of-view auto-move start position. The target is fixed at the moment of choosing; any later panning does not move it.
- **Walking.** While called, the **Pet** walks toward the call target with the existing wandering movement rule: existing wander speed, pointer-over slowdown, walkable floor bounds, item bottom-border routing, walk cycle, facing flips, and floor-depth ordering all apply unchanged. The **Pet** may walk diagonally to the viewport centre when the drawn random height differs from where it started; the drawn height stays fixed for the call. While called, the **Pet** does not pick autonomous **Room Item** interactions or random wander targets.
- **Interrupting an interaction.** Calling a **Pet** that is in an active **Room Item** interaction ends that interaction so the **Pet** comes. Ending it this way does not satisfy a **Desire**, complete a **Room Prompt**, or award anything.
- **Arrival and resume.** The call ends when the **Pet** is within the existing wander arrival distance of the call target (1 cqw), or when it cannot make progress toward the target. The **Pet** then resumes normal wandering: it picks a fresh random wander target (or autonomous interaction) exactly as the wander loop normally does.
- **Precedence.** Starting to drag a called **Pet** cancels the call, and dropping behaves exactly as today. Calling the same **Pet** again recomputes the auto-move and target for the current viewport and resets its call target. Calling another **Pet** never changes this **Pet**'s call. Only the chosen **Pet** is ever moved or interrupted.
- **1-second visibility guarantee.** The auto-move start just outside the viewport edge plus walking toward the centre at `pet.wanderSpeed` makes the called **Pet** visible in the viewport within 1 second of pressing its picture on both phone and desktop sizes (with the shipped 6.8 cqw/s it crosses the edge in about `edge margin / speed` ≈ 0.15 s, and still well under 1 s with the pointer-over slowdown). A **Pet** that was already visible satisfies this immediately.
- **State and persistence.** The call target is session-only motion state stored alongside the existing per-**Pet** wander and autonomous targets, never saved. No save schema or version change. Any in-progress call is lost on reload and the **Pet** resumes from its saved position; the auto-moved position is only saved through the existing periodic wander saves like any other movement.
- **No side effects.** Calling a **Pet** does not pan the Room, change **Coins**/**Cookies**, **Desires**, expressions/hearts/eating, **Room Prompts**, or the **Pet**'s name/**Coat**/outfits, and adds no config values or dependencies. No new ADR is required.

### Localization and shared UI contracts

- Add German and English i18n entries for the **Whistle** button label/tooltip and the chooser title; reuse the existing "Back to room" key for the chooser back button. The chooser uses the shared dialog layout, the shared pet sprite/Coat rendering, and the shared round-button, shadow, and pressed-state styles from the UI style guide.

## Testing Decisions

- **Good tests.** Tests assert only external, player-observable behaviour: what is on screen, which controls are present, accessible names, rendered pet positions measured relative to the Room viewport and canvas, and pet motion over time. They never assert private internals or intermediate implementation details. Timing assertions use browser-observable positions, not internal state.
- **Seams (confirmed with the user).** The Playwright browser e2e suite remains the seam for control presence and call behavior; a focused unit asset check also reads `public/assets/icons/whistle.svg` to verify its 64x64 viewBox, `whistle-`-prefixed gradient id, blue palette, and absence of the prohibited pink hexes. No DOM-unit harness or new DOM-unit layer is needed.
- **Tests to add:**
  - **Whistle control and placement:** with a **Grown Pet**, at phone and desktop sizes, `open-whistle` is visible, is a real button with the localized accessible name/tooltip and a loaded icon, sits in the bottom-right of the Room view, does not overlap the snack box or the other fixed controls, and keeps the same viewport position while the Room pans (it is fixed, not part of the panning layer). On a fresh save with only an egg, and on a save with a **Hatchling**, `open-whistle` is absent; after the **Pet** grows up and on a reload of a grown-pet save it is present.
  - **Chooser dialog:** pressing `open-whistle` opens the shared dialog layout with the top-left `leave-whistle` back button (icon-only, standard back accessible name/tooltip), the localized title, and the header sparkles. The chooser lists all **Grown Pets** in acquisition order as `whistle-pet` buttons with `data-pet`, each showing its **Coat**-rendered sprite picture plus name and species; eggs and **Hatchlings** are not listed. Pressing the back button returns to the Room without calling any **Pet** (no pet starts moving toward the viewport centre). Real touch taps on the whistle button, a **Pet** option, and the back button (using the existing CDP touch helper) do not ghost-tap another control.
  - **Call from inside the viewport:** seed a **Grown Pet** at a known position inside the viewport, open the chooser, and press its picture. The dialog closes, the chosen **Pet** walks toward the horizontal centre of the viewport at a random floor height within the walkable floor bounds (constant during the walk, possibly different from its starting height), its rendered x approaches the viewport centre within tolerance, and then it resumes wandering (it later moves away again, with deterministic randomness or polling). A second seeded **Pet** is not pulled to the centre and keeps its own behaviour.
  - **Call from far outside the viewport:** seed a wider Room (so it can be panned) with a **Grown Pet** wholly outside the current viewport on one side, pan to the other side, and call it. Immediately after choosing, the **Pet** is positioned just outside the nearer viewport edge (within the walkable bounds), is visible in the viewport within 1 second of the press (measured from the click), enters from that side, walks to the viewport centre, and then resumes wandering. Cover the mirrored case (pet on the other side, or viewport panned the other way) and the clamped case where the viewport is at the canvas edge with no Room space outside it.
  - **Precedence and edge cases:** calling a **Pet** that is busy with a placed **Room Item** interaction ends the interaction and brings it (with no **Desire** satisfaction or **Room Prompt** completion); dragging a called **Pet** cancels the call and dropping behaves as before; re-calling the same **Pet** after panning sends it to the new viewport centre; calling a second **Pet** leaves the first call in progress.
  - **Call all pets:** pressing the `whistle-call-all` button calls every **Grown Pet** at once; all called pets walk toward the viewport centre (each at its own random floor height), per-pet independence holds (dragging one called pet cancels only that pet's call while the others keep walking), out-of-view pets auto-move for each pet, and the chooser closes with a single render.
  - **Side-effect guard:** the main call test also asserts **Coins** and **Cookies** are unchanged, no prompt completes, and the persisted save still has the current save version with no call fields.
  - **Full validation:** `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` (or `npm run test:all`) all pass with the existing suite green.
- **Prior art:** the existing wandering e2e tests (walk cycle/facing, autonomous item play, unreachable-border re-targeting), the pan helpers and fixed-UI-stays-put tests, the shared dialog layout test, the Pet Exchange chooser tests (coated pet picture lists), the touch ghost-tap tests, and the `__roomTest` position/hatch-center measurement helpers. Use the existing routed-config helper to tune `pet.wanderSpeed` and disable autonomous play where a test needs deterministic or faster behaviour, and pin `Math.random` where targets must be deterministic; keep the shipped wander speed for the 1-second visibility assertion.

## Out of Scope

- Sound or a whistle audio effect (sound design is out of scope for the game).
- Any new config values or tuning knobs; the call uses the existing wander speed, layout, and walk bounds, and the 1-second visibility bound is met by the fixed auto-move edge margin.
- Calling eggs or **Hatchlings**, or making a **Hatchling** walk or leave its shell.
- Panning or zooming the Room to the called **Pet**, or following it with the camera.
- Teleporting the **Pet** straight to the viewport centre (only an out-of-view **Pet** is auto-moved to just outside the viewport edge; everything else walks).
- A persistent "called" state across reloads, cooldowns, costs, limits, rewards, **Room Prompts**, or new save fields/version.
- Changing pet wandering, barrier routing, interaction, **Desire**, or expression rules beyond ending an active item interaction when called.
- Changing the Pet Exchange chooser, **Closet**, shop, minigames, settings, or existing dialogs; only the shared layout and visual patterns are reused.
- New pets, outfits, **Room Items**, menus, or settings; selecting multiple pets at once.
- Showing the **Whistle** on other screens (minigame, closet, shop, exchange, settings) — it belongs to the Room screen only.
- Additional keyboard shortcuts or an Escape key handler beyond the shared dialog back button and real focusable buttons.
- A new ADR, new runtime dependency, network call, analytics, or save migration.

## Further Notes

- The 1-second promise is a visibility budget, not a delay: the **Pet** starts walking immediately, and the auto-move to just outside the viewport edge is what makes the budget hold even when the **Pet** was far across a wide Room. Walking from just outside the edge to the viewport centre then takes a few seconds at normal wander speed, intentionally matching the feel of normal wandering.
- Hiding the **Whistle** until a **Grown Pet** exists avoids an empty chooser for a child in the egg/**Hatchling** stage, while making the control appear as soon as the first **Pet** grows up.
- "Outside the viewport" means the **Pet**'s whole sprite is off-screen; a **Pet** partially visible at a viewport edge is treated as visible and walks in without a jump.
- Suggested test hooks: whistle button `open-whistle`, chooser back button `leave-whistle`, chooser Pet options `whistle-pet` with `data-pet`, and the new icon asset loaded inside the whistle button.
- No new runtime dependencies, config values, or save changes are introduced; the engine gains one pure call-planning helper for the viewport auto-move/target geometry, while the UI keeps the session-only call motion state and drives it with the existing wandering movement.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` and the domain docs this feature changes when implemented:

- `GLOSSARY.md`: add **Whistle**, **Pet Call**, and **Whistle chooser** terms.
- `docs/specs/pet-lifecycle.md`: add a **Call** subsection under **Wander** describing the viewport call, auto-move, walk-to-centre, arrival/resume, interaction and drag precedence, and session-only state.
- `docs/specs/room-layout.md`: list the **Whistle** among the fixed viewport controls (bottom-right, not panning with the Room) and note the visible-viewport span mapping used by the call.
- `docs/architecture.md`: add the **Whistle** UI module to the module structure, note the Pet Call in the Room/Pet lifecycle content, domain vocabulary, and testing strategy.
- `docs/specs/index.md`: add the **Whistle** feature row (no ADRs) once implemented.
- `.scratch/kitten-game-v1/spec.md`: update **Solution**, append the **User Stories**, add the **Implementation Decisions** for the whistle control, chooser dialog, Pet Call rule, localization, and unchanged configuration/persistence, update **Testing Decisions** to the confirmed single e2e seam, and keep sound/audio and other new features in **Out of Scope**.
- No new ADR; no config or save schema changes.
