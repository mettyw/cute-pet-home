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

      const leftPaw = ellipses(groupContent(svg, 'paw paw-l'))[0];
      const rightPaw = ellipses(groupContent(svg, 'paw paw-r'))[0];
      expectInBox(leftPaw, ANCHOR_BOXES.pawLeft, 'left paw');
      expectInBox(rightPaw, ANCHOR_BOXES.pawRight, 'right paw');

      expectInBox(pathStart(groupContent(svg, 'tail')), ANCHOR_BOXES.tail, 'tail base');

      const head = circles(groupContent(svg, 'head'))[0];
      expectInBox(head, ANCHOR_BOXES.head, 'head');

      const body = ellipses(stripGroups(svg)).sort((a, b) => b.rx * b.ry - a.rx * a.ry)[0];
      expectInBox(body, ANCHOR_BOXES.body, 'body');
    });
  },
);

describe('pet super-happy animation CSS', () => {
  it('animates the super-happy state without overriding wrapper transforms', () => {
    expect(styleCss).toContain(".pet-wrap[data-expression='super-happy']");
    expect(styleCss).toContain('@keyframes super-happy-hop');
    expect(styleCss).toContain('@keyframes super-tail-wag');
    expect(styleCss).toContain('@keyframes super-sparkle');
    expect(styleCss).toContain('@keyframes super-blush');
    expect(styleCss).toContain(
      ".pet-wrap[data-expression='super-happy']:not([data-interaction='sofa']):not([data-interaction='trampoline']):not([data-interaction='swing']) .pet svg",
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
