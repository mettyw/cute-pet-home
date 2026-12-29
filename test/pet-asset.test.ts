import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Config } from '../src/engine/types';

const config = JSON.parse(
  readFileSync(new URL('../public/config/game.json', import.meta.url), 'utf-8'),
) as Config;
const styleCss = readFileSync(new URL('../src/style.css', import.meta.url), 'utf-8');

const REQUIRED_CLASSES = [
  'tail',
  'paw paw-l',
  'paw paw-r',
  'ear-l',
  'ear-r',
  'face face-neutral',
  'face face-happy',
  'face face-very-happy',
  'face face-super-happy',
];

const ANCHOR_BOXES = {
  eyeLeft: { x: 39.5, y: 44.5, w: 13, h: 15 },
  eyeRight: { x: 67.5, y: 44.5, w: 13, h: 15 },
  pawLeft: { x: 37.5, y: 106, w: 17, h: 12 },
  pawRight: { x: 65.5, y: 106, w: 17, h: 12 },
  tail: { x: 84, y: 52, w: 34, h: 46 },
  head: { x: 24, y: 14, w: 72, h: 72 },
  body: { x: 32, y: 83, w: 56, h: 34 },
  earLeft: { x: 20, y: 8, w: 27, h: 28 },
  earRight: { x: 73, y: 8, w: 27, h: 28 },
};

// Outfit overlays are positioned in sprite-box percentages (see docs/layout-scheme.md).
// The overlay box is read from the stylesheet and the outfit SVG's aspect ratio, then
// checked against the anchor box derived from the pet sprite, so every pet fits the
// same outfits.
const OUTFIT_ANCHORS: Record<string, 'eyes' | 'head' | 'neck' | 'paws'> = {
  'sunglasses-cool': 'eyes',
  'sunglasses-cute': 'eyes',
  'hat-beanie': 'head',
  'scarf-cozy': 'neck',
  shoes: 'paws',
};

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Point {
  x: number;
  y: number;
}

function groupContent(svg: string, className: string): string {
  const start = svg.indexOf(`<g class="${className}">`);
  if (start === -1) throw new Error(`group "${className}" not found`);
  let depth = 0;
  let index = start;
  while (index < svg.length) {
    const open = svg.indexOf('<g', index);
    const close = svg.indexOf('</g>', index);
    if (close === -1) break;
    if (open !== -1 && open < close) {
      depth += 1;
      index = open + 2;
    } else {
      depth -= 1;
      index = close + 4;
      if (depth === 0) return svg.slice(start, index);
    }
  }
  throw new Error(`group "${className}" is not closed`);
}

function attr(tag: string, name: string): number {
  const match = tag.match(new RegExp(`\\b${name}="(-?[0-9.]+)"`));
  if (!match) throw new Error(`missing ${name} attribute in ${tag}`);
  return Number(match[1]);
}

function ellipses(content: string): Array<Point & { rx: number; ry: number }> {
  return [...content.matchAll(/<ellipse\b[^>]*\/?>/g)].map(([tag]) => ({
    x: attr(tag, 'cx'),
    y: attr(tag, 'cy'),
    rx: attr(tag, 'rx'),
    ry: attr(tag, 'ry'),
  }));
}

function circles(content: string): Array<Point & { r: number }> {
  return [...content.matchAll(/<circle\b[^>]*\/?>/g)].map(([tag]) => ({
    x: attr(tag, 'cx'),
    y: attr(tag, 'cy'),
    r: attr(tag, 'r'),
  }));
}

