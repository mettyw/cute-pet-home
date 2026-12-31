import { catalogItem, isPetPlayRoomItem } from './catalog';
import {
  DEFAULT_WALK_BOUNDS,
  interactionSpotAt,
  MIN_ROOM_WIDTH_CQW,
  ROOM_MAX_Y,
  ROOM_MIN_Y,
  VIEWPORT_WIDTH_CQW,
  type HiddenZone,
  type ItemBottomBorder,
  type RoomLayout,
  type WalkBounds,
} from './room-layout';
import type {
  Coat,
  CoatSection,
  Config,
  EngineState,
  PetDefinition,
  PetState,
  SavedPet,
} from './types';

// Default walkable floor bounds for a one-viewport canvas centered on the hatch
// center. Live bounds derive from the current dynamic Room layout: the canvas
// horizontal extent inset by the Pet's half-width, and the floor artwork's
// vertical region (the floor starts below y=62.33% of room height).
export const ROOM_MIN_X = DEFAULT_WALK_BOUNDS.minX;
export const ROOM_MAX_X = DEFAULT_WALK_BOUNDS.maxX;
export { ROOM_MAX_Y, ROOM_MIN_Y };

/** The Pet that hatches from the free Starter Egg: a random configured Pet. */
export function pickStartingPet(config: Config): PetDefinition {
  return config.pets.list[Math.floor(Math.random() * config.pets.list.length)];
}

/** The first configured Pet, used when a saved Pet id is missing or unknown. */
export function fallbackPet(config: Config): PetDefinition {
  return config.pets.list[0];
}

export function resolvePet(config: Config, definitionId: string): PetDefinition {
  return config.pets.list.find((pet) => pet.id === definitionId) ?? fallbackPet(config);
}

/** The Pet Definition a Pet belongs to. */
export function petDefinition(config: Config, pet: PetState): PetDefinition {
  return resolvePet(config, pet.definitionId);
}

const PET_ID_PATTERN = /^pet-(\d+)$/;

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function formatPetId(counter: number): string {
  return `pet-${counter}`;
}

/** A structurally valid Pet ID: a non-empty string without whitespace. */
export function isValidPetId(value: unknown): value is string {
  return typeof value === 'string' && /^\S+$/.test(value);
}

/** The numeric counter encoded in a generated Pet ID, if it has that form. */
export function petIdCounterValue(petId: unknown): number | null {
  if (typeof petId !== 'string') return null;
  const match = PET_ID_PATTERN.exec(petId);
  if (!match) return null;
  const value = Number(match[1]);
  return isPositiveSafeInteger(value) ? value : null;
}

/** Allocates the next unique Pet ID and advances the state's counter. */
export function allocatePetId(state: Pick<EngineState, 'pets' | 'nextPetId'>): string {
  let counter = isPositiveSafeInteger(state.nextPetId) ? state.nextPetId : 1;
  let id = formatPetId(counter);
  while (state.pets.some((pet) => pet.id === id)) {
    counter += 1;
    id = formatPetId(counter);
  }
  state.nextPetId = counter + 1;
  return id;
}

export interface RepairedPetIds {
  ids: string[];
  nextPetId: number;
}

/**
 * Repairs saved Pet IDs when restoring: valid unique IDs are kept in order,
 * while missing, empty, malformed, or duplicate IDs get fresh IDs. The
 * returned counter is at least the saved counter and above every kept ID.
 */
export function repairSavedPetIds(
  savedPets: readonly SavedPet[],
  savedCounter: unknown,
): RepairedPetIds {
  const assignedIds: (string | null)[] = new Array(savedPets.length).fill(null);
  const usedIds = new Set<string>();
  let maxCounter = 0;
  for (let index = 0; index < savedPets.length; index++) {
    const candidate = (savedPets[index] as { id?: unknown } | null)?.id;
    if (!isValidPetId(candidate) || usedIds.has(candidate)) continue;
    assignedIds[index] = candidate;
    usedIds.add(candidate);
    const counter = petIdCounterValue(candidate);
    if (counter !== null && counter > maxCounter) maxCounter = counter;
  }
  let nextPetId = Math.max(
    isPositiveSafeInteger(savedCounter) ? savedCounter : 1,
    maxCounter + 1,
  );
  const ids = assignedIds.map((assigned) => {
    if (assigned !== null) return assigned;
    let counter = nextPetId;
    let id = formatPetId(counter);
    while (usedIds.has(id)) {
      counter += 1;
      id = formatPetId(counter);
    }
    usedIds.add(id);
    nextPetId = counter + 1;
    return id;
  });
  return { ids, nextPetId };
}

const DEFAULT_PATTERN = 'plain';

export const COAT_SECTIONS: readonly CoatSection[] = ['fur', 'belly', 'markings'];

function isCoatSection(value: unknown): value is CoatSection {
  return typeof value === 'string' && (COAT_SECTIONS as readonly string[]).includes(value);
}

/**
 * Draws a Coat uniformly and independently from the Pet Definition's allowed
 * lists; every section starts on the drawn base palette.
 */
export function drawCoat(definition: PetDefinition): Coat {
  const palette = definition.palettes[Math.floor(Math.random() * definition.palettes.length)];
  return {
    palette,
    pattern: definition.patterns[Math.floor(Math.random() * definition.patterns.length)],
    fur: palette,
    belly: palette,
    markings: palette,
  };
}

/**
 * Resolves a saved Coat against the allowed palette and pattern IDs: the base
 * palette falls back to the first allowed palette, the pattern to `plain`, and
 * each missing, malformed, or unknown section choice to the resolved base
 * palette. Never draws randomly. Shared by engine restore and the UI renderer
 * so both apply the same rule.
 */
