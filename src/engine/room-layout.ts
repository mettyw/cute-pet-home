import { isPetPlayRoomItem } from './catalog';
import type { Config } from './types';

/** Horizontal layout unit: 1 cqw = 1% of the #room viewport width. */
export const ROOM_EDGE_MARGIN_CQW = 2;
/** Width of the visible Room viewport in cqw. */
export const VIEWPORT_WIDTH_CQW = 100;
/** The canvas is never narrower than one visible Room viewport. */
export const MIN_ROOM_WIDTH_CQW = VIEWPORT_WIDTH_CQW;
const HALF_MIN_ROOM_WIDTH_CQW = MIN_ROOM_WIDTH_CQW / 2;
/** Mobile Grown Pet sprite width, used when no viewport size is supplied. */
export const DEFAULT_PET_SIZE_CQW = 27.5;
/** Fallback Room aspect (height in cqw) when no rendered room size is known. */
export const DEFAULT_ROOM_HEIGHT_CQW = 200;
/** Gap left between footprints when collision resolution shifts an item. */
const COLLISION_GAP_CQW = 0.5;
/**
 * Growth-stage footprint anchor: the egg and Hatchling share this hatch-center
 * position and rendered size range, mirroring `.egg-wrap`/`.hatchling` CSS
 * (egg width 15/11 x pet size, aspect 120/100; Hatchling width 16/11 x pet size).
 */
const HATCH_ANCHOR_Y = 52;
const HATCH_ANCHOR_WIDTH_PER_PET_SIZE = 16 / 11;
const HATCH_ANCHOR_HEIGHT_PER_PET_SIZE = 18 / 11;
export const ROOM_MIN_Y = 70;
export const ROOM_MAX_Y = 92;

/** Height / width ratio of each shipped room asset's rendered artwork. */
const ITEM_ASPECT_RATIOS: Readonly<Record<string, number>> = {
  rug: 80 / 140,
  wardrobe: 150 / 120,
  sofa: 80 / 140,
  trampoline: 70 / 120,
  swing: 100 / 120,
  'makeup-mirror': 160 / 120,
  window: 110 / 90,
};
const FALLBACK_ITEM_ASPECT_RATIO = 1;
const MAX_COLLISION_PASSES = 1000;

export interface WalkBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Default bounds for a one-viewport canvas centered on the hatch center. */
export const DEFAULT_WALK_BOUNDS: WalkBounds = {
  minX: -HALF_MIN_ROOM_WIDTH_CQW + DEFAULT_PET_SIZE_CQW / 2,
  maxX: HALF_MIN_ROOM_WIDTH_CQW - DEFAULT_PET_SIZE_CQW / 2,
  minY: ROOM_MIN_Y,
  maxY: ROOM_MAX_Y,
};

/** A center-relative placement: signed cqw offset from the hatch center and Room-height percent. */
export interface CenterPlacement {
  x: number;
  y: number;
}

export interface FixedDecorationPlacement extends CenterPlacement {
  /** Rendered width in cqw. */
  widthCqw: number;
}

/** Starter/decor fallback placements using the same center-relative scheme as the catalog. */
export const DECORATION_PLACEMENTS: Readonly<Record<string, FixedDecorationPlacement>> = {
  rug: { x: -26, y: 88, widthCqw: 40 },
  window: { x: 60, y: 12, widthCqw: 18 },
};

/** A rendered footprint box in cqw: x is center-relative, y is from the Room top. */
export interface FootprintBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface ResolvedRoomItem {
  id: string;
  /** Resolved signed horizontal offset from the hatch center in cqw. */
  x: number;
  /** Top-down position as a percentage of the Room height. */
  y: number;
  /** Rendered width in cqw at the current pet size. */
  widthCqw: number;
  /** Rendered height in cqw from the asset aspect ratio at the current pet size. */
  heightCqw: number;
  /** Horizontal center as a percentage of the dynamic Room canvas. */
  leftPercent: number;
  /** Resolved rendered footprint box in cqw. */
  footprint: FootprintBox;
}

/** A placed interactable object's bottom border in walk coordinates. */
export interface ItemBottomBorder {
  /** Left edge in center-relative cqw. */
  left: number;
  /** Right edge in center-relative cqw. */
  right: number;
  /** Bottom border line in Room-height percent. */
  bottomPercent: number;
}

/**
 * Pet-center region (center-relative cqw x, Room-height percent y) where a
 * Grown Pet's whole rendered sprite box lies inside a placed interactable
 * object's rendered footprint while its ground line is farther back than the
 * object's ground line. A wandering Pet must not target or stay in this zone,
 * otherwise the item's floor depth paints over the whole sprite.
 */
export interface HiddenZone {
  /** Catalog id of the interactable object that completely covers the Pet. */
  id: string;
  /** Left edge of the Pet-center zone in center-relative cqw. */
  left: number;
  /** Right edge of the Pet-center zone in center-relative cqw. */
  right: number;
  /** Top edge of the Pet-center zone in Room-height percent (inclusive). */
  topPercent: number;
  /**
   * Bottom edge of the Pet-center zone in Room-height percent (exclusive): at
   * the object's ground line the Pet ties and paints in front of the object.
   */
  bottomPercent: number;
}

