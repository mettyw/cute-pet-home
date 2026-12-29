import type { CatalogItem, Config } from './types';

export function catalogItem(config: Config, id: string): CatalogItem | undefined {
  return config.catalog.find((item) => item.id === id);
}

/** Catalog Room Items with a Pet interaction (sofa, trampoline, swing today). */
export function isInteractableRoomItem(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'room' && item.interaction !== null);
}

/** Catalog Wardrobe fixtures that open a Pet's Closet. */
export function isClosetFixture(item: CatalogItem | undefined | null): boolean {
  return Boolean(item && item.kind === 'fixture' && item.interaction === 'closet');
}
