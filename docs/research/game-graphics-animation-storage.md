# Graphics and animation for the kitten game

## SVG can be animated

SVG supports animation. SMIL elements such as `<animate>`, `<animateTransform>`, and `<animateMotion>` can animate values, transforms, and path movement. CSS keyframes and JavaScript can also animate SVG elements. [MDN: SVG animation with SMIL](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_animation_with_SMIL) [MDN: CSS animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Animations/Using)

The important distinction is how the SVG is embedded. An inline SVG is part of the DOM, so the game can select its groups and animate them. When SVG is used as an image (for example, `<img src="cat.svg">`), browsers restrict scripts and external resources inside it; the game also cannot directly select its internal paths through the page DOM. SVG can still be drawn as an image to a canvas. [MDN: SVG as an image](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image)

## What open-source games and engines do

- **Hybrid vector and canvas rendering:** [Hextris](https://github.com/Hextris/hextris) draws gameplay shapes in its canvas rendering code ([`Block.js`](https://github.com/Hextris/hextris/blob/gh-pages/js/Block.js), [`render.js`](https://github.com/Hextris/hextris/blob/gh-pages/js/render.js)) and stores interface icons as individual SVG files (for example, [`btn_pause.svg`](https://github.com/Hextris/hextris/blob/gh-pages/images/btn_pause.svg)). It is a useful example of not forcing every visual into one format.
- **Frame animation with sprite sheets or atlases:** Phaser describes the common game-engine pattern as an image containing animation frames, sometimes accompanied by frame metadata; an animation plays selected frames at a rate/duration and repeat count. It also recommends tweens for simple position/scale/alpha changes. [Phaser: Textures](https://phaser.io/oss/docs/phaser/concepts/textures) [Phaser: Animations](https://phaser.io/oss/docs/phaser/concepts/animations)
- **SVG is still a valid engine texture:** PixiJS lists SVG alongside PNG, WebP, and other texture inputs, and supports loading sprite-sheet JSON metadata. This means SVG can be source art even if a game engine, rather than the browser DOM, controls the scene. [PixiJS: Assets](https://pixijs.com/8.x/guides/components/assets)

These are examples, not a rule that all open-source games follow one pipeline.

## Recommendation for this game

Start with SVG for the room illustration, room items, clothing/accessory art, buttons, cards, and hidden-toy illustrations. Keep each reusable object as its own file rather than one giant SVG for the whole game.

For the kitten, keep an editable vector source with named groups for parts that need independent motion (body, head, eyes, tail, legs). Use inline SVG with CSS or JavaScript for simple idle motions such as blinking, tail swishes, and a gentle bounce. A walk cycle or trampoline action may need a few distinct poses; create those as vector frames first, then either show the frames directly or export a sprite sheet if the selected renderer needs one. A full skeletal animation tool is unnecessary until the simpler approach becomes limiting.

An example asset layout:

```text
assets/
  source/
    kitten/                 # editable master SVGs
    room/
    items/
    minigames/
    ui/
  runtime/
    kitten/                 # optimized SVGs or exported animation frames
    room/
    items/
    minigames/
    ui/
```

Keep the developer-maintained game JSON for tunable values: animation durations/repeats, hatch and growth timers, interaction counts, and fixed item positions. Keep the actual SVG paths and pose artwork in art files. If using a sprite sheet, its frame-cropping metadata belongs with the generated asset metadata; don't hand-edit frame rectangles into gameplay logic. The game JSON should reference named animations/assets rather than duplicate artwork.

Use original art or assets whose licenses fit the project; the open-source examples above are architectural references, not art to copy.
