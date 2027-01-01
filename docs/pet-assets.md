# Pet asset contract

Shared anchors and SVG structure for every **Pet**'s **Grown Pet** sprite, **Hatchling**, and egg. Style and detail level: `docs/art-style-guide.md`.

## Grown Pet sprite

Each **Pet Definition** references its sprite via `assets.sprite`.
`test/pet-asset.test.ts` validates every configured pet automatically against this contract. The kitten (`public/assets/kitten.svg`) is the reference example.

### Species distinctiveness

Pets share the same anchor boxes and outfit overlays so every outfit fits every species, but each species must still be instantly recognizable by its own silhouette, features, and markings. The shared contract fixes *where* things attach (eyes, paws, tail, head, ears), not *what* the animal looks like.

- **Silhouette and proportions.** Each species keeps the shared anchor boxes but may vary ear shape and placement, head width, body shape, tail set and carriage, and any species-defining appendages (antlers, mane, horns, tusks, trunk) within those boxes. Do not make every pet the same circle-head-plus-oval-body with only a color change.
- **Species-defining features.** Give each animal its iconic trait: the reindeer's antlers, the zebra's stripes and upright mane, the capybara's blunt snout and small ears, the kitten's pointed ears and whiskers. These features are part of the base art, not hidden behind a pattern layer — a `plain` coat must still read as that species.
- **Base art vs. pattern layers.** Species-defining markings that are always present (a zebra's stripes, a reindeer's antler shape) belong in the base art so they show on every coat. Pattern layers add optional variation on top and are hidden by default.
- **Face and expression.** Keep the shared eye anchors and expression groups, but vary brow shape, muzzle, nose, mouth line, and cheek structure per species so faces read differently at pet size.
- **No copy-paste features.** Do not copy a feature from one species onto another (cat whiskers on a reindeer, a mane on a kitten). Each feature must belong to the species it describes.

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
- `.face.face-neutral`, `.face.face-happy`, `.face.face-very-happy`, `.face.face-super-happy` — the four expression groups; only the one matching `data-expression` shows (the inline Cookie Jump sprite uses `data-expression="neutral"`). Each neutral eye is wrapped in `.eye` for the blink animation; the shared stylesheet applies the blink to `.pet`, `.closet-pet`, `.hatchling`, and `.cookie-jump-pet` inlined sprites.
- The super-happy face keeps 5–6 `.sparkle.sparkle-N` elements, `.blush.blush-l` / `.blush.blush-r` cheeks with an inner blush layer (`fill="#ff8fb3" opacity="0.28"`), and blush lines (`stroke="#ff8fb3"`).
- The sprite faces right by default; the game mirrors the shared `.pet-layer` (sprite plus overlays) with `scale: -1 1` when walking left, so keep the tail on the right and the face symmetric.
- SVG `id`s (gradients, `clipPath`s, pattern layers, and other defs) must be globally unique across every configured **Pet**'s **Grown Pet** sprite, **Hatchling**, and egg because all of them are inlined into the same document; new ids (pattern layers, clips, and Hatchling gradients) are prefixed per pet (the asset contract test enforces it). Existing grown gradient ids referenced by tests (`iris`, `cy-iris`, `rd-iris`, and the fur/belly gradients) are preserved as-is and remain unique; Hatchling gradients are prefixed per species/hatch (for example `kitten-hatch-fur`, `capybara-hatch-fur`, `rd-hatch-fur`).

Outfit overlays sit relative to the sprite box and assume the anchors above:

