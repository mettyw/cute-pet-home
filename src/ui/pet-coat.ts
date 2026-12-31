import { COAT_SECTIONS, resolveCoatParts } from '../engine/pet';
import type { Coat, CoatSection, PetState } from '../engine/types';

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

/** Palette roles controlled by each Coat Section (disjoint groups). */
export const COAT_SECTION_ROLES: Readonly<Record<CoatSection, readonly PaletteRole[]>> = {
  fur: ['furLight', 'furMid', 'furDark', 'outline'],
  belly: ['bellyLight', 'bellyDark'],
  markings: ['marking'],
};

/** Representative role shown on a section's category and option color patches. */
export const COAT_SECTION_PATCH_ROLES: Readonly<Record<CoatSection, PaletteRole>> = {
  fur: 'furMid',
  belly: 'bellyDark',
  markings: 'marking',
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
 * axis to the species default palette and `plain` when a value is unknown and
 * per section to the resolved base palette.
 */
export function resolvePetCoat(coat: Coat, view: PetCoatView): Coat {
  const paletteIds = isPlainObject(view.palettes) ? Object.keys(view.palettes) : [];
  const patterns = Array.isArray(view.patterns) ? view.patterns : [];
  return resolveCoatParts(coat, paletteIds, patterns, view.defaultPalette);
}

/**
 * The Coat Sections offered by the Makeup Mirror for a Pet, in dialog order:
 * Fur and Belly always, Markings only when the resolved Pattern has a marking
 * layer (any non-`plain` pattern).
 */
export function visibleCoatSections(coat: Coat, view: PetCoatView): CoatSection[] {
  const showMarkings = resolvePetCoat(coat, view).pattern !== 'plain';
  return COAT_SECTIONS.filter((section) => section !== 'markings' || showMarkings);
}

/**
 * Representative role color for a section option patch from the loaded palette
 * definition asset, or null when the palette or role is missing/invalid so the
 * patch can fall back safely.
 */
export function sectionPatchColor(
  view: PetCoatView,
  paletteId: string,
  section: CoatSection,
): string | null {
  if (!isPlainObject(view.palettes)) return null;
  const palette = view.palettes[paletteId];
  if (!isPlainObject(palette)) return null;
  const color = palette[COAT_SECTION_PATCH_ROLES[section]];
  return typeof color === 'string' && HEX_COLOR.test(color) ? color : null;
}

/** Sets the species and individual Pet identity attributes on a rendered Pet root. */
export function applyPetIdentity(
  root: HTMLElement,
  pet: Pick<PetState, 'id' | 'definitionId'>,
): void {
  root.dataset.pet = pet.definitionId;
  root.dataset.petId = pet.id;
}

/**
 * Applies the resolved coat attributes and per-section palette role CSS custom
 * properties to a rendered Pet root. Missing or invalid role colors leave the
 * SVG's own fallback colors in place.
 */
export function applyPetCoat(root: HTMLElement, coat: Coat, view: PetCoatView): void {
  const resolved = resolvePetCoat(coat, view);
  root.dataset.palette = resolved.palette;
  root.dataset.pattern = resolved.pattern;
  if (!isPlainObject(view.palettes)) return;
  for (const section of COAT_SECTIONS) {
    const palette = view.palettes[resolved[section]];
    if (!isPlainObject(palette)) continue;
    for (const role of COAT_SECTION_ROLES[section]) {
      const color = palette[role];
      if (typeof color === 'string' && HEX_COLOR.test(color)) {
        root.style.setProperty(PALETTE_CSS_VARS[role], color);
      }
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
