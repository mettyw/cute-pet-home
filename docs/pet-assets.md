# Pet asset contract

Shared anchors and SVG structure for every **Pet**'s **Grown Pet** sprite, **Hatchling**, and egg. Style and detail level: `docs/art-style-guide.md`.

## Grown Pet sprite

Each **Pet Definition** references its sprite via `assets.sprite`.
`test/pet-asset.test.ts` validates every configured pet automatically against this contract. The kitten (`public/assets/kitten.svg`) is the reference example.

`viewBox="0 0 120 120"`. The sprite is center-anchored (`translate(-50%, -50%)`), so its center (60, 60 SVG units) sits on `state.pets[].position`. To convert SVG units to percentages of the sprite box: `x% = svg_x / 1.2`, `y% = svg_y / 1.2` (relative to the sprite box, not the Room; the Pet's horizontal Room coordinate is a center-relative cqw offset, see `docs/layout-scheme.md`).

The Grown Pet's rendered sprite width (`--pet-size`) is also the sizing unit for interactable room objects; see `docs/layout-scheme.md`.

Anchors are fixed by the game code; keep each part inside its box so expressions, walking, and outfits keep matching:

| Part | SVG box (x, y, w, h) | Size / notes |
|------|----------------------|--------------|
| Left eye | 39.5, 44.5, 13, 15 | center (46, 52); neutral eye ellipse rx 6.5, ry 7.5 |
| Right eye | 67.5, 44.5, 13, 15 | center (74, 52); mirrored from the left eye |
| Eye line (happy / very happy / super-happy) | 38–82, y 40–56 | closed-eye arcs sit on the same centers as the neutral eyes |
| Left paw / foot | 37.5, 106, 17, 12 | center (46, 112); ellipse rx 8.5, ry 6 |
| Right paw / foot | 65.5, 106, 17, 12 | center (74, 112); mirrored from the left paw |
| Tail | 84–118, 52–98 | base at (84, 98), tip near (100, 52); rotates around the base; stays on the right side; the tip must clear the head and body so it stays visible behind them |
| Head | 24–96, 14–86 | circle center (60, 50), r 36 |
| Body | 32–88, 83–117 | ellipse center (60, 100), rx 28, ry 17 |
| Left ear | 20–47, 8–36 | ear twitch origin at (32, 30) |
| Right ear | 73–100, 8–36 | ear twitch origin at (88, 30) |
| Super-happy blush | left 22–42, right 78–98, y 57–69 | `.blush.blush-l` / `.blush.blush-r` |

Required SVG structure (class names drive CSS animations and expressions):

- `.tail` — tail group; rotates around its base for idle sway and faster walk wag. Its tip must clear the head and body so it stays visible behind them (see `keeps the tail tip visible past the head and body` in `test/pet-asset.test.ts`).
- `.paw-l` and `.paw-r` — front paws; lift alternately during the walk cycle.
- `.ear-l` and `.ear-r` — ears; twitch on idle.
- `.face.face-neutral`, `.face.face-happy`, `.face.face-very-happy`, `.face.face-super-happy` — the four expression groups; only the one matching `data-expression` shows. Each neutral eye is wrapped in `.eye` for the blink animation.
- The super-happy face keeps 5–6 `.sparkle.sparkle-N` elements, `.blush.blush-l` / `.blush.blush-r` cheeks with an inner blush layer (`fill="#ff8fb3" opacity="0.28"`), and blush lines (`stroke="#ff8fb3"`).
- The sprite faces right by default; the game mirrors the shared `.pet-layer` (sprite plus overlays) with `scale: -1 1` when walking left, so keep the tail on the right and the face symmetric.
- SVG `id`s (gradients and other defs) must be unique across configured **Pets** because all pet sprites are inlined into the same document; prefix them per pet (the asset contract test enforces it).

Outfit overlays sit relative to the sprite box and assume the anchors above:

| Outfit | Sprite box (x%, y%, w%) | Anchor it must cover |
|--------|-------------------------|----------------------|
| Sunglasses (cool) | left 31%, top 35%, width 38% | both eyes (centers 38.3% / 61.7% x, 43.3% y) |
| Sunglasses (cute) | left 27.5%, top 33.5%, width 45% | both eyes |
| Hat | left 29%, top 8.6%, width 42% | top band of the head between the ears (head top y 11.7%) |
| Scarf | left 27.5%, top 65.5%, width 45% | neck above the body (body top y 69.2%) |
| Shoes | left 30%, bottom -1%, width 40% | both paws (centers 38.3% / 61.7% x, 93.3% y) |

Overlays may overhang the sprite box by up to 2% (e.g. shoes `bottom: -1%`). Keeping the anchors above fits every existing outfit; the asset contract test derives each overlay box from CSS and the outfit SVG's aspect ratio and asserts it covers the anchor center. In the closet the pet is shown larger (80% of the closet stage); the same anchors apply with the closet overlay positions scaled to match.

## Hatchling and egg constraints

`assets.hatchling` and `assets.egg` are validated for every configured pet:

- **Egg** (Starter Egg for the starting Pet, bought egg for later Pets): `viewBox="0 0 100 120"`, a `.egg-body` group, and six `.cracks.cracks-1` … `.cracks-6` groups (revealed progressively).
- **Hatchling**: `viewBox="0 0 120 120"`, a `.hatch` group for the bob animation, and `.eye` groups for the blink animation.