export function resolveCoatParts(
  saved: unknown,
  palettes: readonly string[],
  patterns: readonly string[],
  defaultPalette?: string,
): Coat {
  const paletteIds = Array.isArray(palettes) ? palettes : [];
  const patternIds = Array.isArray(patterns) ? patterns : [];
  const coat = (typeof saved === 'object' && saved !== null ? saved : {}) as {
    palette?: unknown;
    pattern?: unknown;
    fur?: unknown;
    belly?: unknown;
    markings?: unknown;
  };
  const palette =
    typeof coat.palette === 'string' && paletteIds.includes(coat.palette)
      ? coat.palette
      : (defaultPalette ?? paletteIds[0] ?? '');
  const section = (value: unknown): string =>
    typeof value === 'string' && paletteIds.includes(value) ? value : palette;
  return {
    palette,
    pattern:
      typeof coat.pattern === 'string' && patternIds.includes(coat.pattern)
        ? coat.pattern
        : DEFAULT_PATTERN,
    fur: section(coat.fur),
    belly: section(coat.belly),
    markings: section(coat.markings),
  };
}

/** Restores a saved Coat against the Pet Definition's allowed lists. */
export function resolveCoat(definition: PetDefinition, saved: unknown): Coat {
  return resolveCoatParts(saved, definition.palettes, definition.patterns);
}

/**
 * Sets one Coat Section of one Pet to an allowed palette of its Pet Definition.
 * Free, repeatable, and independent of any mirror ownership state; choosing the
 * current palette is a valid no-op. Rejects unknown Pets, sections, or palettes
 * without changing state.
 */
export function setCoatSection(
  state: EngineState,
  config: Config,
  petId: string,
  section: CoatSection,
  palette: string,
): boolean {
  const pet = state.pets.find((entry) => entry.id === petId);
  if (!pet || !isCoatSection(section)) return false;
  const definition = petDefinition(config, pet);
  if (!definition.palettes.includes(palette)) return false;
  pet.coat[section] = palette;
  return true;
}

/** Every Grown Pet, in the order the Pets were acquired. */
export function grownPets(state: EngineState): PetState[] {
  return state.pets.filter((pet) => pet.stage === 'grown');
}

/** The Pet with the given id, if it exists in the game. */
export function petById(state: EngineState, petId: string): PetState | undefined {
  return state.pets.find((pet) => pet.id === petId);
}

/** The Pet that is still an egg or a Hatchling; at most one Pet grows up at a time. */
export function growingPet(state: EngineState): PetState | undefined {
  return state.pets.find((pet) => pet.stage !== 'grown');
}

export function pickDefaultName(config: Config, pet: PetState): string {
  const names = petDefinition(config, pet).defaultNames;
  return names[Math.floor(Math.random() * names.length)];
}

export const PET_NAME_MAX_LENGTH = 16;

/**
 * Normalises a Pet Name to the stored form: lowercase letters a–z only, with
 * umlauts spelled out and at most 16 letters long.
 */
export function normalizePetName(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z]/g, '')
    .slice(0, PET_NAME_MAX_LENGTH);
}

/** Renders a stored Pet Name with its first letter capitalised. */
export function displayPetName(name: string): string {
  return name ? name[0].toUpperCase() + name.slice(1) : '';
}

/**
 * Resolves a saved name to the stored form. Empty stays empty (unnamed egg or
 * Hatchling); a non-empty name that normalises to nothing falls back to the
 * definition's first default name in lowercase.
 */
export function resolvePetName(config: Config, definitionId: string, savedName: unknown): string {
  if (typeof savedName !== 'string' || savedName === '') return '';
  const normalized = normalizePetName(savedName);
  if (normalized) return normalized;
  return normalizePetName(resolvePet(config, definitionId).defaultNames[0] ?? '');
}

/** Gives a nameless Pet its configured default name, stored in normalised lowercase form. */
export function ensureDefaultName(config: Config, pet: PetState): void {
  if (!pet.name) pet.name = normalizePetName(pickDefaultName(config, pet));
}

