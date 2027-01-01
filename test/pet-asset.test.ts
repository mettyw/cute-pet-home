import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Config } from '../src/engine/types';
import { PALETTE_CSS_VARS, PALETTE_ROLES, type PaletteRole } from '../src/ui/pet-coat';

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
  'sunglasses-googly': 'eyes',
  'sunglasses-star': 'eyes',
  'sunglasses-heart': 'eyes',
  'hat-beanie': 'head',
  'hat-bow': 'head',
  'hat-beret': 'head',
  'hat-crown': 'head',
  'scarf-cozy': 'neck',
  'scarf-striped': 'neck',
  'scarf-bow': 'neck',
  shoes: 'paws',
  'shoes-sneakers': 'paws',
  'shoes-boots': 'paws',
  'shoes-sandals': 'paws',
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

type Palette = Record<PaletteRole, string>;

const ROLE_VARIABLES = Object.fromEntries(
  PALETTE_ROLES.map((role) => [role, PALETTE_CSS_VARS[role].replace(/^--pet-/, '')]),
) as Record<PaletteRole, string>;

const VARIABLE_ROLES = Object.fromEntries(
  Object.entries(ROLE_VARIABLES).map(([role, variable]) => [variable, role as PaletteRole]),
) as Record<string, PaletteRole>;

function readPalettes(assetPath: string): Record<string, Palette> {
  return JSON.parse(readAsset(assetPath)) as Record<string, Palette>;
}

function hexChannels(hex: string): [number, number, number] {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`invalid color: ${hex}`);
  const channel = (offset: number): number => parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return [channel(1), channel(3), channel(5)];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexChannels(hex).map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

interface GradientInfo {
  id: string;
  stops: string[];
}

function gradients(svg: string): GradientInfo[] {
  return [
    ...svg.matchAll(
      /<(?:radial|linear)Gradient\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/(?:radial|linear)Gradient>/g,
    ),
  ].map(([, id, body]) => ({
    id,
    stops: [...body.matchAll(/<stop\b[^>]*\bstop-color="([^"]+)"/g)].map((match) => match[1]),
  }));
}

interface PaletteVariableUse {
  variable: string;
  fallback: string | undefined;
}

function paletteVariableUses(svg: string): PaletteVariableUse[] {
  return [...svg.matchAll(/var\(--pet-([a-z-]+)(?:,\s*(#[0-9a-fA-F]{6}))?\)/g)].map(
    ([, variable, fallback]) => ({ variable, fallback }),
  );
}

interface PatternLayer {
  index: number;
  body: string;
  id: string;
  className: string;
  pattern: string;
  clipId: string;
  display: string | null;
}

function patternLayers(svg: string): PatternLayer[] {
  return [...svg.matchAll(/<g\b[^>]*\bclass="[^"]*\bcoat-pattern\b[^"]*"[^>]*>/g)].map((match) => {
    const tag = match[0];
    const index = match.index ?? 0;
    const close = svg.indexOf('</g>', index + tag.length);
    return {
      index,
      body: close === -1 ? '' : svg.slice(index + tag.length, close),
      id: tag.match(/\bid="([^"]+)"/)?.[1] ?? '',
      className: tag.match(/\bclass="([^"]*)"/)?.[1] ?? '',
      pattern: tag.match(/\bcoat-pattern-([a-z0-9-]+)\b/)?.[1] ?? '',
      clipId: tag.match(/\bclip-path="url\(#([^"]+)\)"/)?.[1] ?? '',
      display: tag.match(/\bdisplay="([^"]+)"/)?.[1] ?? null,
    };
  });
}

function groupRange(svg: string, className: string): { start: number; end: number } {
  const start = svg.indexOf(`<g class="${className}">`);
  if (start === -1) throw new Error(`group "${className}" not found`);
  return { start, end: start + groupContent(svg, className).length };
}

