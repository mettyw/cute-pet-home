import { describe, expect, it, vi } from 'vitest';
import {
  applyPetCoat,
  resolvePetCoat,
  sanitizePetPalettes,
  type PetCoatView,
} from '../src/ui/pet-coat';
import type { Coat } from '../src/engine/types';

const palette = {
  furLight: '#fff4e0',
  furMid: '#ffdcae',
  furDark: '#f2b57e',
  bellyLight: '#fffef8',
  bellyDark: '#fff3da',
  marking: '#d98f52',
  outline: '#e29a5f',
};

const cream = palette;
const ginger = {
  furLight: '#ffe4bf',
  furMid: '#e8a25c',
  furDark: '#c97834',
  bellyLight: '#fff8ec',
  bellyDark: '#f5e2c2',
  marking: '#9c5a24',
  outline: '#b86a2d',
};
const smoke = {
  furLight: '#f0eeee',
  furMid: '#c9c4c7',
  furDark: '#9b9599',
  bellyLight: '#faf8f8',
  bellyDark: '#e4dfe1',
  marking: '#6e686c',
  outline: '#7e787c',
};

const view: PetCoatView = {
  palettes: {
    cream,
    ginger,
    smoke,
  },
  defaultPalette: 'cream',
  patterns: ['plain', 'tabby'],
};

function coat(
  paletteId: string,
  pattern: string,
  sections: Partial<Pick<Coat, 'fur' | 'belly' | 'markings'>> = {},
): Coat {
  return {
    palette: paletteId,
    pattern,
    fur: paletteId,
    belly: paletteId,
    markings: paletteId,
    ...sections,
  };
}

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
  it('keeps a known palette, pattern, and section choices', () => {
    expect(
      resolvePetCoat(
        coat('ginger', 'tabby', { fur: 'cream', belly: 'ginger', markings: 'smoke' }),
        view,
      ),
    ).toEqual({
      palette: 'ginger',
      pattern: 'tabby',
      fur: 'cream',
      belly: 'ginger',
      markings: 'smoke',
    });
  });

  it('falls back per axis to the default palette and plain while keeping valid sections', () => {
    expect(
      resolvePetCoat(
        coat('blue', 'tabby', { fur: 'ginger', belly: 'bogus', markings: 'smoke' }),
        view,
      ),
    ).toEqual({
      palette: 'cream',
      pattern: 'tabby',
      fur: 'ginger',
      belly: 'cream',
      markings: 'smoke',
    });
    expect(
      resolvePetCoat(
        coat('ginger', 'bogus', { fur: 'cream', belly: 'smoke', markings: 'ginger' }),
        view,
      ),
    ).toEqual({
      palette: 'ginger',
      pattern: 'plain',
      fur: 'cream',
      belly: 'smoke',
      markings: 'ginger',
    });
  });

  it('falls back missing or malformed section choices to the resolved base palette', () => {
    expect(resolvePetCoat({ palette: 'smoke', pattern: 'tabby' } as Coat, view)).toEqual({
      palette: 'smoke',
      pattern: 'tabby',
      fur: 'smoke',
      belly: 'smoke',
      markings: 'smoke',
    });
    expect(
      resolvePetCoat(
        {
          palette: 'ginger',
          pattern: 'plain',
          fur: null,
          belly: 7,
          markings: [],
        } as unknown as Coat,
        view,
      ),
    ).toEqual({
      palette: 'ginger',
      pattern: 'plain',
      fur: 'ginger',
      belly: 'ginger',
      markings: 'ginger',
    });
    expect(
      resolvePetCoat(
        {
          palette: 'blue',
          pattern: 'tabby',
          fur: 'ginger',
          belly: 'bogus',
          markings: 'tuxedo',
        },
        view,
      ),
    ).toEqual({
      palette: 'cream',
      pattern: 'tabby',
      fur: 'ginger',
      belly: 'cream',
      markings: 'cream',
    });
  });

  it('treats missing or malformed palette assets as empty without throwing', () => {
    const missing = { ...view, palettes: {} };
    expect(resolvePetCoat(coat('ginger', 'tabby', { fur: 'smoke' }), missing)).toEqual({
      palette: 'cream',
      pattern: 'tabby',
      fur: 'cream',
      belly: 'cream',
      markings: 'cream',
    });
    const malformed = { ...view, palettes: null } as unknown as PetCoatView;
    expect(resolvePetCoat(coat('ginger', 'tabby'), malformed)).toEqual({
      palette: 'cream',
      pattern: 'tabby',
      fur: 'cream',
      belly: 'cream',
      markings: 'cream',
    });
  });
});

describe('applying a coat to a rendered root', () => {
  it('sets base attributes and maps each section palette to its role custom properties', () => {
    const { root, properties } = fakeRoot();
    const palettes = sanitizePetPalettes({ cream, ginger, smoke });
    applyPetCoat(
      root,
      coat('ginger', 'tabby', { fur: 'ginger', belly: 'cream', markings: 'smoke' }),
      { ...view, palettes },
    );
    expect(root.dataset).toEqual({ palette: 'ginger', pattern: 'tabby' });
    expect([...properties.entries()]).toEqual([
      ['--pet-fur-light', ginger.furLight],
      ['--pet-fur-mid', ginger.furMid],
      ['--pet-fur-dark', ginger.furDark],
      ['--pet-outline', ginger.outline],
      ['--pet-belly-light', cream.bellyLight],
      ['--pet-belly-dark', cream.bellyDark],
      ['--pet-marking', smoke.marking],
    ]);
  });

  it('sets only valid role colors and leaves SVG fallbacks untouched otherwise', () => {
    const { root, properties } = fakeRoot();
    const palettes = sanitizePetPalettes({
      ginger: { furLight: '#112233', furMid: 'not-a-color', outline: '#445566' },
      cream: { bellyLight: '#abcdef', bellyDark: 'bad' },
    });
    applyPetCoat(
      root,
      coat('ginger', 'tabby', { fur: 'ginger', belly: 'cream', markings: 'ginger' }),
      { ...view, palettes },
    );
    expect(root.dataset).toEqual({ palette: 'ginger', pattern: 'tabby' });
    expect([...properties.entries()]).toEqual([
      ['--pet-fur-light', '#112233'],
      ['--pet-outline', '#445566'],
      ['--pet-belly-light', '#abcdef'],
    ]);
  });

  it('falls each invalid section palette back to the base palette before applying roles', () => {
    const { root, properties } = fakeRoot();
    const palettes = sanitizePetPalettes({
      cream,
      ginger: { furMid: 'not-a-color' },
    });
    applyPetCoat(
      root,
      coat('ginger', 'plain', { fur: 'blue', belly: 'cream', markings: 'blue' }),
      { ...view, palettes },
    );
    expect(root.dataset).toEqual({ palette: 'ginger', pattern: 'plain' });
    // Fur and Markings fall back to the base palette (ginger), whose only role
    // is invalid, so those variables stay unset; Belly keeps its cream colors.
    expect([...properties.entries()]).toEqual([
      ['--pet-belly-light', cream.bellyLight],
      ['--pet-belly-dark', cream.bellyDark],
    ]);
  });

  it('leaves the SVG fallbacks untouched when the palette entry is malformed', () => {
    const { root, properties } = fakeRoot();
    const malformed: PetCoatView = {
      ...view,
      palettes: sanitizePetPalettes({ ginger: null }),
      patterns: ['plain'],
    };
    applyPetCoat(root, coat('ginger', 'plain'), malformed);
    expect(root.dataset).toEqual({ palette: 'cream', pattern: 'plain' });
    expect(properties.size).toBe(0);
  });
});