function pathStart(content: string): Point {
  const match = content.match(/<path\b[^>]*\bd="M\s*(-?[0-9.]+)[ ,]+(-?[0-9.]+)/);
  if (!match) throw new Error('no absolute path start found');
  return { x: Number(match[1]), y: Number(match[2]) };
}

function stripGroups(svg: string): string {
  let result = svg;
  while (result.includes('<g')) {
    const start = result.indexOf('<g');
    let depth = 0;
    let index = start;
    let end = -1;
    while (index < result.length) {
      const open = result.indexOf('<g', index);
      const close = result.indexOf('</g>', index);
      if (close === -1) break;
      if (open !== -1 && open < close) {
        depth += 1;
        index = open + 2;
      } else {
        depth -= 1;
        index = close + 4;
        if (depth === 0) {
          end = index;
          break;
        }
      }
    }
    if (end === -1) throw new Error('unclosed group');
    result = result.slice(0, start) + result.slice(end);
  }
  return result;
}

function expectInBox(point: Point, box: Box, label: string): void {
  expect(point.x, `${label} x`).toBeGreaterThanOrEqual(box.x);
  expect(point.x, `${label} x`).toBeLessThanOrEqual(box.x + box.w);
  expect(point.y, `${label} y`).toBeGreaterThanOrEqual(box.y);
  expect(point.y, `${label} y`).toBeLessThanOrEqual(box.y + box.h);
}

function readSprite(spritePath: string): string {
  return readFileSync(new URL(`../public/${spritePath}`, import.meta.url), 'utf-8');
}

function readAsset(assetPath: string): string {
  return readFileSync(new URL(`../public/${assetPath}`, import.meta.url), 'utf-8');
}

function cssRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = styleCss.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`CSS rule not found: ${selector}`);
  return match[1];
}

function cssPercent(rule: string, property: string): number | null {
  const match = rule.match(new RegExp(`\\b${property}:\\s*(-?[0-9.]+)%`));
  return match ? Number(match[1]) : null;
}

function overlayBox(outfitId: string): Box {
  const rule = cssRule(`.pet-overlay-${outfitId}`);
  const width = cssPercent(rule, 'width');
  const left = cssPercent(rule, 'left');
  const top = cssPercent(rule, 'top');
  const bottom = cssPercent(rule, 'bottom');
  if (width === null || left === null) {
    throw new Error(`overlay ${outfitId} needs width and left`);
  }
  const svg = readAsset(`assets/outfits/${outfitId}.svg`);
  const viewBox = svg.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  if (!viewBox) throw new Error(`outfit ${outfitId} has no viewBox`);
  const height = (width * Number(viewBox[2])) / Number(viewBox[1]);
  const y = top !== null ? top : bottom !== null ? 100 - bottom - height : null;
  if (y === null) throw new Error(`overlay ${outfitId} needs top or bottom`);
  return { x: left, y, w: width, h: height };
}

function anchorBox(svg: string, anchor: 'eyes' | 'head' | 'neck' | 'paws'): Box {
  const neutral = groupContent(svg, 'face face-neutral');
  const eyeGroups = [...neutral.matchAll(/<g class="eye">[\s\S]*?<\/g>/g)].map((m) => m[0]);
  const eyes = eyeGroups.map((group) => ellipses(group)[0]);
  const paws = [
    ellipses(groupContent(svg, 'paw paw-l'))[0],
    ellipses(groupContent(svg, 'paw paw-r'))[0],
  ];
  const head = circles(groupContent(svg, 'head'))[0];
  const body = ellipses(stripGroups(svg)).sort((a, b) => b.rx * b.ry - a.rx * a.ry)[0];
  const toPercent = (value: number): number => (value / 120) * 100;
  const boxAround = (points: Array<Point & { rx?: number; ry?: number; r?: number }>): Box => {
    const xs = points.flatMap((point) => {
      const rx = point.rx ?? point.r ?? 0;
      return [point.x - rx, point.x + rx];
    });
    const ys = points.flatMap((point) => {
      const ry = point.ry ?? point.r ?? 0;
      return [point.y - ry, point.y + ry];
    });
    const minX = toPercent(Math.min(...xs));
    const maxX = toPercent(Math.max(...xs));
    const minY = toPercent(Math.min(...ys));
    const maxY = toPercent(Math.max(...ys));
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  };
  switch (anchor) {
    case 'eyes':
      return boxAround(eyes);
    case 'paws':
      return boxAround(paws);
    case 'head': {
      // Hats sit on the top band of the head, not its center.
      const top = toPercent(head.y - head.r);
      const height = toPercent(head.r * 2);
      return {
        x: toPercent(head.x - head.r),
        y: top,
        w: toPercent(head.r * 2),
        h: height * 0.3,
      };
    }
    case 'neck':
      return {
        x: toPercent(body.x - body.rx),
        y: toPercent(body.y - body.ry),
        w: toPercent(body.rx * 2),
        h: toPercent(body.ry * 2),
      };
  }
}

