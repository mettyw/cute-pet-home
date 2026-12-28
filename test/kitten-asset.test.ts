import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const kittenSvg = readFileSync(new URL('../public/assets/kitten.svg', import.meta.url), 'utf-8');
const styleCss = readFileSync(new URL('../src/style.css', import.meta.url), 'utf-8');

function faceGroup(name: string): string {
  const start = kittenSvg.indexOf(`<g class="face face-${name}">`);
  if (start === -1) throw new Error(`face-${name} group not found in kitten.svg`);
  let depth = 0;
  let index = start;
  while (index < kittenSvg.length) {
    const open = kittenSvg.indexOf('<g', index);
    const close = kittenSvg.indexOf('</g>', index);
    if (close === -1) break;
    if (open !== -1 && open < close) {
      depth += 1;
      index = open + 2;
    } else {
      depth -= 1;
      index = close + 4;
      if (depth === 0) return kittenSvg.slice(start, index);
    }
  }
  throw new Error(`face-${name} group is not closed`);
}

describe('kitten super-happy expression', () => {
  it('keeps the required kitten anchors and expression groups', () => {
    for (const className of [
      'tail',
      'paw paw-l',
      'paw paw-r',
      'ear-l',
      'ear-r',
      'face face-neutral',
      'face face-happy',
      'face face-very-happy',
      'face face-super-happy',
    ]) {
      expect(kittenSvg).toContain(`class="${className}"`);
    }
  });

  it('adds animated sparkles and rosier cheeks to the super-happy face', () => {
    const superHappy = faceGroup('super-happy');
    const sparkles = superHappy.match(/class="sparkle sparkle-\d+"/g) ?? [];
    expect(sparkles.length).toBeGreaterThanOrEqual(5);
    expect(sparkles.length).toBeLessThanOrEqual(6);
    expect(superHappy).toContain('class="blush blush-l"');
    expect(superHappy).toContain('class="blush blush-r"');
    // Rosier cheeks: a stronger inner blush layer and blush lines.
    expect(superHappy).toContain('fill="#ff8fb3" opacity="0.28"');
    expect(superHappy).toContain('stroke="#ff8fb3"');
  });

  it('animates the super-happy state without overriding wrapper transforms', () => {
    expect(styleCss).toContain(".kitten-wrap[data-expression='super-happy']");
    expect(styleCss).toContain('@keyframes super-happy-hop');
    expect(styleCss).toContain('@keyframes super-tail-wag');
    expect(styleCss).toContain('@keyframes super-sparkle');
    expect(styleCss).toContain('@keyframes super-blush');
    expect(styleCss).toContain(
      ".kitten-wrap[data-expression='super-happy']:not([data-interaction='sofa']):not([data-interaction='trampoline']):not([data-interaction='swing']) .kitten svg",
    );
    expect(styleCss).toContain(
      ".kitten-wrap[data-expression='super-happy']:not([data-interaction='sofa']) .kitten svg .tail",
    );
    expect(styleCss).toContain(
      ".kitten-wrap[data-expression='super-happy'] .kitten svg .face-super-happy .sparkle",
    );
    // The wrapper itself keeps its existing hop/bounce/nap animations.
    expect(styleCss).not.toMatch(
      /\.kitten-wrap\[data-expression='super-happy'\]\s*\{[^}]*(animation|transform)/,
    );
  });
});
