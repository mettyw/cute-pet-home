import type { CatalogItem, Config } from './types';

export function catalogItem(config: Config, id: string): CatalogItem | undefined {
  return config.catalog.find((item) => item.id === id);
}

/** Catalog interactions that open a dialog instead of starting pet play. */
export function isDropDialogInteraction(interaction: string | null | undefined): boolean {
  return interaction === 'closet' || interaction === 'mirror';
}

/** Catalog interactions that are pet play (nap, bounce, swing today). */
export function isPetPlayInteraction(interaction: string | null | undefined): boolean {
  return Boolean(interaction) && !isDropDialogInteraction(interaction);
}

/**
 * Catalog Room Items with any interaction — pet-play or drop-dialog. These are
 * permanent once bought and participate in layout depth and barriers.
 */
export function isInteractableRoomItem(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'room' && item.interaction !== null);
}

/** Catalog Room Items whose interaction is pet play (sofa, trampoline, swing today). */
export function isPetPlayRoomItem(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'room' && isPetPlayInteraction(item.interaction));
}

/** Catalog Room Items that open a dialog when a Grown Pet is dropped on them. */
export function isDropDialogRoomItem(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'room' && isDropDialogInteraction(item.interaction));
}

/** The Makeup Mirror Room Item, whose dialog opens on a Grown Pet drop. */
export function isMakeupMirrorItem(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'room' && item.interaction === 'mirror');
}

/** Catalog Wardrobe fixtures that open a Pet's Closet. */
export function isClosetFixture(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'fixture' && item.interaction === 'closet');
}