function expectBoxCovers(outer: Box, inner: Box, label: string): void {
  expect(outer.x, `${label} left`).toBeLessThanOrEqual(inner.x);
  expect(outer.x + outer.w, `${label} right`).toBeGreaterThanOrEqual(inner.x + inner.w);
  expect(outer.y, `${label} top`).toBeLessThanOrEqual(inner.y);
  expect(outer.y + outer.h, `${label} bottom`).toBeGreaterThanOrEqual(inner.y + inner.h);
}

function expectEllipseSize(
  ellipse: Point & { rx: number; ry: number },
  rx: number,
  ry: number,
  label: string,
): void {
  expect(ellipse.rx, `${label} rx`).toBeCloseTo(rx, 1);
  expect(ellipse.ry, `${label} ry`).toBeCloseTo(ry, 1);
}

function expectCircleSize(circle: Point & { r: number }, r: number, label: string): void {
  expect(circle.r, `${label} r`).toBeCloseTo(r, 1);
}

function pathPoints(content: string): Point[] {
  const points: Point[] = [];
  for (const match of content.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)) {
    const d = match[1];
    for (const pair of d.matchAll(/(-?[0-9.]+)[ ,]+(-?[0-9.]+)/g)) {
      points.push({ x: Number(pair[1]), y: Number(pair[2]) });
    }
  }
  return points;
}

function expectPointsInBox(points: Point[], box: Box, label: string): void {
  expect(points.length, `${label} points`).toBeGreaterThan(0);
  for (const point of points) {
    expectInBox(point, box, label);
  }
}