export function setPetPosition(
  pet: PetState,
  x: number,
  y: number,
  bounds: WalkBounds = DEFAULT_WALK_BOUNDS,
): void {
  pet.position = {
    x: Math.min(Math.max(x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(y, bounds.minY), bounds.maxY),
  };
}

/** Horizontal extent of the default one-viewport Room canvas in center-relative cqw. */
const DEFAULT_DRAG_BOUNDS = {
  minX: -MIN_ROOM_WIDTH_CQW / 2,
  maxX: MIN_ROOM_WIDTH_CQW / 2,
  minY: 0,
  maxY: 100,
};

// Dragging is a direct player action: the pet goes where it is dropped, even
// outside the walkable floor (e.g. onto the sofa), but is clamped to the Room
// canvas bounds so dropping the pointer outside the viewport cannot store an
// off-room position. The floor bounds apply again as soon as the pet starts
// wandering (movePetToward clamps).
export function dragPetTo(
  pet: PetState,
  x: number,
  y: number,
  bounds: WalkBounds = DEFAULT_DRAG_BOUNDS,
): void {
  pet.position = {
    x: Math.min(Math.max(x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(y, bounds.minY), bounds.maxY),
  };
}

/** Maximum random draws before the deterministic visible-target fallback. */
const WANDER_TARGET_MAX_ATTEMPTS = 32;

/**
 * Whether a Pet centered at (x, y) is completely inside one of the layout's
 * hidden zones: its whole rendered sprite box lies inside a placed interactable
 * object's footprint and its ground line is farther back than the object's.
 */
export function isInHiddenZone(
  x: number,
  y: number,
  hiddenZones: readonly HiddenZone[],
): boolean {
  return hiddenZones.some(
    (zone) =>
      x >= zone.left &&
      x <= zone.right &&
      y >= zone.topPercent &&
      y < zone.bottomPercent,
  );
}

/** Whether a Pet at the given Room position is completely hidden behind an item. */
export function isPetHidden(
  layout: Pick<RoomLayout, 'hiddenZones'>,
  position: { x: number; y: number },
): boolean {
  return isInHiddenZone(position.x, position.y, layout.hiddenZones);
}

function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function uniqueSorted(values: readonly number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

function axisWanderCandidates(
  min: number,
  max: number,
  edges: readonly number[],
): number[] {
  const points = uniqueSorted([
    min,
    max,
    ...edges.map((edge) => clampValue(edge, min, max)),
  ]);
  const midpoints: number[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    if (points[index + 1] > points[index]) {
      midpoints.push((points[index] + points[index + 1]) / 2);
    }
  }
  return [...midpoints, ...points];
}

/**
 * Deterministic visible target used after bounded random rejection: scans the
 * cells formed by the walkable bounds and hidden-zone edges, so an oversized
 * item covering most (or all across one axis) of the floor still recovers a
 * valid visible point when one exists.
 */
function firstVisibleWanderPoint(
  bounds: WalkBounds,
  hiddenZones: readonly HiddenZone[],
  accept?: (x: number, y: number) => boolean,
): { x: number; y: number } | undefined {
  const xs = axisWanderCandidates(
    bounds.minX,
    bounds.maxX,
    hiddenZones.flatMap((zone) => [zone.left, zone.right]),
  );
  const ys = axisWanderCandidates(
    bounds.minY,
    bounds.maxY,
    hiddenZones.flatMap((zone) => [zone.topPercent, zone.bottomPercent]),
  );
  for (const y of ys) {
    for (const x of xs) {
      if (isInHiddenZone(x, y, hiddenZones)) continue;
      if (accept && !accept(x, y)) continue;
      return { x, y };
    }
  }
  if (accept) return undefined;
  // Every point of the floor is covered by hidden zones: return a bounded
  // in-bounds point so callers still receive a target and never loop.
  return {
    x: (bounds.minX + bounds.maxX) / 2,
    y: (bounds.minY + bounds.maxY) / 2,
  };
}

export interface WanderTargetOptions {
  /** Current Pet position used for reachability checks and the visible fallback. */
  from?: { x: number; y: number };
  /** Shared layout with borders and zones used for the route check. */
  layout?: Pick<
    RoomLayout,
    'itemBottomBorders' | 'hiddenZones' | 'petGroundOffsetPercent'
  >;
  /** Also reject random draws without a visible route, not just the fallback. */
  requireReachableRandom?: boolean;
}

function hasVisibleWanderRoute(
  from: { x: number; y: number },
  target: { x: number; y: number },
  bounds: WalkBounds,
  layout: NonNullable<WanderTargetOptions['layout']>,
): boolean {
  const offset = layout.petGroundOffsetPercent;
  const planningFrom = clampGroundPoint(
    { x: from.x, groundY: from.y + offset },
    bounds,
    offset,
  );
  const goal = clampGroundPoint(
    { x: target.x, groundY: target.y + offset },
    bounds,
    offset,
  );
  return (
    detourAroundObstacles(
      planningFrom,
      goal,
      layout.itemBottomBorders,
      layout.hiddenZones,
      bounds,
      offset,
    ) !== null
  );
}

export function petWanderTarget(
  bounds: WalkBounds = DEFAULT_WALK_BOUNDS,
  hiddenZones: readonly HiddenZone[] = [],
  options?: WanderTargetOptions,
): { x: number; y: number } {
  const rangeX = bounds.maxX - bounds.minX;
  const rangeY = bounds.maxY - bounds.minY;
  const from = options?.from;
  const layout = options?.layout;
  const requireRoute = Boolean(from && layout);
  if (hiddenZones.length === 0 && !requireRoute) {
    return {
      x: bounds.minX + Math.random() * rangeX,
      y: bounds.minY + Math.random() * rangeY,
    };
  }
  const hasRoute = (x: number, y: number): boolean => {
    if (!requireRoute || !from || !layout) return true;
    return hasVisibleWanderRoute(from, { x, y }, bounds, layout);
  };
  const randomAcceptable = (x: number, y: number): boolean => {
    if (isInHiddenZone(x, y, hiddenZones)) return false;
    if (!options?.requireReachableRandom) return true;
    return hasRoute(x, y);
  };
  const fallbackAcceptable = (x: number, y: number): boolean =>
    !isInHiddenZone(x, y, hiddenZones) && hasRoute(x, y);
  for (let attempt = 0; attempt < WANDER_TARGET_MAX_ATTEMPTS; attempt++) {
    const x = bounds.minX + Math.random() * rangeX;
    const y = bounds.minY + Math.random() * rangeY;
    if (randomAcceptable(x, y)) return { x, y };
  }
  return (
    firstVisibleWanderPoint(bounds, hiddenZones, fallbackAcceptable) ??
    firstVisibleWanderPoint(bounds, hiddenZones)!
  );
}

export function effectiveWanderSpeed(config: Config, pointerOver: boolean): number {
  return pointerOver
    ? config.pet.wanderSpeed * config.pet.pointerOverSpeedFactor
    : config.pet.wanderSpeed;
}

/** Distance within which a Pet has arrived at a wander, approach, or call target. */
export const CALL_ARRIVAL_DISTANCE_CQW = 1;

/** Gap between the viewport edge and an auto-moved Pet's sprite edge, in cqw. */
export const CALL_EDGE_MARGIN_CQW = 1;

export interface PetCallPlan {
  /** Where a wholly out-of-view Pet is auto-moved before walking, else null. */
  position: { x: number; y: number } | null;
  target: { x: number; y: number };
}

/**
 * Plans a Pet Call in center-relative cqw: maps the visible viewport span from
 * the layout left edge and current pan, then targets the span's horizontal
 * centre at a random floor height within the walkable floor bounds. Draws one
 * random height per call (same style as petWanderTarget) and uses it for both
 * the out-of-view auto-move start position and the call target, clamped into
 * the walkable floor bounds. A Pet whose whole rendered sprite box lies outside
 * the span is auto-moved to just outside the nearer viewport edge (half a Pet
 * width plus the edge margin), clamped into the walkable floor bounds.
 */
export function planPetCall(
  pet: Pick<PetState, 'position'>,
  layout: RoomLayout,
  panPx: number,
  viewportWidthPx: number,
  petSizeCqw: number,
): PetCallPlan {
  const panCqw =
    viewportWidthPx > 0 ? (panPx / viewportWidthPx) * VIEWPORT_WIDTH_CQW : 0;
  const viewportLeft = layout.left + panCqw;
  const viewportRight = viewportLeft + VIEWPORT_WIDTH_CQW;
  const bounds = layout.bounds;
  const y = Math.min(
    Math.max(bounds.minY + Math.random() * (bounds.maxY - bounds.minY), bounds.minY),
    bounds.maxY,
  );
  const halfWidth = petSizeCqw / 2;
  let position: { x: number; y: number } | null = null;
  if (pet.position.x + halfWidth <= viewportLeft) {
    position = {
      x: Math.min(
        Math.max(viewportLeft - halfWidth - CALL_EDGE_MARGIN_CQW, bounds.minX),
        bounds.maxX,
      ),
      y,
    };
  } else if (pet.position.x - halfWidth >= viewportRight) {
    position = {
      x: Math.min(
        Math.max(viewportRight + halfWidth + CALL_EDGE_MARGIN_CQW, bounds.minX),
        bounds.maxX,
      ),
      y,
    };
  }
  return {
    position,
    target: {
      x: Math.min(
        Math.max(viewportLeft + VIEWPORT_WIDTH_CQW / 2, bounds.minX),
        bounds.maxX,
      ),
      y,
    },
  };
}

const BORDER_DETOUR_CLEARANCE_CQW = 0.05;
// Keeps a blocked Pet strictly on its current side of a bottom border, with
// enough clearance that integer-pixel depth rounding cannot put the item on
// top of a Pet stopped just in front of its border (or Pet on top when behind).
const BORDER_SIDE_EPSILON_PERCENT = 0.25;

interface GroundPoint {
  x: number;
  groundY: number;
}

function segmentCrossesBorder(
  from: GroundPoint,
  to: GroundPoint,
  border: ItemBottomBorder,
): boolean {
  const fromSide = from.groundY - border.bottomPercent;
  const toSide = to.groundY - border.bottomPercent;
  if (fromSide === 0) return false;
  if (fromSide > 0 && toSide > 0) return false;
  if (fromSide < 0 && toSide < 0) return false;
  if (toSide === 0) return to.x >= border.left && to.x <= border.right;
  const t = fromSide / (fromSide - toSide);
  const crossingX = from.x + (to.x - from.x) * t;
  return crossingX >= border.left && crossingX <= border.right;
}

function stepTowardGround(
  from: GroundPoint,
  to: GroundPoint,
  maxStep: number,
): GroundPoint {
  const dx = to.x - from.x;
  const dg = to.groundY - from.groundY;
  const distance = Math.hypot(dx, dg);
  if (distance === 0) return from;
  const step = Math.min(distance, maxStep);
  return {
    x: from.x + (dx / distance) * step,
    groundY: from.groundY + (dg / distance) * step,
  };
}

function clampGroundPoint(point: GroundPoint, bounds: WalkBounds, offset: number): GroundPoint {
  return {
    x: Math.min(Math.max(point.x, bounds.minX), bounds.maxX),
    groundY: Math.min(
      Math.max(point.groundY, bounds.minY + offset),
      bounds.maxY + offset,
    ),
  };
}

function clampAgainstBorders(
  from: GroundPoint,
  to: GroundPoint,
  borders: readonly ItemBottomBorder[],
): GroundPoint {
  let point = to;
  for (let pass = 0; pass <= borders.length; pass++) {
    let adjusted = false;
    for (const border of borders) {
      const fromSide = from.groundY - border.bottomPercent;
      if (segmentCrossesBorder(from, point, border)) {
        const side = fromSide >= 0 ? 1 : -1;
        point = {
          x: point.x,
          groundY: border.bottomPercent + side * BORDER_SIDE_EPSILON_PERCENT,
        };
        adjusted = true;
        continue;
      }
      if (fromSide === 0) continue;
      const toSide = point.groundY - border.bottomPercent;
      if (toSide === 0 || fromSide > 0 !== toSide > 0) continue;
      if (point.x < border.left || point.x > border.right) continue;
      const side = fromSide > 0 ? 1 : -1;
      const clearance = (point.groundY - border.bottomPercent) * side;
      if (clearance < BORDER_SIDE_EPSILON_PERCENT) {
        point = {
          x: point.x,
          groundY: border.bottomPercent + side * BORDER_SIDE_EPSILON_PERCENT,
        };
        adjusted = true;
      }
    }
    if (!adjusted) break;
  }
  return point;
}

function detourAroundBorders(
  start: GroundPoint,
  goal: GroundPoint,
  borders: readonly ItemBottomBorder[],
  bounds: WalkBounds,
): GroundPoint {
  if (!borders.some((border) => segmentCrossesBorder(start, goal, border))) {
    return goal;
  }

  const nodes: GroundPoint[] = [start, goal];
  for (const border of borders) {
    for (const x of [
      border.left - BORDER_DETOUR_CLEARANCE_CQW,
      border.right + BORDER_DETOUR_CLEARANCE_CQW,
    ]) {
      const corner = { x, groundY: border.bottomPercent };
      if (x < bounds.minX || x > bounds.maxX) continue;
      if (nodes.some((node) => node.x === corner.x && node.groundY === corner.groundY)) {
        continue;
      }
      if (
        borders.some(
          (other) =>
            corner.groundY === other.bottomPercent &&
            corner.x >= other.left &&
            corner.x <= other.right,
        )
      ) {
        continue;
      }
      nodes.push(corner);
    }
  }

  const distances = new Array<number>(nodes.length).fill(Number.POSITIVE_INFINITY);
  const previous = new Array<number>(nodes.length).fill(-1);
  const visited = new Array<boolean>(nodes.length).fill(false);
  distances[0] = 0;

  for (let pass = 0; pass < nodes.length; pass++) {
    let current = -1;
    for (let index = 0; index < nodes.length; index++) {
      if (visited[index] || distances[index] === Number.POSITIVE_INFINITY) continue;
      if (current === -1 || distances[index] < distances[current]) current = index;
    }
    if (current === -1) break;
    if (current === 1) break;
    visited[current] = true;
    for (let next = 0; next < nodes.length; next++) {
      if (visited[next] || next === current) continue;
      if (
        borders.some((border) => segmentCrossesBorder(nodes[current], nodes[next], border))
      ) {
        continue;
      }
      const cost = Math.hypot(
        nodes[next].x - nodes[current].x,
        nodes[next].groundY - nodes[current].groundY,
      );
      if (distances[current] + cost < distances[next]) {
        distances[next] = distances[current] + cost;
        previous[next] = current;
      }
    }
  }

  if (previous[1] === -1) return goal;
  let waypoint = 1;
  while (previous[waypoint] !== 0 && previous[waypoint] !== -1) {
    waypoint = previous[waypoint];
  }
  return nodes[waypoint];
}

interface GroundRect {
  left: number;
  right: number;
  /** Top edge in ground coordinates (inclusive hidden). */
  top: number;
  /** Bottom edge in ground coordinates (exclusive hidden: tie paints in front). */
  bottom: number;
}

const HIDDEN_ZONE_CLEARANCE_X_CQW = 2;
// Detour corners keep extra room so the Pet's CSS position easing cannot round
// the corner through the hidden zone boundary on any viewport aspect.
const HIDDEN_ZONE_CLEARANCE_Y_MIN_PERCENT = 0.75;
// Edges keep a safety margin from the zone boundary (both inflated in cqw x and
// in half-Pet-height-relative y) so greedy re-planning cannot graze the zone
// and let the rendered easing slip inside it.
const HIDDEN_ZONE_EDGE_MARGIN_X_CQW = 1.5;
const HIDDEN_ZONE_EDGE_MARGIN_Y_OFFSET_FACTOR = 0.25;

function hiddenZoneGroundRect(zone: HiddenZone, offset: number): GroundRect {
  return {
    left: zone.left,
    right: zone.right,
    top: zone.topPercent + offset,
    bottom: zone.bottomPercent + offset,
  };
}

function pointInHiddenGroundZone(point: GroundPoint, rect: GroundRect): boolean {
  return (
    point.x >= rect.left &&
    point.x <= rect.right &&
    point.groundY >= rect.top &&
    point.groundY < rect.bottom
  );
}

/** Liang-Barsky segment/axis-aligned-rectangle intersection test. */
function segmentIntersectsGroundRect(
  from: GroundPoint,
  to: GroundPoint,
  rect: GroundRect,
): boolean {
  const bottom = rect.bottom - 1e-9;
  if (rect.right < rect.left || bottom < rect.top) return false;
  const dx = to.x - from.x;
  const dy = to.groundY - from.groundY;
  let tMin = 0;
  let tMax = 1;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) return q >= 0;
    const ratio = q / p;
    if (p < 0) {
      if (ratio > tMax) return false;
      if (ratio > tMin) tMin = ratio;
    } else {
      if (ratio < tMin) return false;
      if (ratio < tMax) tMax = ratio;
    }
    return true;
  };
  return (
    clip(-dx, from.x - rect.left) &&
    clip(dx, rect.right - from.x) &&
    clip(-dy, from.groundY - rect.top) &&
    clip(dy, bottom - from.groundY)
  );
}

function segmentBlockedByHiddenZones(
  from: GroundPoint,
  to: GroundPoint,
  hiddenZones: readonly HiddenZone[],
  offset: number,
): boolean {
  const marginY = offset * HIDDEN_ZONE_EDGE_MARGIN_Y_OFFSET_FACTOR;
  for (const zone of hiddenZones) {
    const rect = hiddenZoneGroundRect(zone, offset);
    const inflated: GroundRect = {
      left: rect.left - HIDDEN_ZONE_EDGE_MARGIN_X_CQW,
      right: rect.right + HIDDEN_ZONE_EDGE_MARGIN_X_CQW,
      top: rect.top - marginY,
      bottom: rect.bottom + marginY,
    };
    const fromInside = pointInHiddenGroundZone(from, rect);
    if (fromInside) {
      // A hidden start may exit its zone (the zone is convex, so the straight
      // segment leaves once and never re-enters), but may not stay inside it.
      if (!pointInHiddenGroundZone(to, rect)) continue;
      return true;
    }
    if (pointInHiddenGroundZone(to, rect)) return true;
    if (!segmentIntersectsGroundRect(from, to, inflated)) continue;
    // Never cut through the actual hidden zone; the safety margin only allows
    // a visible endpoint inside the margin (for example a narrow strip beside
    // an oversized object) to be approached or left directly.
    if (segmentIntersectsGroundRect(from, to, rect)) return true;
    const fromInMargin = pointInHiddenGroundZone(from, inflated);
    const toInMargin = pointInHiddenGroundZone(to, inflated);
    if (fromInMargin || toInMargin) continue;
    return true;
  }
  return false;
}

function clampAgainstHiddenZones(
  from: GroundPoint,
  to: GroundPoint,
  hiddenZones: readonly HiddenZone[],
  offset: number,
): GroundPoint {
  let point = to;
  for (const zone of hiddenZones) {
    const rect = hiddenZoneGroundRect(zone, offset);
    // A Pet already inside a hidden zone is allowed to walk out of it.
    if (pointInHiddenGroundZone(from, rect)) continue;
    if (!pointInHiddenGroundZone(point, rect)) continue;
    const hiddenAt = (t: number): boolean =>
      pointInHiddenGroundZone(
        {
          x: from.x + (point.x - from.x) * t,
          groundY: from.groundY + (point.groundY - from.groundY) * t,
        },
        rect,
      );
    let low = 0;
    let high = 1;
    for (let pass = 0; pass < 24; pass++) {
      const mid = (low + high) / 2;
      if (hiddenAt(mid)) high = mid;
      else low = mid;
    }
    point = {
      x: from.x + (point.x - from.x) * low,
      groundY: from.groundY + (point.groundY - from.groundY) * low,
    };
  }
  return point;
}

/**
 * Visibility-graph detour around both bottom-border barriers and hidden zones.
 * Returns the next waypoint, or null when no visible route reaches the goal.
 * With no zones it keeps the existing barrier-only routing.
 */
function detourAroundObstacles(
  start: GroundPoint,
  goal: GroundPoint,
  borders: readonly ItemBottomBorder[],
  hiddenZones: readonly HiddenZone[],
  bounds: WalkBounds,
  offset: number,
): GroundPoint | null {
  if (
    !borders.some((border) => segmentCrossesBorder(start, goal, border)) &&
    !segmentBlockedByHiddenZones(start, goal, hiddenZones, offset)
  ) {
    return goal;
  }

  const nodes: GroundPoint[] = [start, goal];
  const minGroundY = bounds.minY + offset;
  const maxGroundY = bounds.maxY + offset;
  const addNode = (point: GroundPoint, requireVerticalBounds = true): void => {
    if (point.x < bounds.minX || point.x > bounds.maxX) return;
    if (
      requireVerticalBounds &&
      (point.groundY < minGroundY || point.groundY > maxGroundY)
    ) {
      return;
    }
    if (
      nodes.some(
        (node) =>
          Math.abs(node.x - point.x) < 1e-9 &&
          Math.abs(node.groundY - point.groundY) < 1e-9,
      )
    ) {
      return;
    }
    if (
      hiddenZones.some((zone) =>
        pointInHiddenGroundZone(point, hiddenZoneGroundRect(zone, offset)),
      )
    ) {
      return;
    }
    nodes.push(point);
  };

  for (const border of borders) {
    for (const x of [
      border.left - BORDER_DETOUR_CLEARANCE_CQW,
      border.right + BORDER_DETOUR_CLEARANCE_CQW,
    ]) {
      if (x < bounds.minX || x > bounds.maxX) continue;
      if (
        borders.some(
          (other) =>
            border.bottomPercent === other.bottomPercent &&
            x >= other.left &&
            x <= other.right,
        )
      ) {
        continue;
      }
      addNode({ x, groundY: border.bottomPercent });
    }
  }

  const clearanceY = Math.max(HIDDEN_ZONE_CLEARANCE_Y_MIN_PERCENT, offset * 0.5);
  for (const zone of hiddenZones) {
    const rect = hiddenZoneGroundRect(zone, offset);
    const y = Math.max(minGroundY, rect.top - clearanceY);
    for (const x of [
      rect.left - HIDDEN_ZONE_CLEARANCE_X_CQW,
      rect.right + HIDDEN_ZONE_CLEARANCE_X_CQW,
    ]) {
      addNode({ x, groundY: y });
    }
  }

  const distances = new Array<number>(nodes.length).fill(Number.POSITIVE_INFINITY);
  const previous = new Array<number>(nodes.length).fill(-1);
  const visited = new Array<boolean>(nodes.length).fill(false);
  distances[0] = 0;

  for (let pass = 0; pass < nodes.length; pass++) {
    let current = -1;
    for (let index = 0; index < nodes.length; index++) {
      if (visited[index] || distances[index] === Number.POSITIVE_INFINITY) continue;
      if (current === -1 || distances[index] < distances[current]) current = index;
    }
    if (current === -1) break;
    if (current === 1) break;
    visited[current] = true;
    for (let next = 0; next < nodes.length; next++) {
      if (visited[next] || next === current) continue;
      if (
        borders.some((border) =>
          segmentCrossesBorder(nodes[current], nodes[next], border),
        )
      ) {
        continue;
      }
      if (
        segmentBlockedByHiddenZones(
          nodes[current],
          nodes[next],
          hiddenZones,
          offset,
        )
      ) {
        continue;
      }
      const cost = Math.hypot(
        nodes[next].x - nodes[current].x,
        nodes[next].groundY - nodes[current].groundY,
      );
      if (distances[current] + cost < distances[next]) {
        distances[next] = distances[current] + cost;
        previous[next] = current;
      }
    }
  }

  if (previous[1] === -1) return null;
  let waypoint = 1;
  while (previous[waypoint] !== 0 && previous[waypoint] !== -1) {
    waypoint = previous[waypoint];
  }
  return nodes[waypoint];
}

export interface PetMoveOptions {
  /**
   * Route around completely-hidden zones (used for random wandering), keeping
   * the Pet in visible floor space. Pet Call and autonomous approach leave this
   * off so their existing direct movement is unchanged.
   */
  avoidHiddenZones?: boolean;
}

export function movePetToward(
  pet: PetState,
  target: { x: number; y: number },
  seconds: number,
  speed: number,
  bounds: WalkBounds = DEFAULT_WALK_BOUNDS,
  layout?: RoomLayout,
  options?: PetMoveOptions,
): boolean {
  const offset = layout?.petGroundOffsetPercent ?? 0;
  const borders = layout?.itemBottomBorders ?? [];
  const hiddenZones = options?.avoidHiddenZones ? (layout?.hiddenZones ?? []) : [];
  const from: GroundPoint = { x: pet.position.x, groundY: pet.position.y + offset };
  const rawGoal: GroundPoint = { x: target.x, groundY: target.y + offset };
  if (rawGoal.x === from.x && rawGoal.groundY === from.groundY) return false;

  const goal =
    borders.length > 0 || hiddenZones.length > 0
      ? clampGroundPoint(rawGoal, bounds, offset)
      : rawGoal;
  // A Pet outside the walkable floor (e.g. at an interaction spot above the
  // floor) re-enters at the bounds first, so hidden-zone avoidance plans from
  // that clamped floor position rather than through off-floor space.
  const planningFrom =
    hiddenZones.length > 0 ? clampGroundPoint(from, bounds, offset) : from;
  const waypoint =
    hiddenZones.length > 0
      ? (detourAroundObstacles(planningFrom, goal, borders, hiddenZones, bounds, offset) ??
        detourAroundBorders(planningFrom, goal, borders, bounds))
      : detourAroundBorders(planningFrom, goal, borders, bounds);
  const rawStep = clampGroundPoint(
    stepTowardGround(planningFrom, waypoint, speed * seconds),
    bounds,
    offset,
  );
  const borderStep = clampAgainstBorders(planningFrom, rawStep, borders);
  const safeStep =
    hiddenZones.length > 0
      ? clampAgainstHiddenZones(planningFrom, borderStep, hiddenZones, offset)
      : borderStep;
  const nextX = safeStep.x;
  // Clamp to the walkable floor area so the pet never wanders onto the wall,
  // including when recovering from a stale save with an out-of-bounds position.
  const nextY = safeStep.groundY - offset;
  const moved = nextX !== pet.position.x || nextY !== pet.position.y;
  pet.position = { x: nextX, y: nextY };
  return moved;
}

export function petReaction(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  pet.reactionUntil = nowSeconds + config.pet.reactionSeconds;
  showVeryHappy(pet, config, nowSeconds);
}

export function showVeryHappy(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  // A pet with an active desire stays neutral until the desire is satisfied.
  if (pet.desire) return;
  pet.expression = 'very-happy';
  pet.expressionUntil = nowSeconds + config.pet.veryHappySeconds;
}

export function showSuperHappy(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  // A pet with an active desire stays neutral until the desire is satisfied.
  if (pet.desire) return;
  pet.expression = 'super-happy';
  pet.expressionUntil = nowSeconds + config.pet.superHappySeconds;
}

function itemDesireCandidates(state: EngineState, config: Config): string[] {
  return state.placedFurniture.filter((id) => {
    if (!state.ownedItems.includes(id)) return false;
    return isPetPlayRoomItem(catalogItem(config, id));
  });
}

export function updatePetDesire(
  state: EngineState,
  pet: PetState,
  config: Config,
  nowSeconds: number,
): void {
  if (pet.stage !== 'grown') return;
  if (pet.desire) {
    if (nowSeconds >= pet.desireUntil) {
      pet.desire = null;
      pet.desireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    }
    return;
  }
  if (nowSeconds < pet.desireNextAt) return;
  // No new desire while the pet is already busy interacting with an item.
  if (pet.interaction) return;
  const candidates = itemDesireCandidates(state, config);
  const roll = Math.random();
  if (roll < config.pet.snackCravingChance) {
    pet.desire = { kind: 'snack' };
    pet.desireUntil = nowSeconds + config.pet.snackCravingSeconds;
  } else if (
    candidates.length > 0 &&
    roll < config.pet.snackCravingChance + config.pet.itemDesireChance
  ) {
    const itemId = candidates[Math.floor(Math.random() * candidates.length)];
    pet.desire = { kind: 'item', itemId };
    pet.desireUntil = nowSeconds + config.pet.itemDesireSeconds;
  } else {
    pet.desireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    return;
  }
  // A pet with a desire is always neutral until the desire is satisfied.
  pet.expression = 'neutral';
  pet.expressionUntil = 0;
}

export function feedSnack(
  state: EngineState,
  pet: PetState,
  config: Config,
  nowSeconds: number,
): boolean {
  if (pet.stage !== 'grown') return false;
  if (state.cookies <= 0) return false;
  state.cookies -= 1;
  pet.eating = true;
  pet.eatingUntil = nowSeconds + config.pet.eatingSeconds;
  if (pet.desire?.kind === 'snack') {
    // A craving satisfied: the pet is super happy.
    pet.desire = null;
    pet.desireUntil = 0;
    pet.desireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    showSuperHappy(pet, config, nowSeconds);
    showHearts(pet, config, nowSeconds);
    return true;
  }
  // A snack without a craving is still eaten, but only makes the pet happy —
  // unless another desire is active, in which case the pet stays neutral.
  if (!pet.desire) {
    pet.expression = 'happy';
    pet.expressionUntil = nowSeconds + config.pet.veryHappySeconds;
  }
  return true;
}

/**
 * Feeds a Snack without choosing a Pet (tapping the snack box): the Grown Pet
 * that craves a Snack eats it, or otherwise the first Grown Pet.
 */
export function feedSnackFromBox(
  state: EngineState,
  config: Config,
  nowSeconds: number,
): boolean {
  const grown = grownPets(state);
  const fed = grown.find((pet) => pet.desire?.kind === 'snack') ?? grown[0];
  return fed ? feedSnack(state, fed, config, nowSeconds) : false;
}

export function satisfyItemDesire(
  pet: PetState,
  config: Config,
  itemId: string,
  nowSeconds: number,
): boolean {
  if (pet.stage !== 'grown') return false;
  if (pet.desire?.kind !== 'item' || pet.desire.itemId !== itemId) return false;
  pet.desire = null;
  pet.desireUntil = 0;
  pet.desireNextAt = nowSeconds + config.pet.itemDesireCooldownSeconds;
  showSuperHappy(pet, config, nowSeconds);
  showHearts(pet, config, nowSeconds);
  return true;
}

export function showHearts(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  pet.hearts = true;
  pet.heartsUntil = nowSeconds + config.pet.heartsSeconds;
}

export function updatePetExpression(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  if (pet.expression === 'very-happy' || pet.expression === 'super-happy') {
    if (nowSeconds < pet.expressionUntil) return;
    pet.expression = 'neutral';
    pet.expressionUntil = 0;
    pet.expressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
    return;
  }
  if (nowSeconds < pet.expressionNextChangeAt) return;
  if (pet.desire) {
    pet.expression = 'neutral';
    pet.expressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
    return;
  }
  pet.expression = Math.random() < config.pet.happyChance ? 'happy' : 'neutral';
  pet.expressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
}

export function endPetEatingIfDue(pet: PetState, nowSeconds: number): boolean {
  if (pet.eating && nowSeconds >= pet.eatingUntil) {
    pet.eating = false;
    return true;
  }
  return false;
}

export function endPetHeartsIfDue(pet: PetState, nowSeconds: number): boolean {
  if (pet.hearts && nowSeconds >= pet.heartsUntil) {
    pet.hearts = false;
    return true;
  }
  return false;
}

export function isPetReacting(pet: PetState, nowSeconds: number): boolean {
  return pet.stage === 'grown' && nowSeconds < pet.reactionUntil;
}

export function setPetName(pet: PetState, name: string): void {
  const normalized = normalizePetName(name);
  if (normalized.length > 0) {
    pet.name = normalized;
  }
}

function interactionSpot(
  config: Config,
  itemId: string,
  layout?: RoomLayout,
): { x: number; y: number } | null {
  const item = catalogItem(config, itemId);
  if (!item || !isPetPlayRoomItem(item)) return null;
  const resolved = layout?.interactionSpots[itemId];
  if (resolved) return resolved;
  return interactionSpotAt(item.position);
}

// Where a pet can actually walk to on the floor before playing with an
// item: the interaction spot clamped into the walkable bounds (the sofa spot
// sits above the floor, so the pet approaches from the floor and then
// snaps onto the item when the interaction starts).
export function interactionApproachSpot(
  config: Config,
  itemId: string,
  bounds: WalkBounds = DEFAULT_WALK_BOUNDS,
  layout?: RoomLayout,
): { x: number; y: number } | null {
  const spot = interactionSpot(config, itemId, layout);
  if (!spot) return null;
  return {
    x: Math.min(Math.max(spot.x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(spot.y, bounds.minY), bounds.maxY),
  };
}

/** Whether a Pet other than the given one is playing with the room item. */
export function isItemInUseByOtherPet(
  state: EngineState,
  pet: PetState,
  itemId: string,
): boolean {
  return state.pets.some((other) => other !== pet && other.interaction?.item === itemId);
}

export function startPetInteraction(
  state: EngineState,
  pet: PetState,
  config: Config,
  itemId: string,
  nowSeconds: number,
  byPlayer = true,
  layout?: RoomLayout,
): boolean {
  if (pet.stage !== 'grown') return false;
  if (!state.ownedItems.includes(itemId)) return false;
  if (!state.placedFurniture.includes(itemId)) return false;
  const spot = interactionSpot(config, itemId, layout);
  if (!spot) return false;
  pet.position = spot;
  pet.interaction = { item: itemId, until: nowSeconds + config.pet.interactionSeconds };
  // Only a player-driven interaction fulfils a desire (and shows hearts);
  // the pet's own autonomous play never does.
  if (byPlayer && satisfyItemDesire(pet, config, itemId, nowSeconds)) {
    return true;
  }
  showVeryHappy(pet, config, nowSeconds);
  return true;
}

function autonomousInteractionCandidates(state: EngineState, pet: PetState, config: Config): string[] {
  return state.placedFurniture.filter((id) => {
    if (!state.ownedItems.includes(id)) return false;
    // Pets never crowd onto an item another Pet is playing with.
    return isPetPlayRoomItem(catalogItem(config, id)) &&
      !isItemInUseByOtherPet(state, pet, id);
  });
}

export function pickAutonomousInteraction(
  state: EngineState,
  pet: PetState,
  config: Config,
): string | null {
  if (pet.stage !== 'grown') return null;
  if (pet.interaction) return null;
  const candidates = autonomousInteractionCandidates(state, pet, config);
  if (candidates.length === 0) return null;
  if (Math.random() >= config.pet.autonomousInteractionChance) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function isPetInteracting(pet: PetState, nowSeconds: number): boolean {
  return pet.interaction !== null && nowSeconds < pet.interaction.until;
}

export function endPetInteractionIfDue(pet: PetState, nowSeconds: number): boolean {
  if (pet.interaction && nowSeconds >= pet.interaction.until) {
    pet.interaction = null;
    return true;
  }
  return false;
}

/** Ends an active Room Item interaction immediately without satisfying a Desire. */
export function cancelPetInteraction(pet: PetState): void {
  pet.interaction = null;
}