export interface RoomLayout {
  /** Canvas left edge relative to the hatch center, in cqw. */
  left: number;
  /** Canvas right edge relative to the hatch center, in cqw. */
  right: number;
  /** Canvas width in cqw, also the `.room` layer width as a percentage of `#room`. */
  width: number;
  /** Hatch center as a percentage of the canvas width. */
  centerPercent: number;
  items: ResolvedRoomItem[];
  /** Resolved play interaction spots for interactable Room Items, by item id. */
  interactionSpots: Readonly<Record<string, CenterPlacement>>;
  bounds: WalkBounds;
  /** Half the Grown Pet's rendered sprite height as Room-height percent. */
  petGroundOffsetPercent: number;
  /** Bottom borders of placed interactable objects that block vertical Pet passage. */
  itemBottomBorders: readonly ItemBottomBorder[];
  /** Regions where a placed interactable fully hides a Pet behind it. */
  hiddenZones: readonly HiddenZone[];
}

interface ResolvedPlacedItem extends CenterPlacement {
  id: string;
  widthCqw: number;
  heightCqw: number;
  box: FootprintBox;
}

function itemAspectRatio(id: string): number {
  return ITEM_ASPECT_RATIOS[id] ?? FALLBACK_ITEM_ASPECT_RATIO;
}

function footprintAt(
  x: number,
  y: number,
  widthCqw: number,
  heightCqw: number,
  roomHeightCqw: number,
): FootprintBox {
  const centerY = (y / 100) * roomHeightCqw;
  return {
    left: x - widthCqw / 2,
    right: x + widthCqw / 2,
    top: centerY - heightCqw / 2,
    bottom: centerY + heightCqw / 2,
  };
}

function resolvePlacement(
  config: Config,
  id: string,
  petSizeCqw: number,
  roomHeightCqw: number,
): ResolvedPlacedItem | null {
  const catalogEntry = config.catalog.find((entry) => entry.id === id);
  let placement: CenterPlacement;
  let widthCqw: number;
  if (catalogEntry) {
    placement = catalogEntry.position;
    widthCqw = (catalogEntry.width ?? 1) * petSizeCqw;
  } else {
    const decoration = DECORATION_PLACEMENTS[id];
    if (!decoration) return null;
    placement = decoration;
    widthCqw = decoration.widthCqw;
  }
  const heightCqw = widthCqw * itemAspectRatio(id);
  return {
    id,
    x: placement.x,
    y: placement.y,
    widthCqw,
    heightCqw,
    box: footprintAt(placement.x, placement.y, widthCqw, heightCqw, roomHeightCqw),
  };
}

/** Rendered footprint the growth-stage egg/Hatchling reserves at the hatch center. */
export function hatchAnchorFootprint(petSizeCqw: number, roomHeightCqw: number): FootprintBox {
  return footprintAt(
    0,
    HATCH_ANCHOR_Y,
    petSizeCqw * HATCH_ANCHOR_WIDTH_PER_PET_SIZE,
    petSizeCqw * HATCH_ANCHOR_HEIGHT_PER_PET_SIZE,
    roomHeightCqw,
  );
}

function boxesIntersect(a: FootprintBox, b: FootprintBox): boolean {
  const EPSILON = 1e-6;
  return (
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > EPSILON &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > EPSILON
  );
}

/** Shifts any item intersecting the hatch anchor outward, away from the hatch center. */
function resolveHatchAnchorIntersections(
  items: ResolvedPlacedItem[],
  anchor: FootprintBox,
  roomHeightCqw: number,
): void {
  for (const item of items) {
    if (!boxesIntersect(item.box, anchor)) continue;
    if (item.x < 0) {
      item.x += anchor.left - COLLISION_GAP_CQW - item.box.right;
    } else {
      item.x += anchor.right + COLLISION_GAP_CQW - item.box.left;
    }
    item.box = footprintAt(item.x, item.y, item.widthCqw, item.heightCqw, roomHeightCqw);
  }
}

/** Chooses which item moves outward; the right-side item wins over a left-side one. */
function movingItemIndex(items: readonly ResolvedPlacedItem[], a: number, b: number): number {
  const aRight = items[a].x >= 0;
  const bRight = items[b].x >= 0;
  if (aRight !== bRight) return aRight ? a : b;
  return b;
}

function resolveIntersections(items: ResolvedPlacedItem[], roomHeightCqw: number): void {
  for (let pass = 0; pass < MAX_COLLISION_PASSES; pass++) {
    let moved = false;
    for (let i = 0; i < items.length && !moved; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (!boxesIntersect(items[i].box, items[j].box)) continue;
        const movingIndex = movingItemIndex(items, i, j);
        const moving = items[movingIndex];
        const other = items[movingIndex === i ? j : i];
        if (moving.x < 0) {
          const shift = other.box.left - COLLISION_GAP_CQW - moving.box.right;
          moving.x += Math.min(shift, -COLLISION_GAP_CQW);
        } else {
          const shift = other.box.right + COLLISION_GAP_CQW - moving.box.left;
          moving.x += Math.max(shift, COLLISION_GAP_CQW);
        }
        moving.box = footprintAt(
          moving.x,
          moving.y,
          moving.widthCqw,
          moving.heightCqw,
          roomHeightCqw,
        );
        moved = true;
        break;
      }
    }
    if (!moved) return;
  }
}