describe.each(config.pets.list.map((pet) => [pet.id, pet] as const))(
  'pet asset contract: %s',
  (_petId, pet) => {
    const svg = readSprite(pet.assets.sprite);

    it('uses the shared 120×120 viewBox', () => {
      expect(svg).toContain('viewBox="0 0 120 120"');
    });

    it('keeps the required class names', () => {
      for (const className of REQUIRED_CLASSES) {
        expect(svg, `missing class="${className}"`).toContain(`class="${className}"`);
      }
    });

    it('has closed, non-empty expression groups with two neutral eyes', () => {
      for (const name of ['neutral', 'happy', 'very-happy', 'super-happy']) {
        const face = groupContent(svg, `face face-${name}`);
        expect(face.length).toBeGreaterThan(`<g class="face face-${name}"></g>`.length);
      }
      const neutral = groupContent(svg, 'face face-neutral');
      expect(neutral.match(/<g class="eye">/g) ?? []).toHaveLength(2);
    });

    it('keeps the super-happy sparkles, blush, and rosier cheeks', () => {
      const superHappy = groupContent(svg, 'face face-super-happy');
      const sparkles = superHappy.match(/class="sparkle sparkle-\d+"/g) ?? [];
      expect(sparkles.length).toBeGreaterThanOrEqual(5);
      expect(sparkles.length).toBeLessThanOrEqual(6);
      expect(superHappy).toContain('class="blush blush-l"');
      expect(superHappy).toContain('class="blush blush-r"');
      // Rosier cheeks: a stronger inner blush layer and blush lines.
      expect(superHappy).toContain('fill="#ff8fb3" opacity="0.28"');
      expect(superHappy).toContain('stroke="#ff8fb3"');
    });

    it('keeps the eye, paw, tail, head, and body anchors inside their boxes', () => {
      const neutral = groupContent(svg, 'face face-neutral');
      const eyeGroups = [...neutral.matchAll(/<g class="eye">[\s\S]*?<\/g>/g)].map((m) => m[0]);
      expect(eyeGroups).toHaveLength(2);
      const leftEye = ellipses(eyeGroups[0])[0];
      const rightEye = ellipses(eyeGroups[1])[0];
      expectInBox(leftEye, ANCHOR_BOXES.eyeLeft, 'left eye');
      expectInBox(rightEye, ANCHOR_BOXES.eyeRight, 'right eye');
      expectEllipseSize(leftEye, 6.5, 7.5, 'left eye');
      expectEllipseSize(rightEye, 6.5, 7.5, 'right eye');

      const leftPaw = ellipses(groupContent(svg, 'paw paw-l'))[0];
      const rightPaw = ellipses(groupContent(svg, 'paw paw-r'))[0];
      expectInBox(leftPaw, ANCHOR_BOXES.pawLeft, 'left paw');
      expectInBox(rightPaw, ANCHOR_BOXES.pawRight, 'right paw');
      expectEllipseSize(leftPaw, 8.5, 6, 'left paw');
      expectEllipseSize(rightPaw, 8.5, 6, 'right paw');

      expectInBox(pathStart(groupContent(svg, 'tail')), ANCHOR_BOXES.tail, 'tail base');

      const head = circles(groupContent(svg, 'head'))[0];
      expectInBox(head, ANCHOR_BOXES.head, 'head');
      expectCircleSize(head, 36, 'head');

      const body = ellipses(stripGroups(svg)).sort((a, b) => b.rx * b.ry - a.rx * a.ry)[0];
      expectInBox(body, ANCHOR_BOXES.body, 'body');
      expectEllipseSize(body, 28, 17, 'body');
    });

    it('keeps the ears inside their boxes and the tail on the right side', () => {
      const earStart = (className: string): Point => pathStart(groupContent(svg, className));
      expectInBox(earStart('ear-l'), ANCHOR_BOXES.earLeft, 'left ear');
      expectInBox(earStart('ear-r'), ANCHOR_BOXES.earRight, 'right ear');
      const tail = groupContent(svg, 'tail');
      const tailStart = pathStart(tail);
      expect(tailStart.x).toBeGreaterThanOrEqual(84);
      expect(tailStart.y).toBeGreaterThanOrEqual(52);
      expect(tailStart.y).toBeLessThanOrEqual(98);
    });

    it('keeps the tail tip visible past the head and body', () => {
      const tailPath = groupContent(svg, 'tail').match(/<path\b[^>]*\bd="([^"]+)"/);
      if (!tailPath) throw new Error('tail has no path');
      const coordinates = [...tailPath[1].matchAll(/-?[0-9.]+/g)].map((match) => Number(match[0]));
      const tip = {
        x: coordinates[coordinates.length - 2],
        y: coordinates[coordinates.length - 1],
      };
      const head = circles(groupContent(svg, 'head'))[0];
      const body = ellipses(stripGroups(svg)).sort((a, b) => b.rx * b.ry - a.rx * a.ry)[0];
      // The tail paints behind the body and head, so its tip must clear both.
      expect(Math.hypot(tip.x - head.x, tip.y - head.y), 'tail tip x/y').toBeGreaterThan(head.r);
      const bodyDistance =
        ((tip.x - body.x) / body.rx) ** 2 + ((tip.y - body.y) / body.ry) ** 2;
      expect(bodyDistance, 'tail tip outside body').toBeGreaterThan(1);
    });

    it('keeps the happy and very-happy eye lines on the neutral eye centers', () => {
      for (const name of ['happy', 'very-happy']) {
        const face = groupContent(svg, `face face-${name}`);
        const eyeLinePaths = [...face.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)]
          .slice(0, 2)
          .map((match) => match[1]);
        expect(eyeLinePaths).toHaveLength(2);
        for (const d of eyeLinePaths) {
          const points = [...d.matchAll(/(-?[0-9.]+)[ ,]+(-?[0-9.]+)/g)].map((pair) => ({
            x: Number(pair[1]),
            y: Number(pair[2]),
          }));
          expectPointsInBox(points, { x: 38, y: 40, w: 44, h: 16 }, `${name} eye lines`);
        }
      }
    });

    it('keeps the super-happy face anchors inside their boxes', () => {
      const superHappy = groupContent(svg, 'face face-super-happy');
      const facePaths = [...superHappy.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)]
        .slice(0, 2)
        .map((match) => match[1]);
      expect(facePaths).toHaveLength(2);
      for (const d of facePaths) {
        const points = [...d.matchAll(/(-?[0-9.]+)[ ,]+(-?[0-9.]+)/g)].map((pair) => ({
          x: Number(pair[1]),
          y: Number(pair[2]),
        }));
        expectPointsInBox(points, { x: 38, y: 40, w: 44, h: 16 }, 'super-happy eye lines');
      }
      const blushLeft = ellipses(groupContent(svg, 'blush blush-l'))[0];
      const blushRight = ellipses(groupContent(svg, 'blush blush-r'))[0];
      expectInBox(blushLeft, { x: 22, y: 57, w: 20, h: 12 }, 'left blush');
      expectInBox(blushRight, { x: 78, y: 57, w: 20, h: 12 }, 'right blush');
    });

    it('fits every outfit overlay over its anchor', () => {
      const outfits = config.catalog.filter((item) => item.kind === 'outfit');
      expect(outfits.length).toBeGreaterThan(0);
      for (const outfit of outfits) {
        const anchor = OUTFIT_ANCHORS[outfit.id];
        expect(anchor, `no anchor mapping for outfit ${outfit.id}`).toBeTruthy();
        const overlay = overlayBox(outfit.id);
        const target = anchorBox(svg, anchor);
        // The overlay must cover the anchor's center and stay within the sprite box.
        const center = { x: target.x + target.w / 2, y: target.y + target.h / 2 };
        expect(center.x, `${outfit.id} covers anchor x`).toBeGreaterThanOrEqual(overlay.x);
        expect(center.x, `${outfit.id} covers anchor x`).toBeLessThanOrEqual(overlay.x + overlay.w);
        expect(center.y, `${outfit.id} covers anchor y`).toBeGreaterThanOrEqual(overlay.y);
        expect(center.y, `${outfit.id} covers anchor y`).toBeLessThanOrEqual(overlay.y + overlay.h);
        // Overlays may overhang the sprite box by a small margin (e.g. shoes bottom -1%).
        expect(overlay.x, `${outfit.id} left`).toBeGreaterThanOrEqual(-2);
        expect(overlay.x + overlay.w, `${outfit.id} right`).toBeLessThanOrEqual(102);
        expect(overlay.y, `${outfit.id} top`).toBeGreaterThanOrEqual(-2);
        expect(overlay.y + overlay.h, `${outfit.id} bottom`).toBeLessThanOrEqual(102);
      }
    });
  },
);