| Outfit | Sprite box (x%, y%, w%) | Anchor it must cover |
|--------|-------------------------|----------------------|
| Sunglasses (cool) | left 31%, top 35%, width 38% | both eyes (centers 38.3% / 61.7% x, 43.3% y) |
| Sunglasses (cute) | left 27.5%, top 33.5%, width 45% | both eyes |
| Sunglasses (googly) | left 27.5%, top 33.5%, width 45% | both eyes |
| Sunglasses (star) | left 27.5%, top 33.5%, width 45% | both eyes |
| Sunglasses (heart) | left 27.5%, top 33.5%, width 45% | both eyes |
| Hat | left 29%, top 8.6%, width 42% | top band of the head between the ears (head top y 11.7%) |
| Hat (bow) | left 29%, top 8.6%, width 42% | top band of the head between the ears (head top y 11.7%) |
| Hat (beret) | left 29%, top 8.6%, width 42% | top band of the head between the ears |
| Hat (crown) | left 29%, top 8.6%, width 42% | top band of the head between the ears |
| Scarf | left 27.5%, top 65.5%, width 45% | neck above the body (body top y 69.2%) |
| Scarf (striped) | left 27.5%, top 65.5%, width 45% | neck above the body |
| Scarf (bow) | left 27.5%, top 65.5%, width 45% | neck above the body |
| Shoes | left 30%, bottom -1%, width 40% | both paws (centers 38.3% / 61.7% x, 93.3% y) |
| Shoes (sneakers) | left 30%, bottom -1%, width 40% | both paws (centers 38.3% / 61.7% x, 93.3% y) |
| Shoes (boots) | left 30%, bottom -1%, width 40% | both paws |
| Shoes (sandals) | left 30%, bottom -1%, width 40% | both paws |

Overlays may overhang the sprite box by up to 2% (e.g. shoes `bottom: -1%`). Keeping the anchors above fits every existing outfit; the asset contract test derives each overlay box from CSS and the outfit SVG's aspect ratio and asserts it covers the anchor center. In the closet the pet is shown larger (80% of the closet stage); the same anchors apply with the closet overlay positions scaled to match.

## Coat art contract

Every configured **Pet**'s **Grown Pet** sprite and **Hatchling** share one palette-role system and one pattern-layer structure, so a single sprite per species serves every **Coat**.

### Palette roles and CSS custom properties

| Role | JSON key | CSS custom property | Paints |
|------|----------|---------------------|--------|
| Fur light | `furLight` | `--pet-fur-light` | Fur gradient highlight stop |
| Fur mid | `furMid` | `--pet-fur-mid` | Fur gradient mid stop, tail fur |
| Fur dark | `furDark` | `--pet-fur-dark` | Fur gradient shade stop, tail fur |
| Belly light | `bellyLight` | `--pet-belly-light` | Belly/cream gradient highlight, muzzle, ear highlight, tail highlight |
| Belly dark | `bellyDark` | `--pet-belly-dark` | Belly/cream gradient shade, tail tip |
| Marking | `marking` | `--pet-marking` | Pattern marking layers |
| Outline | `outline` | `--pet-outline` | Fur strokes: forehead/cheek stripes, belly lines, whiskers, paw contours |

Each species' **Grown Pet** and **Hatchling** reference the roles as CSS custom properties with the species default palette color as the fallback value, for example `stop-color="var(--pet-fur-light, #fff4e0)"`, `stroke="var(--pet-outline, #e29a5f)"`, or `fill="var(--pet-marking, #d98f52)"`. The renderer applies the resolved palette's roles per **Coat Section** as `--pet-*` custom properties on the rendered **Pet** root (Fur → `furLight`/`furMid`/`furDark`/`outline`; Belly → `bellyLight`/`bellyDark`; Markings → `marking`), and the inlined SVG inherits them; when an SVG is rendered standalone (for example as an image), the fallback values draw the species default palette.

Structural colors stay fixed and never use palette variables: eye iris and highlights, brow/mouth line color, blush pink (including the exact super-happy `fill="#ff8fb3" opacity="0.28"` and `stroke="#ff8fb3"` markup), mouth and tongue, sparkles, nose, ear interior, paw pads, ground shadow, and the Hatchling/egg shell.

### Palette definition asset

Each species has one palette definition asset referenced by its **Pet Definition** through `assets.palettes` (conventionally `public/assets/<petId>-palettes.json`, matching the **Pet Definition** `id`, for example `kitten-palettes.json`, `capybara-palettes.json`, `reindeer-palettes.json`); the startup loader fetches the configured path, never a hard-coded per-pet filename. It maps every configured palette ID for that animal to all seven roles:

```json
{
  "cream": {
    "furLight": "#fff4e0",
    "furMid": "#ffdcae",
    "furDark": "#f2b57e",
    "bellyLight": "#fffef8",
    "bellyDark": "#fff3da",
    "marking": "#d98f52",
    "outline": "#e29a5f"
  }
}
```

