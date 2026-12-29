import type { Config } from './types';

/** Horizontal layout unit: 1 cqw = 1% of the #room viewport width. */
export const ROOM_EDGE_MARGIN_CQW = 2;
/** The canvas is never narrower than one visible Room viewport. */
export const MIN_ROOM_WIDTH_CQW = 100;
const HALF_MIN_ROOM_WIDTH_CQW = MIN_ROOM_WIDTH_CQW / 2;
/** Mobile Grown Pet sprite width, used when no viewport size is supplied. */
export const DEFAULT_PET_SIZE_CQW = 27.5;
export const ROOM_MIN_Y = 70;
export const ROOM_MAX_Y = 92;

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

export interface ResolvedRoomItem {
  id: string;
  /** Signed horizontal offset from the hatch center in cqw. */
  x: number;
  /** Top-down position as a percentage of the Room height. */
  y: number;
  /** Rendered width in cqw at the current pet size. */
  widthCqw: number;
  /** CSS width expression for the rendered item. */
  widthCss: string;
  /** Horizontal center as a percentage of the dynamic Room canvas. */
  leftPercent: number;
  /** Whether this id resolves to a catalog entry, as opposed to a fallback decoration. */
  catalog: boolean;
}

export interface RoomLayout {
  petSizeCqw: number;
  /** Canvas left edge relative to the hatch center, in cqw. */
  left: number;
  /** Canvas right edge relative to the hatch center, in cqw. */
  right: number;
  /** Canvas width in cqw, also the `.room` layer width as a percentage of `#room`. */
  width: number;
  /** Hatch center as a percentage of the canvas width. */
  centerPercent: number;
  items: ResolvedRoomItem[];
  bounds: WalkBounds;
}

interface UnpositionedItem {
  id: string;
  x: number;
  y: number;
  widthCqw: number;
  widthCss: string;
  catalog: boolean;
}

function resolvePlacement(config: Config, id: string, petSizeCqw: number): UnpositionedItem | null {
  const catalogEntry = config.catalog.find((entry) => entry.id === id);
  if (catalogEntry) {
    const widthMultiplier = catalogEntry.width ?? 1;
    return {
      id,
      x: catalogEntry.position.x,
      y: catalogEntry.position.y,
      widthCqw: widthMultiplier * petSizeCqw,
      widthCss: `calc(${widthMultiplier} * var(--pet-size))`,
      catalog: true,
    };
  }
  const decoration = DECORATION_PLACEMENTS[id];
  if (!decoration) return null;
  return {
    id,
    x: decoration.x,
    y: decoration.y,
    widthCqw: decoration.widthCqw,
    widthCss: `${decoration.widthCqw}cqw`,
    catalog: false,
  };
}

/**
 * Resolves the dynamic, center-anchored Room canvas from the placed objects and
 * current Grown Pet sprite width. The hatch center is horizontal origin 0; the
 * canvas spans at least one viewport width and expands outward to fit every
 * placed object plus the edge margin.
 */
export function calculateRoomLayout(
  config: Config,
  placedFurniture: readonly string[],
  petSizeCqw: number,
): RoomLayout {
  const resolved = placedFurniture
    .map((id) => resolvePlacement(config, id, petSizeCqw))
    .filter((entry): entry is UnpositionedItem => entry !== null);

  let left = -HALF_MIN_ROOM_WIDTH_CQW;
  let right = HALF_MIN_ROOM_WIDTH_CQW;
  for (const item of resolved) {
    const half = item.widthCqw / 2;
    left = Math.min(left, item.x - half - ROOM_EDGE_MARGIN_CQW);
    right = Math.max(right, item.x + half + ROOM_EDGE_MARGIN_CQW);
  }

  const width = right - left;
  const centerPercent = ((0 - left) / width) * 100;
  return {
    petSizeCqw,
    left,
    right,
    width,
    centerPercent,
    items: resolved.map((item) => ({
      ...item,
      leftPercent: roomXToPercent(item.x, { left, width }),
    })),
    bounds: {
      minX: left + petSizeCqw / 2,
      maxX: right - petSizeCqw / 2,
      minY: ROOM_MIN_Y,
      maxY: ROOM_MAX_Y,
    },
  };
}

/** Converts a center-relative cqw x position to a percentage of the Room canvas width. */
export function roomXToPercent(x: number, layout: Pick<RoomLayout, 'left' | 'width'>): number {
  return ((x - layout.left) / layout.width) * 100;
}

/** Converts a canvas-width percentage to a center-relative cqw x position. */
export function percentToRoomX(
  percent: number,
  layout: Pick<RoomLayout, 'left' | 'width'>,
): number {
  return layout.left + (percent / 100) * layout.width;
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

/** The Pet spot for playing with an item at a center-relative placement. */
export function interactionSpotAt(placement: CenterPlacement): { x: number; y: number } {
  return { x: placement.x, y: placement.y - 8 };
}
