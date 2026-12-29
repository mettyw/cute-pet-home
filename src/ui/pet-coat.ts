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

export type PetPalette = Readonly<Record<PaletteRole, string>>;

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
  const palette =
    Object.prototype.hasOwnProperty.call(view.palettes, coat.palette)
      ? coat.palette
      : view.defaultPalette;
  const pattern = view.patterns.includes(coat.pattern) ? coat.pattern : 'plain';
  return { palette, pattern };
}

/** Applies the resolved coat attributes and palette CSS custom properties to a rendered Pet root. */
export function applyPetCoat(root: HTMLElement, coat: Coat, view: PetCoatView): void {
  const resolved = resolvePetCoat(coat, view);
  root.dataset.palette = resolved.palette;
  root.dataset.pattern = resolved.pattern;
  const palette = view.palettes[resolved.palette];
  if (!palette) return;
  for (const role of PALETTE_ROLES) {
    root.style.setProperty(PALETTE_CSS_VARS[role], palette[role]);
  }
}