- Keys are exactly the **Pet Definition**'s configured lowercase kebab-case palette IDs (letters, digits, and single hyphens, starting with a letter; no missing and no extra IDs); every role value is a valid 6-digit hex color.
- The first configured palette is the species default: every fallback in that species' **Grown Pet** and **Hatchling** matches its role colors, so standalone rendering produces the plain default look.
- The loader validates the palette asset before applying it: the top level and every palette entry must be plain JSON objects, and only valid 6-digit hex role colors are set as CSS custom properties. Missing or invalid roles therefore leave the SVG's own `var(--pet-*, fallback)` values in place instead of overriding them.
- Palette authoring constraints (per-animal hues, contrast, darker-shade outlines, "no blue cat") live in `docs/art-style-guide.md`.

### Pattern marking layers

Every configured non-plain pattern ID has named, clipped marking layer groups in both the **Grown Pet** sprite and the **Hatchling**; `plain` has no layer at all.

- **Naming.** A Grown Pet layer is `<g id="<petId>-pattern-<patternId>-<part>" class="coat-pattern coat-pattern-<patternId>" clip-path="url(#<petId>-clip-<part>)" display="none">`. A Hatchling layer uses the same classes with a hatch-prefixed id and clip: `id="<petId>-hatch-pattern-<patternId>-<part>"` and `clip-path="url(#<petId>-hatch-clip-<part>)"`. Parts used by the shipped art are `head`, `body`, `tail`, `paw-l`, `paw-r`, and `ear-l`/`ear-r`.
- **Clipping.** Each `clipPath` in `<defs>` (`<petId>-clip-<part>` for the Grown Pet, `<petId>-hatch-clip-<part>` for the Hatchling) repeats the matching coat silhouette shape (`circle` for the head, `ellipse` for body/paws, ear or tail outline `path`), so markings stay inside the coat and never leak outside the animal.
- **Color.** Marking layer shapes use only `var(--pet-marking, <default marking>)` for fill/stroke, so every palette works with every pattern.
- **Layering and motion.** Head layers sit inside `.head` beneath blush, nose, whisker lines, and the four `.face.face-*` expression groups; ear layers sit inside `.ear-l`/`.ear-r` beneath the ear interior; tail layers sit inside `.tail` beneath the white tip highlight; paw layers sit inside `.paw-l`/`.paw-r` beneath the paw pads. Body layers sit at the sprite root after the belly/cream fill (the body does not animate separately; the whole `.pet-layer` carries walk/facing). Pattern layers never appear inside an expression group, and outfit overlays (positioned above the sprite) always paint over them.
- **Hidden by default.** Every pattern layer carries `display="none"` so a standalone SVG image shows the plain default animal, and `src/style.css` hides `.coat-pattern` with `display: none`. The stylesheet carries a reveal selector `[data-pattern='<patternId>'] .coat-pattern-<patternId> { display: inline; }` for every shipped non-plain pattern ID (`tabby`, `socks`, `calico`, `mottled`, `dark-legs`, `dappled`, `saddle`, `stripes`, `dorsal`); a new pattern ID needs a matching selector in `src/style.css`. `plain` reveals none.
- **Unique IDs.** Every pattern layer `id`, clip `id`, and gradient/shell `id` is globally unique across all configured pets' **Grown Pet**, **Hatchling**, and egg assets; new ids (patterns, clips, Hatchling gradients) are prefixed with the pet `id`, while existing grown gradient ids referenced by tests (`iris`, `cy-iris`, `rd-iris`, and the fur/belly gradients) stay as-is and remain unique. `test/pet-asset.test.ts` enforces uniqueness and the palette/pattern/art alignment.

### Rendered coat roots

At startup the pet view loader fetches each species' palette definition asset (`assets.palettes`, conventionally `assets/<petId>-palettes.json`) and **Hatchling** SVG text alongside the sprite and egg assets. Every rendered **Pet** root exposes the same coat contract:

| Root | Where | Existing hook |
|------|-------|---------------|
| `.pet-wrap` | **Room** **Grown Pet** | `data-testid="pet"` |
| `.closet-pet` | **Closet** close-up | `data-testid="closet-pet"` |
| `.hatchling` | **Room** **Hatchling** wrapper | `data-testid="hatchling"` |
| `.cookie-jump-pet` | Cookie Jump **Minigame** pet | `data-testid="cookie-jump-pet"` |
| `.pet.exchange-pet-avatar` | **Pet Exchange** send chooser thumbnail | `data-testid="exchange-pet-avatar"` (decorative `aria-hidden`; the enclosing button names the Pet) |

