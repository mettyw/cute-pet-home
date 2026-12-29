import { describe, expect, it, vi } from 'vitest';
import {
  applyPetCoat,
  resolvePetCoat,
  sanitizePetPalettes,
  type PetCoatView,
} from '../src/ui/pet-coat';

const palette = {
  furLight: '#fff4e0',
  furMid: '#ffdcae',
  furDark: '#f2b57e',
  bellyLight: '#fffef8',
  bellyDark: '#fff3da',
  marking: '#d98f52',
  outline: '#e29a5f',
};

const view: PetCoatView = {
  palettes: {
    cream: palette,
    ginger: { ...palette, furLight: '#ffe4bf' },
  },
  defaultPalette: 'cream',
  patterns: ['plain', 'tabby'],
};

function fakeRoot(): { root: HTMLElement; properties: Map<string, string> } {
  const properties = new Map<string, string>();
  const root = {
    dataset: {},
    style: {
      setProperty: vi.fn((name: string, value: string) => {
        properties.set(name, value);
      }),
    },
  };
  return { root: root as unknown as HTMLElement, properties };
}

describe('palette asset sanitization', () => {
  it('rejects non-object palette assets', () => {
    for (const raw of [null, undefined, [], 'palette', 42]) {
      expect(sanitizePetPalettes(raw)).toEqual({});
    }
  });

  it('keeps only plain-object entries and valid hex role colors', () => {
    expect(
      sanitizePetPalettes({
        ginger: {
          furLight: '#112233',
          furMid: 'red',
          furDark: '#abc',
          bellyLight: 7,
          bellyDark: null,
          marking: '#AABBCC',
          outline: '#12345g',
        },
        broken: null,
        list: [],
        text: 'nope',
      }),
    ).toEqual({
      ginger: { furLight: '#112233', marking: '#AABBCC' },
    });
  });
});

describe('UI coat resolution', () => {
  it('keeps a known palette and pattern', () => {
    expect(resolvePetCoat({ palette: 'ginger', pattern: 'tabby' }, view)).toEqual({
      palette: 'ginger',
      pattern: 'tabby',
    });
  });

  it('falls back per axis to the default palette and plain', () => {
    expect(resolvePetCoat({ palette: 'blue', pattern: 'tabby' }, view)).toEqual({
      palette: 'cream',
      pattern: 'tabby',
    });
    expect(resolvePetCoat({ palette: 'ginger', pattern: 'bogus' }, view)).toEqual({
      palette: 'ginger',
      pattern: 'plain',
    });
  });

  it('treats missing or malformed palette assets as empty without throwing', () => {
    const missing = { ...view, palettes: {} };
    expect(resolvePetCoat({ palette: 'ginger', pattern: 'tabby' }, missing)).toEqual({
      palette: 'cream',
      pattern: 'tabby',
    });
    const malformed = { ...view, palettes: null } as unknown as PetCoatView;
    expect(resolvePetCoat({ palette: 'ginger', pattern: 'tabby' }, malformed)).toEqual({
      palette: 'cream',
      pattern: 'tabby',
    });
  });
});

describe('applying a coat to a rendered root', () => {
  it('sets the coat attributes and only valid palette role colors', () => {
    const { root, properties } = fakeRoot();
    const palettes = sanitizePetPalettes({
      ginger: { furLight: '#112233', furMid: 'not-a-color', outline: '#445566' },
    });
    applyPetCoat(root, { palette: 'ginger', pattern: 'tabby' }, { ...view, palettes });
    expect(root.dataset).toEqual({ palette: 'ginger', pattern: 'tabby' });
    expect([...properties.entries()]).toEqual([
      ['--pet-fur-light', '#112233'],
      ['--pet-outline', '#445566'],
    ]);
  });

  it('leaves the SVG fallbacks untouched when the palette entry is malformed', () => {
    const { root, properties } = fakeRoot();
    const malformed: PetCoatView = {
      ...view,
      palettes: sanitizePetPalettes({ ginger: null }),
      patterns: ['plain'],
    };
    applyPetCoat(root, { palette: 'ginger', pattern: 'plain' }, malformed);
    expect(root.dataset).toEqual({ palette: 'cream', pattern: 'plain' });
    expect(properties.size).toBe(0);
  });
});
