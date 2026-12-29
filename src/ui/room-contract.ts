/**
 * Shared DOM contract for the Room layer. Production code reads the same class
 * names and data attributes that renderRoom writes, so selectors stay in sync.
 */
export const ROOM_LAYER_CLASS = 'room';
export const PLACED_ITEM_CLASS = 'furniture';
export const PET_WRAP_CLASS = 'pet-wrap';
export const EGG_WRAP_CLASS = 'egg-wrap';
export const WARDROBE_NAMES_CLASS = 'wardrobe-names';

export const ITEM_ID_ATTR = 'data-item-id';
export const INTERACTABLE_ATTR = 'data-interactable';
/** Every laid-out item, including fallback decorations (rug, window). */
export const LAYOUT_ITEM_ATTR = 'data-layout-item';

export const ROOM_LAYER_SELECTOR = `.${ROOM_LAYER_CLASS}`;
export const PET_SELECTOR = '[data-testid="pet"]';
export const PET_WRAP_SELECTOR = `.${PET_WRAP_CLASS}`;
export const PLACED_ITEM_SELECTOR = `[${ITEM_ID_ATTR}]`;
export const LAYOUT_ITEM_SELECTOR = `[${LAYOUT_ITEM_ATTR}]`;
export const INTERACTABLE_ITEM_SELECTOR = `.${PLACED_ITEM_CLASS}[${INTERACTABLE_ATTR}]`;
export const GROWTH_LAYER_SELECTOR = `:scope > .${EGG_WRAP_CLASS}, :scope > .hatchling, :scope > .prompt-bubble`;
export const WARDROBE_NAMES_SELECTOR = `.${WARDROBE_NAMES_CLASS}`;