- Each root carries `data-pet="<petDefinitionId>"` (the **Pet Definition** id), `data-pet-id="<unique Pet ID>"` (the individual **Pet** identity, including the **Hatchling** wrapper), `data-palette="<resolvedBasePaletteId>"`, and `data-pattern="<resolvedPatternId>"`; `data-pet` stays the definition id while `data-pet-id` identifies the individual **Pet**, and `data-palette` remains the drawn/base palette even when **Coat Sections** use other palettes.
- The rendered Pet image carries `role="img"` with an accessible label (the Pet's name or a localized fallback); the `.pet` image inside `.pet-wrap`, the `.closet-pet` root, the `.hatchling` wrapper, and the `.cookie-jump-pet` root all have that accessible name. The Pet Exchange send-chooser avatar is the one documented exception: it is a small decorative thumbnail inside a button whose text already names the Pet and species, so it is `aria-hidden` and the button supplies the accessible name.
- The renderer sets the valid role colors of the resolved Fur palette (`--pet-fur-light`, `--pet-fur-mid`, `--pet-fur-dark`, `--pet-outline`), Belly palette (`--pet-belly-light`, `--pet-belly-dark`), and Markings palette (`--pet-marking`) as inline custom properties on the rendered root, so its inlined SVG inherits them and the matching `.coat-pattern-<resolvedPatternId>` layer becomes visible through the stylesheet's `data-pattern` selector. Missing or invalid roles are left unset so the SVG fallback colors apply.
- An unknown stored base palette falls back to the species default palette (the first configured palette ID), an unknown pattern falls back to `plain`, and each missing/malformed/unknown **Coat Section** falls back to the resolved base palette; when a palette asset is missing, malformed, or lacks the resolved ID or role, the SVG's own fallback role colors still draw the species default look.
- Inline expression and blink scoping: the stylesheet hides non-matching `.face` groups on `.pet`, `.closet-pet`, and `.cookie-jump-pet` inline sprites, and applies the `.eye` blink animation to `.pet`, `.closet-pet`, `.hatchling`, and `.cookie-jump-pet` sprites. The `.cookie-jump-pet` root sets `data-expression="neutral"` and its `role="img"` root carries the accessible Pet name so the minigame shows exactly one neutral face.
- **Hatchling structure.** The **Room** renders the **Hatchling** as a wrapper `<div class="hatchling" data-testid="hatchling" data-pet="<petDefinitionId>" data-pet-id="<unique Pet ID>" data-palette="…" data-pattern="…" role="img" aria-label="…">` containing the inlined Hatchling SVG. The wrapper stays a direct child of `.room` (the growth-layer stacking selector `:scope > .hatchling` and its sizing/position still apply, as before), and its inner SVG fills the wrapper (`display: block; width: 100%; height: auto`) with `pointer-events: none`, so bottle drag/drop, touch feeding, drag/pan exclusions, and depth hit-tests target the wrapper. The SVG's internal `.hatch` bob animation is preserved when inlined, and its `.eye` groups use the shared stylesheet blink animation.
- **Cookie Jump.** The minigame pet is a `.cookie-jump-pet` wrapper containing the active **Pet**'s inlined sprite SVG with the same coat attributes and palette custom properties, `data-expression="neutral"`, and an accessible label on its `role="img"` root; its existing `data-state` animations and positioning stay on the wrapper. Standalone image rendering of any sprite or **Hatchling** (for example `<img src="assets/kitten.svg">`) still draws a complete plain animal in the species default palette through the SVG fallbacks.

## Hatchling and egg constraints

`assets.hatchling` and `assets.egg` are validated for every configured pet:

- **Egg** (Starter Egg for the starting Pet, bought egg for later Pets): `viewBox="0 0 100 120"`, a `.egg-body` group, and six `.cracks.cracks-1` … `.cracks-6` groups (one additional group revealed per counted tap).
- **Hatchling**: `viewBox="0 0 120 120"`, a `.hatch` group for the bob animation, `.eye` groups for the blink animation, and the same coat art contract as the **Grown Pet** (palette-role variables with the species default fallbacks, plus clipped hidden marking layers inside `.hatch` beneath the eyes for every configured non-plain pattern). The broken shell keeps its fixed species-standard colors; the egg itself is untouched by coats.