describe.each(config.pets.list.map((pet) => [pet.id, pet] as const))(
  'pet egg and hatchling contract: %s',
  (_petId, pet) => {
    it('keeps the Starter Egg structure', () => {
      const egg = readSprite(pet.assets.egg);
      expect(egg).toContain('class="egg-body"');
      for (let stage = 1; stage <= 6; stage++) {
        expect(egg, `missing cracks-${stage}`).toContain(`class="cracks cracks-${stage}"`);
      }
    });

    it('keeps the Hatchling structure', () => {
      const hatchling = readSprite(pet.assets.hatchling);
      expect(hatchling).toContain('class="hatch"');
      expect(hatchling).toContain('class="eye"');
    });
  },
);

describe('pet sprites in one document', () => {
  it('gives every Pet sprite its own ids so inlined gradients never collide', () => {
    const owner = new Map<string, string>();
    for (const pet of config.pets.list) {
      const svg = readSprite(pet.assets.sprite);
      for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
        const id = match[1];
        expect(owner.has(id), `duplicate sprite id "${id}" in ${pet.id} and ${owner.get(id)}`).toBe(false);
        owner.set(id, pet.id);
      }
    }
    expect(owner.size).toBeGreaterThan(0);
  });
});

describe('pet super-happy animation CSS', () => {
  it('animates the super-happy state without overriding wrapper transforms', () => {
    expect(styleCss).toContain(".pet-wrap[data-expression='super-happy']");
    expect(styleCss).toContain('@keyframes super-happy-hop');
    expect(styleCss).toContain('@keyframes super-tail-wag');
    expect(styleCss).toContain('@keyframes super-sparkle');
    expect(styleCss).toContain('@keyframes super-blush');
    expect(styleCss).toContain(
      ".pet-wrap[data-expression='super-happy']:not([data-interaction='sofa']):not([data-interaction='trampoline']):not([data-interaction='swing']) .pet-layer",
    );
    expect(styleCss).toContain(
      ".pet-wrap[data-expression='super-happy']:not([data-interaction='sofa']) .pet svg .tail",
    );
    expect(styleCss).toContain(
      ".pet-wrap[data-expression='super-happy'] .pet svg .face-super-happy .sparkle",
    );
    // The wrapper itself keeps its existing hop/bounce/nap animations.
    expect(styleCss).not.toMatch(
      /\.pet-wrap\[data-expression='super-happy'\]\s*\{[^}]*(animation|transform)/,
    );
  });
});

