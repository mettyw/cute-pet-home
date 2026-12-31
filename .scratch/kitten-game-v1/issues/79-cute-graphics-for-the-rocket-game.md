# 79: Add cuter graphics to the rocket (cannon) minigame

**What to build:** Give the rocket game — the Cannon minigame (`Triff das Ziel!` / `Hit the target!`) — a much cuter kawaii visual design while keeping every rule, control, coordinate, test id, and gameplay interaction unchanged. Today the game is drawn from plain CSS shapes: a flat blue-pink square with a brown rounded-bar cannon, a CSS bullseye target, a thin pink dashed trajectory and a plain pink ball. Replace that placeholder look with cohesive pastel anime-kawaii art and matching styling following `docs/art-style-guide.md` (soft rounded shapes, gentle gradients, pastel palette, tiny sparkles, darker-shade outlines, top-left highlights, no text in assets, no raster images/filters/external fonts):

- **Scene backdrop:** a cute pastel sky/playground scene for `.cannon-scene` (e.g. soft gradient sky, fluffy pink/white clouds, tiny stars/sparkles, gentle rolling hills or cozy floor at the bottom; 1–2 gradients, 0–2 tiny sparkles, no busy detail that competes with the target or rocket). It should fill the square scene at phone and desktop sizes without stretching artifacts or hiding the target/trajectory.
- **Rocket/cannon launcher:** replace the brown `.cannon` bar with a cute kawaii launcher/rocket sprite (rounded pastel body, cute face or star emblem, little fins/highlight, rosy cheek), rendered from an SVG asset. Keep its base/pivot at the configured `cannonPosition` with the existing aim transform (`translateY(-50%) rotate(-angle)`) so angle 0 points right and the visible barrel/nose aligns with the trajectory preview.
- **Target:** replace the CSS bullseye `.cannon-target` with a cute kawaii target (e.g. a smiling star/planet or soft pastel bullseye with a cute face, cheeks, and highlight), still centered on its `left`/`top` target coordinates at the existing target size. It must read clearly against the backdrop and look like the thing the rocket wants to hit.
- **Trajectory and projectile:** style the `.cannon-preview` dotted aiming trail and `.cannon-shot` fired path as soft pastel dotted/rounded trails (preview distinct from the fired shot), and replace the plain pink `.cannon-ball` with a cute projectile (e.g. glowing star/bubble or tiny rocket ball with a highlight; optional tiny sparkle/sparkle trail) that still marks the last shot's end point. Trajectory remains purely decorative and non-interactive.
- **Controls finish:** give the angle/power sliders and the fire button a matching cute pastel treatment (rounded pastel tracks/thumbs, soft shadow/pressed states consistent with `docs/ui-style-guide.md`, optional cute rocket/spark icon on the fire button) while keeping the localized labels and existing input/button markup, test ids, values, ranges, disabled state, and behavior.
- **Asset implementation:** add the new art as SVG files under `public/assets/minigames/` (e.g. `cannon-scene.svg`, `cannon-rocket.svg`, `cannon-target.svg`, `cannon-projectile.svg`) and reference them through relative `assets/minigames/...` paths; all SVG ids must be globally unique across the game (prefix cannon asset ids, e.g. `cannon-`). Update `src/ui/cannon.ts` and `src/style.css` only as needed to render the new art and styles. Keep the decorative layers `pointer-events: none`, keep the scene square and responsive, and leave the engine, config, save, i18n copy, trajectory math, target placement, hit detection, reward flow, and all existing test ids (`cannon-scene`, `cannon-target`, `cannon-angle`, `cannon-power`, `cannon-fire`, `cannon-preview`, `cannon-shot`, `cannon-ball`) working unchanged.

**Spec:** `docs/specs/minigames.md` — **Cannon**; `docs/art-style-guide.md` — **Detail level** (add minigame/rocket-game art class and motifs); `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions — Minigames**, **Graphics and animation** (minigame art asset note), **Testing Decisions** (visual/asset coverage). Spec delta: update these sections in the same commit as the artwork.

**Blocked by:** None (the Cannon minigame and its e2e coverage already exist).

**Status:** done

- [x] `.cannon-scene` uses a cute pastel kawaii SVG backdrop that fills the square scene cleanly at phone and desktop sizes and keeps the target, rocket, trajectory, and controls legible
- [x] The launcher is a cute kawaii SVG rocket/cannon sprite pivoting at `cannonPosition`, with its aim direction visually matching the trajectory preview at every angle
- [x] The target is a cute kawaii SVG target centered on the resolved target coordinates at the existing size, clearly readable against the backdrop
- [x] Trajectory preview/shot and projectile use cute pastel styling with a visible projectile at the shot end point, and remain decorative/non-interactive
- [x] Sliders and fire button get a matching pastel cute finish without changing their markup contract, test ids, localized labels, ranges, disabled state, or behavior
- [x] New SVG assets live under `public/assets/minigames/` with unique `cannon-` prefixed ids, follow `docs/art-style-guide.md` (gradients, pastel palette, darker outlines, highlights, no text/raster/filters), and load at the in-game size
- [x] The existing Cannon completion e2e test stays green, and focused Playwright assertions cover the new cannon assets loading/rendering at phone and desktop sizes
- [x] No engine, config, save, i18n, trajectory calculation, target/hit rules, or reward-flow changes
- [x] Specs and art-style docs listed under **Spec** are updated in the same commit
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments


## Comments

Implemented: replaced CSS placeholder cannon art with cute pastel kawaii SVG assets
(cannon-scene.svg, cannon-rocket.svg, cannon-target.svg, cannon-projectile.svg) under
public/assets/minigames/ with cannon- prefixed ids. Updated src/ui/cannon.ts to render
SVG assets and src/style.css for cute pastel styling (scene backdrop, launcher pivot,
target, trajectory/shot, projectile, sliders, fire button). Updated docs/specs/minigames.md,
docs/art-style-guide.md, and .scratch/kitten-game-v1/spec.md.