function inside(index: number, range: { start: number; end: number }): boolean {
  return index >= range.start && index < range.end;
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
      const requiredIds = [
        'sunglasses-star',
        'sunglasses-heart',
        'hat-beret',
        'hat-crown',
        'scarf-striped',
        'scarf-bow',
        'shoes-boots',
        'shoes-sandals',
      ];
      expect(config.catalog.filter((item) => requiredIds.includes(item.id)).map((item) => item.id).sort()).toEqual(requiredIds.sort());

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

describe.each(config.pets.list.map((pet) => [pet.id, pet] as const))(
  'pet palette definition contract: %s',
  (_petId, pet) => {
    it('defines every configured palette with all seven coat roles as valid colors', () => {
      const palettes = readPalettes(pet.assets.palettes);
      expect(Object.keys(palettes).sort()).toEqual([...pet.palettes].sort());
      for (const paletteId of pet.palettes) {
        const palette = palettes[paletteId];
        expect(palette, `${pet.id}.${paletteId} missing`).toBeTruthy();
        expect(Object.keys(palette).sort()).toEqual([...PALETTE_ROLES].sort());
        for (const role of PALETTE_ROLES) {
          expect(palette[role], `${pet.id}.${paletteId}.${role}`).toMatch(/^#[0-9a-fA-F]{6}$/);
          const [red, , blue] = hexChannels(palette[role]);
          // Animal-appropriate fur never reads as blue (the "no blue cat" rule).
          expect(red, `${pet.id}.${paletteId}.${role} is blue-dominant`).toBeGreaterThanOrEqual(blue);
        }
        // Fur highlights are lighter than the mid tone, which is lighter than the shade.
        expect(relativeLuminance(palette.furLight), `${paletteId} furLight`).toBeGreaterThan(
          relativeLuminance(palette.furMid),
        );
        expect(relativeLuminance(palette.furMid), `${paletteId} furMid`).toBeGreaterThan(
          relativeLuminance(palette.furDark),
        );
        // Outlines are a darker shade of the coat, never pure black.
        expect(
          relativeLuminance(palette.outline),
          `${paletteId} outline darker than fur`,
        ).toBeLessThan(relativeLuminance(palette.furDark));
        expect(palette.outline.toLowerCase()).not.toBe('#000000');
        expect(
          contrastRatio(palette.outline, palette.furLight),
          `${paletteId} outline contrast`,
        ).toBeGreaterThanOrEqual(2);
        // Markings stay readable against the fur.
        expect(
          contrastRatio(palette.marking, palette.furMid),
          `${paletteId} marking contrast`,
        ).toBeGreaterThanOrEqual(1.6);
      }
    });
  },
);

describe.each(config.pets.list.map((pet) => [pet.id, pet] as const))(
  'pet coat art contract: %s',
  (_petId, pet) => {
    const sprites = (): Array<readonly [string, string]> => [
      ['Grown Pet', readSprite(pet.assets.sprite)],
      ['Hatchling', readSprite(pet.assets.hatchling)],
    ];
    const defaultPalette = (): Palette => readPalettes(pet.assets.palettes)[pet.palettes[0]];

    it('drives coat colors through palette role variables with the default palette as fallback', () => {
      const fallbackPalette = defaultPalette();
      for (const [label, svg] of sprites()) {
        const uses = paletteVariableUses(svg);
        expect(uses.length, `${label} palette usage`).toBeGreaterThan(0);
        const referenced = new Set<PaletteRole>();
        for (const use of uses) {
          const role = VARIABLE_ROLES[use.variable];
          expect(role, `${label} unknown palette variable --pet-${use.variable}`).toBeTruthy();
          expect(use.fallback, `${label} --pet-${use.variable} needs a fallback`).toBeTruthy();
          expect(
            use.fallback?.toLowerCase(),
            `${label} --pet-${use.variable} fallback`,
          ).toBe(fallbackPalette[role].toLowerCase());
          referenced.add(role);
        }
        for (const role of PALETTE_ROLES) {
          expect(
            referenced.has(role),
            `${label} references --pet-${ROLE_VARIABLES[role]}`,
          ).toBe(true);
        }

        const coatSequences = new Set([
          'furLight,furMid,furDark',
          'bellyLight,bellyDark',
          'furMid,furDark',
        ]);
        let sawFurGradient = false;
        let sawBellyGradient = false;
        for (const gradient of gradients(svg)) {
          const roles = gradient.stops.map((stop) => {
            const match = stop.match(/^var\(--pet-([a-z-]+),\s*#[0-9a-fA-F]{6}\)$/);
            return match ? (VARIABLE_ROLES[match[1]] ?? 'unknown') : null;
          });
          if (roles.some((role) => role !== null)) {
            expect(
              roles.every((role) => role !== null),
              `${label} coat gradient #${gradient.id} mixes roles and fixed colors`,
            ).toBe(true);
            const sequence = roles.join(',');
            expect(
              coatSequences.has(sequence),
              `${label} coat gradient #${gradient.id} roles ${sequence}`,
            ).toBe(true);
            if (sequence === 'furLight,furMid,furDark') sawFurGradient = true;
            if (sequence === 'bellyLight,bellyDark') sawBellyGradient = true;
          } else {
            expect(
              gradient.stops.length,
              `${label} structural gradient #${gradient.id} stops`,
            ).toBeGreaterThan(0);
            for (const stop of gradient.stops) {
              expect(stop, `${label} structural gradient #${gradient.id} stop`).toMatch(
                /^#[0-9a-fA-F]{6}$/,
              );
            }
          }
        }
        expect(sawFurGradient, `${label} fur gradient uses fur roles`).toBe(true);
        expect(sawBellyGradient, `${label} belly/cream gradient uses belly roles`).toBe(true);

        // Fur outlines and whiskers use the outline role.
        expect(svg, `${label} outline stroke`).toContain(
          `stroke="var(--pet-outline, ${fallbackPalette.outline})"`,
        );

        // Structural colors stay fixed outside the palette.
        const structuralGradients = gradients(svg).filter((gradient) =>
          /(iris|blush|pad|shell)/.test(gradient.id),
        );
        expect(structuralGradients.length, `${label} structural gradients`).toBeGreaterThanOrEqual(2);
        for (const gradient of structuralGradients) {
          for (const stop of gradient.stops) {
            expect(
              stop,
              `${label} structural gradient #${gradient.id} stays fixed`,
            ).not.toContain('var(');
          }
        }
        expect(svg, `${label} fixed blush color`).toContain('#ff8fb3');
        expect(svg, `${label} fixed sparkle color`).toContain('#ffd93d');
      }
    });

    it('fills coat silhouettes from coat gradients', () => {
      const [grownLabel, grown] = sprites()[0];
      const [hatchLabel, hatch] = sprites()[1];

      const expectCoatFill = (
        svg: string,
        tagPattern: RegExp,
        label: string,
        attr: 'fill' | 'stroke' = 'fill',
      ): void => {
        const content = svg.replace(/<defs>[\s\S]*?<\/defs>/, '');
        const tag = content.match(tagPattern)?.[0];
        expect(tag, `${label} element`).toBeTruthy();
        const url = tag?.match(new RegExp(`\\b${attr}="url\\(#([^)]+)\\)"`));
        expect(url, `${label} ${attr} uses a gradient`).toBeTruthy();
        const gradient = gradients(svg).find((entry) => entry.id === url?.[1]);
        expect(gradient, `${label} gradient #${url?.[1]} defined`).toBeTruthy();
        expect(
          gradient?.stops.some((stop) => stop.includes('var(--pet-')),
          `${label} gradient #${gradient?.id} is palette-driven`,
        ).toBe(true);
      };

      expectCoatFill(
        grown,
        /<ellipse\b[^>]*\bcx="60"[^>]*\bcy="100"[^>]*\brx="28"[^>]*\bry="17"[^>]*>/,
        `${grownLabel} body`,
      );
      expectCoatFill(
        grown,
        /<circle\b[^>]*\bcx="60"[^>]*\bcy="50"[^>]*\br="36"[^>]*>/,
        `${grownLabel} head`,
      );
      expectCoatFill(
        grown,
        /<ellipse\b[^>]*\bcx="46"[^>]*\bcy="112"[^>]*\brx="8\.5"[^>]*\bry="6"[^>]*>/,
        `${grownLabel} left paw`,
      );
      expectCoatFill(
        grown,
        /<ellipse\b[^>]*\bcx="74"[^>]*\bcy="112"[^>]*\brx="8\.5"[^>]*\bry="6"[^>]*>/,
        `${grownLabel} right paw`,
      );
      expectCoatFill(
        grown,
        /<path\b[^>]*\bd="M84 98[^"]*"[^>]*>/,
        `${grownLabel} tail`,
        'stroke',
      );

      expectCoatFill(
        hatch,
        /<ellipse\b[^>]*\bcx="60"[^>]*\bcy="48"[^>]*\brx="34"[^>]*\bry="32"[^>]*>/,
        `${hatchLabel} head`,
      );

      for (const [label, svg] of sprites()) {
        const bellyGradients = gradients(svg).filter((gradient) =>
          gradient.stops.every((stop) => stop.includes('var(--pet-belly')),
        );
        expect(bellyGradients.length, `${label} belly/cream gradient`).toBeGreaterThan(0);
        for (const gradient of bellyGradients) {
          expect(
            svg,
            `${label} uses belly gradient #${gradient.id}`,
          ).toContain(`fill="url(#${gradient.id})"`);
        }
      }
    });

    it('authors a clipped, hidden marking layer for every configured non-plain pattern', () => {
      const fallbackPalette = defaultPalette();
      const [grownLabel, grown] = sprites()[0];
      const [hatchLabel, hatch] = sprites()[1];
      const nonPlain = pet.patterns.filter((pattern) => pattern !== 'plain');
      expect(nonPlain.length).toBeGreaterThan(0);

      for (const [label, svg] of [
        [grownLabel, grown],
        [hatchLabel, hatch],
      ] as const) {
        const layers = patternLayers(svg);
        const clipIds = new Set(
          [...svg.matchAll(/<clipPath\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]),
        );
        expect(layers.length, `${label} pattern layers`).toBeGreaterThan(0);
        expect(clipIds.size, `${label} clip paths`).toBeGreaterThan(0);
        for (const layer of layers) {
          expect(
            nonPlain,
            `${label} marking layer pattern "${layer.pattern}" is configured non-plain`,
          ).toContain(layer.pattern);
          expect(layer.id, `${label} marking layer id`).toMatch(new RegExp(`^${pet.id}-`));
          expect(layer.clipId, `${label} marking layer #${layer.id} clip-path`).toBeTruthy();
          expect(
            clipIds.has(layer.clipId),
            `${label} clip #${layer.clipId} is defined`,
          ).toBe(true);
          expect(layer.clipId, `${label} clip prefix`).toMatch(new RegExp(`^${pet.id}-`));
          expect(layer.display, `${label} marking layer #${layer.id} hidden by default`).toBe(
            'none',
          );
          expect(
            layer.body,
            `${label} marking layer #${layer.id} uses the marking role`,
          ).toContain(`var(--pet-marking, ${fallbackPalette.marking})`);
          expect(
            layer.body,
            `${label} marking layer #${layer.id} uses only the marking role`,
          ).not.toMatch(/var\(--pet-(?!marking\b)/);
        }
        for (const pattern of nonPlain) {
          expect(
            layers.some((layer) => layer.pattern === pattern),
            `${label} has a marking layer for pattern "${pattern}"`,
          ).toBe(true);
        }
        expect(svg, `${label} has no plain marking layer`).not.toMatch(/coat-pattern-plain/);
        for (const match of svg.matchAll(
          /<clipPath\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/clipPath>/g,
        )) {
          expect(match[2], `${label} clip #${match[1]} has a silhouette shape`).toMatch(
            /<(circle|ellipse|path|rect|polygon)\b/,
          );
        }
      }

      // Grown markings sit under face features and expression groups, and move
      // with the animated parts (head, ears, tail, paws) or statically on the body.
      const firstFace = grown.search(/<g class="face face-/);
      expect(firstFace).toBeGreaterThan(0);
      const tail = groupRange(grown, 'tail');
      const head = groupRange(grown, 'head');
      const pawLeft = groupRange(grown, 'paw paw-l');
      const pawRight = groupRange(grown, 'paw paw-r');
      const grownLayers = patternLayers(grown);
      for (const layer of grownLayers) {
        expect(layer.index, `${grownLabel} layer #${layer.id} paints beneath faces`).toBeLessThan(
          firstFace,
        );
        for (const faceName of ['neutral', 'happy', 'very-happy', 'super-happy']) {
          const face = groupRange(grown, `face face-${faceName}`);
          expect(
            inside(layer.index, face),
            `${grownLabel} layer #${layer.id} not inside face-${faceName}`,
          ).toBe(false);
        }
      }
      for (const pattern of nonPlain) {
        const layers = grownLayers.filter((layer) => layer.pattern === pattern);
        expect(
          layers.some(
            (layer) =>
              inside(layer.index, tail) ||
              inside(layer.index, head) ||
              inside(layer.index, pawLeft) ||
              inside(layer.index, pawRight),
          ),
          `${grownLabel} pattern "${pattern}" has a layer inside an animated part`,
        ).toBe(true);
      }

      // Hatchling markings live inside the hatch group, beneath the eyes.
      const hatchGroup = groupRange(hatch, 'hatch');
      const firstEye = hatch.indexOf('<g class="eye">');
      expect(firstEye).toBeGreaterThan(0);
      for (const layer of patternLayers(hatch)) {
        expect(
          inside(layer.index, hatchGroup),
          `${hatchLabel} layer #${layer.id} lives inside the hatch group`,
        ).toBe(true);
        expect(layer.index, `${hatchLabel} layer #${layer.id} paints beneath the eyes`).toBeLessThan(
          firstEye,
        );
      }
    });
  },
);

describe('pet sprites in one document', () => {
  it('gives every Pet asset its own ids so inlined gradients and pattern clips never collide', () => {
    const owner = new Map<string, string>();
    for (const pet of config.pets.list) {
      for (const assetPath of [pet.assets.sprite, pet.assets.hatchling, pet.assets.egg]) {
        const svg = readSprite(assetPath);
        for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
          const id = match[1];
          expect(
            owner.has(id),
            `duplicate asset id "${id}" in ${pet.id}:${assetPath} and ${owner.get(id)}`,
          ).toBe(false);
          owner.set(id, `${pet.id}:${assetPath}`);
        }
      }
    }
    expect(owner.size).toBeGreaterThan(0);
  });

  it('prefixes every pattern and clip id with its pet id', () => {
    for (const pet of config.pets.list) {
      for (const assetPath of [pet.assets.sprite, pet.assets.hatchling]) {
        const svg = readSprite(assetPath);
        for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
          const id = match[1];
          if (!/(pattern|clip)/.test(id)) continue;
          expect(id, `${pet.id}:${assetPath} id prefix`).toMatch(new RegExp(`^${pet.id}-`));
        }
      }
    }
  });
});

describe('coat pattern layers are hidden by default', () => {
  it('hides coat pattern layers in the shared stylesheet', () => {
    expect(styleCss).toMatch(/\.coat-pattern\s*\{[^}]*display:\s*none/);
  });

  it('reveals the active pattern layer through data-pattern selectors for every configured pattern', () => {
    const nonPlainPatterns = new Set(
      config.pets.list
        .flatMap((pet) => pet.patterns)
        .filter((pattern) => pattern !== 'plain'),
    );
    expect(nonPlainPatterns.size).toBeGreaterThan(0);
    expect(styleCss).not.toMatch(/coat-pattern-plain/);
    for (const pattern of nonPlainPatterns) {
      const selector = `[data-pattern='${pattern}'] .coat-pattern-${pattern}`;
      const start = styleCss.indexOf(selector);
      expect(start, `reveal selector for pattern "${pattern}"`).toBeGreaterThanOrEqual(0);
      const rule = styleCss.slice(start, styleCss.indexOf('}', start));
      expect(rule, `reveal rule for pattern "${pattern}"`).toMatch(/display:\s*inline/);
    }
  });
});

describe('inline pet sprite animation CSS', () => {
  it('scopes expression visibility and eye blinking to every inlined pet root', () => {
    for (const root of ['.pet', '.closet-pet', '.cookie-jump-pet']) {
      expect(styleCss, `${root} hides non-matching faces`).toContain(`${root} svg .face`);
    }
    for (const root of ['.pet', '.closet-pet', '.hatchling', '.cookie-jump-pet']) {
      expect(styleCss, `${root} blinks eyes`).toContain(`${root} svg .eye`);
    }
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


// CIE76 ΔE computation for palette distinctness
function srgbToLinear(c: number): number {
  c = c / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function xyzToLab(x: number, y: number, z: number): [number, number, number] {
  // D65 reference white
  const xn = 0.95047, yn = 1.0, zn = 1.08883;
  const fx = x / xn > 0.008856 ? (x / xn) ** (1 / 3) : (7.787 * x / xn) + 16 / 116;
  const fy = y / yn > 0.008856 ? (y / yn) ** (1 / 3) : (7.787 * y / yn) + 16 / 116;
  const fz = z / zn > 0.008856 ? (z / zn) ** (1 / 3) : (7.787 * z / zn) + 16 / 116;
  return [
    116 * fy - 16,
    500 * (fx - fy),
    200 * (fy - fz),
  ];
}

function hexToLab(hex: string): [number, number, number] {
  const r = srgbToLinear(parseInt(hex.slice(1, 3), 16));
  const g = srgbToLinear(parseInt(hex.slice(3, 5), 16));
  const b = srgbToLinear(parseInt(hex.slice(5, 7), 16));
  // sRGB to XYZ (D65)
  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
  const z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041;
  return xyzToLab(x, y, z);
}

function deltaE(lab1: [number, number, number], lab2: [number, number, number]): number {
  const dL = lab1[0] - lab2[0];
  const dA = lab1[1] - lab2[1];
  const dB = lab1[2] - lab2[2];
  return Math.sqrt(dL * dL + dA * dA + dB * dB);
}

function combinations<T>(arr: T[]): [T, T][] {
  const result: [T, T][] = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      result.push([arr[i], arr[j]]);
    }
  }
  return result;
}

describe('palette distinctness (CIE76 ΔE)', () => {
  for (const pet of config.pets.list) {
    const palettes = JSON.parse(
      readFileSync(new URL(`../public/${pet.assets.palettes}`, import.meta.url), 'utf-8'),
    ) as Record<string, Record<string, string>>;

    const sectionRoles: Record<string, string> = {
      Fur: 'furMid',
      Belly: 'bellyDark',
      Markings: 'marking',
    };

    const thresholds: Record<string, number> = {
      Fur: 15,
      Belly: 8,
      Markings: 12,
    };

    for (const [section, role] of Object.entries(sectionRoles)) {
      const threshold = thresholds[section];
      const paletteIds = pet.palettes;
      const labs = paletteIds.map((pid: string) => hexToLab(palettes[pid][role]));

      for (const [i, j] of combinations(paletteIds)) {
        const de = deltaE(labs[paletteIds.indexOf(i)], labs[paletteIds.indexOf(j)]);
        it(`${pet.id} ${section} ${i} vs ${j} ΔE ≥ ${threshold}`, () => {
          expect(de).toBeGreaterThanOrEqual(threshold);
        });
      }
    }
  }
});

});