describe('pet walk and facing transforms', () => {
  it('applies the walk cycle and left-facing mirror to the shared pet layer', () => {
    // The walk bob and facing flip target the shared layer that holds the
    // sprite and every accessory overlay, so accessories follow automatically.
    expect(styleCss).toMatch(
      /\.pet-wrap\[data-walking='true'\]\s+\.pet-layer\s*\{[^}]*animation:\s*walk-bob/,
    );
    expect(styleCss).toMatch(
      /\.pet-wrap\[data-facing='left'\]\s+\.pet-layer\s*\{[^}]*(scale:\s*-1\s+1|transform:\s*scaleX\(-1\))/,
    );
    // The sprite itself must not also carry the walk/facing transform, or the
    // animation would be applied twice.
    expect(styleCss).not.toMatch(/\.pet-wrap\[data-walking='true'\]\s+\.pet\s*\{/);
    expect(styleCss).not.toMatch(/\.pet-wrap\[data-facing='left'\]\s+\.pet\s*\{/);
    // The wrapper stays free for the reaction hop, trampoline bounce and sofa nap.
    expect(styleCss).not.toMatch(
      /\.pet-wrap\[data-walking='true'\]\s*\{[^}]*(animation|transform)/,
    );
    expect(styleCss).not.toMatch(
      /\.pet-wrap\[data-facing='left'\]\s*\{[^}]*(animation|transform)/,
    );
  });
});

describe('munching cookie size', () => {
  function mediaRule(media: string, selector: string): string {
    const escapedMedia = media.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mediaMatch = styleCss.match(
      new RegExp(`@media\\s*${escapedMedia}\\s*\\{[\\s\\S]*`),
    );
    if (!mediaMatch) throw new Error(`CSS media block not found: @media ${media}`);
    const block = mediaMatch[0];
    const match = block.match(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`));
    if (!match) throw new Error(`CSS rule not found: @media ${media} ${selector}`);
    return match[1];
  }

  function widthPct(rule: string): number {
    const match = rule.match(/\bwidth:\s*(-?[0-9.]+)%/);
    if (!match) throw new Error(`no percent width in rule: ${rule}`);
    return Number(match[1]);
  }

  it('sizes the munching cookie in percent relative to .pet-wrap, not cqw', () => {
    // Mobile: .pet-cookie is 32.5% of .pet-wrap (percent resolves against the
    // absolutely positioned wrapper, not the viewport).
    const mobile = cssRule('.pet-cookie');
    expect(mobile).not.toMatch(/cqw/);
    expect(widthPct(mobile)).toBeCloseTo(32.5);

    // Desktop: .pet-cookie is 26% of .pet-wrap inside @media (min-width: 720px).
    const desktop = mediaRule('(min-width: 720px)', '.pet-cookie');
    expect(desktop).not.toMatch(/cqw/);
    expect(widthPct(desktop)).toBeCloseTo(26);

    // .pet-wrap is sized through the viewport-relative --pet-size custom
    // property (27.5cqw mobile / 22cqw desktop), so the cookie's percent
    // resolves against the wrapper and scales proportionally with it.
    const wrap = cssRule('.pet-wrap');
    expect(wrap).toMatch(/width:\s*var\(--pet-size\)/);
    expect(styleCss).toMatch(/:root\s*\{[^}]*--pet-size:\s*27\.5cqw/);
    expect(mediaRule('(min-width: 720px)', ':root')).toMatch(/--pet-size:\s*22cqw/);

    // The variable is the single source of the wrapper's width: no rule,
    // including the desktop media block, hardcodes a different width.
    expect(styleCss).not.toMatch(/\.pet-wrap\s*\{[^}]*\bwidth:\s*[0-9.]+cqw/);
    const desktopBlock = styleCss.match(/@media\s*\(min-width: 720px\)\s*\{([\s\S]*)/)?.[1] ?? '';
    expect(desktopBlock).not.toMatch(/\.pet-wrap\s*\{[^}]*\bwidth:/);
  });
});