/**
 * Resolves the dynamic, center-anchored Room canvas from the placed objects, the
 * current Grown Pet sprite width, and the current Room aspect (height in cqw).
 * The hatch center is horizontal origin 0; overlapping rendered footprints are
 * shifted outward horizontally until disjoint, then the canvas spans at least
 * one viewport width and expands outward to fit every resolved footprint plus
 * the edge margin.
 */
export function calculateRoomLayout(
  config: Config,
  placedFurniture: readonly string[],
  petSizeCqw: number,
  roomHeightCqw: number = DEFAULT_ROOM_HEIGHT_CQW,
): RoomLayout {
  const resolved = placedFurniture
    .map((id) => resolvePlacement(config, id, petSizeCqw, roomHeightCqw))
    .filter((entry): entry is ResolvedPlacedItem => entry !== null);

  resolveHatchAnchorIntersections(
    resolved,
    hatchAnchorFootprint(petSizeCqw, roomHeightCqw),
    roomHeightCqw,
  );
  resolveIntersections(resolved, roomHeightCqw);

  let left = -HALF_MIN_ROOM_WIDTH_CQW;
  let right = HALF_MIN_ROOM_WIDTH_CQW;
  for (const item of resolved) {
    left = Math.min(left, item.box.left - ROOM_EDGE_MARGIN_CQW);
    right = Math.max(right, item.box.right + ROOM_EDGE_MARGIN_CQW);
  }

  const width = right - left;
  const items: ResolvedRoomItem[] = resolved.map((item) => ({
    id: item.id,
    x: item.x,
    y: item.y,
    widthCqw: item.widthCqw,
    heightCqw: item.heightCqw,
    leftPercent: roomXToPercent(item.x, { left, width }),
    footprint: { ...item.box },
  }));

  const interactionSpots: Record<string, CenterPlacement> = {};
  const itemBottomBorders: ItemBottomBorder[] = [];
  const hiddenZones: HiddenZone[] = [];
  const petHalfSizeCqw = petSizeCqw / 2;
  for (const item of resolved) {
    const catalogEntry = config.catalog.find((entry) => entry.id === item.id);
    if (catalogEntry?.interaction) {
      itemBottomBorders.push({
        left: item.box.left,
        right: item.box.right,
        bottomPercent: (item.box.bottom / roomHeightCqw) * 100,
      });
      // The Pet's center lies inside the footprint shrunk by half a Pet on
      // every side; its ground line is then at or above the object's bottom
      // (strictly behind it below the bottom boundary). Only zones that fit
      // the whole sprite box exist.
      const left = item.box.left + petHalfSizeCqw;
      const right = item.box.right - petHalfSizeCqw;
      const topCqw = item.box.top + petHalfSizeCqw;
      const bottomCqw = item.box.bottom - petHalfSizeCqw;
      if (left <= right && topCqw < bottomCqw) {
        hiddenZones.push({
          id: item.id,
          left,
          right,
          topPercent: (topCqw / roomHeightCqw) * 100,
          bottomPercent: (bottomCqw / roomHeightCqw) * 100,
        });
      }
    }
    if (isPetPlayRoomItem(catalogEntry)) {
      interactionSpots[item.id] = interactionSpotAt(item);
    }
  }

  return {
    left,
    right,
    width,
    centerPercent: ((0 - left) / width) * 100,
    items,
    interactionSpots,
    bounds: {
      minX: left + petSizeCqw / 2,
      maxX: right - petSizeCqw / 2,
      minY: ROOM_MIN_Y,
      maxY: ROOM_MAX_Y,
    },
    petGroundOffsetPercent: ((petSizeCqw / 2) / roomHeightCqw) * 100,
    itemBottomBorders,
    hiddenZones,
  };
}

/** Converts a center-relative cqw x position to a percentage of the Room canvas width. */
export function roomXToPercent(x: number, layout: Pick<RoomLayout, 'left' | 'width'>): number {
  return ((x - layout.left) / layout.width) * 100;
}

/** Maps a clientX inside the rendered Room layer to a center-relative cqw x position. */
export function roomXAtClientX(
  clientX: number,
  layerRect: { left: number; width: number },
  layout: Pick<RoomLayout, 'left' | 'width'>,
): number {
  if (layerRect.width <= 0) return 0;
  const fraction = (clientX - layerRect.left) / layerRect.width;
  return layout.left + fraction * layout.width;
}

/** The Pet spot for playing with an item at a resolved center-relative placement. */
export function interactionSpotAt(placement: CenterPlacement): { x: number; y: number } {
  return { x: placement.x, y: placement.y - 8 };
}
