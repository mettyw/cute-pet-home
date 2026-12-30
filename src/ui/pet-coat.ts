import { resolveCoatParts } from '../engine/pet';
import type { Coat } from '../engine/types';

export const PALETTE_ROLES = [
  'furLight',
  'furMid',
  'furDark',
  'bellyLight',
  'bellyDark',
  'marking',
  'outline',
] as const;

export type PaletteRole = (typeof PALETTE_ROLES)[number];

export type PetPalette = Readonly<Partial<Record<PaletteRole, string>>>;

/** Palette definition asset shape, keyed by configured palette ID. */
export type PetPalettes = Readonly<Record<string, PetPalette>>;

export const PALETTE_CSS_VARS: Readonly<Record<PaletteRole, string>> = {
  furLight: '--pet-fur-light',
  furMid: '--pet-fur-mid',
  furDark: '--pet-fur-dark',
  bellyLight: '--pet-belly-light',
  bellyDark: '--pet-belly-dark',
  marking: '--pet-marking',
  outline: '--pet-outline',
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates a loaded palette definition asset: the top level and every palette
 * entry must be plain objects, and only valid six-digit hex role colors are
 * kept so missing or invalid roles leave the SVG's own fallback colors in place.
 */
export function sanitizePetPalettes(value: unknown): PetPalettes {
  if (!isPlainObject(value)) return {};
  const entries: Array<[string, PetPalette]> = [];
  for (const [paletteId, entry] of Object.entries(value)) {
    if (!isPlainObject(entry)) continue;
    const palette: Partial<Record<PaletteRole, string>> = {};
    for (const role of PALETTE_ROLES) {
      const color = entry[role];
      if (typeof color === 'string' && HEX_COLOR.test(color)) palette[role] = color;
    }
    entries.push([paletteId, palette]);
  }
  return Object.fromEntries(entries);
}

/** The coat-related part of a Pet's loaded view data. */
export interface PetCoatView {
  palettes: PetPalettes;
  defaultPalette: string;
  patterns: readonly string[];
}

/**
 * Resolves a Pet's stored coat against the loaded view data, falling back per
 * axis to the species default palette and `plain` when a value is unknown.
 */
export function resolvePetCoat(coat: Coat, view: PetCoatView): Coat {
  const paletteIds = isPlainObject(view.palettes) ? Object.keys(view.palettes) : [];
  const patterns = Array.isArray(view.patterns) ? view.patterns : [];
  return resolveCoatParts(coat, paletteIds, patterns, view.defaultPalette);
}

/** Applies the resolved coat attributes and palette CSS custom properties to a rendered Pet root. */
export function applyPetCoat(root: HTMLElement, coat: Coat, view: PetCoatView): void {
  const resolved = resolvePetCoat(coat, view);
  root.dataset.palette = resolved.palette;
  root.dataset.pattern = resolved.pattern;
  const palette = isPlainObject(view.palettes) ? view.palettes[resolved.palette] : undefined;
  if (!isPlainObject(palette)) return;
  for (const role of PALETTE_ROLES) {
    const color = palette[role];
    if (typeof color === 'string' && HEX_COLOR.test(color)) {
      root.style.setProperty(PALETTE_CSS_VARS[role], color);
    }
  }
}

/** Applies the coat to a rendered Pet root and inlines its sprite SVG. */
export function applyPetSprite(
  root: HTMLElement,
  coat: Coat,
  view: PetCoatView,
  spriteSvg: string,
): void {
  applyPetCoat(root, coat, view);
  root.innerHTML = spriteSvg;
}
