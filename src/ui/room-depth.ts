import {
  GROWTH_LAYER_SELECTOR,
  INTERACTABLE_ITEM_SELECTOR,
  PET_WRAP_SELECTOR,
  ROOM_LAYER_SELECTOR,
} from './room-contract';

/**
 * Floor-depth ordering for the Room.
 *
 * Grown Pets and placed catalog objects with an interaction share one vertical
 * depth order inside the panning `.room` layer. Each element's depth comes from
 * its rendered ground-contact line: the bottom of its center-anchored layout
 * box. Elements lower on the floor paint in front of elements farther back; on
 * an exact tie the Pet stays in front because Pets are appended after placed
 * objects in the Room DOM.
 */

// Ground-contact percentages are quantized so every participant gets a stable
// integer z-index while preserving their relative floor order.
const DEPTH_SCALE = 100;

// Growth-stage elements (egg, Hatchling, and their in-room prompt bubbles) sit
// in one uniform layer above all floor-depth participants without being
// depth-ordered themselves. A dragged Pet is lifted above that layer too.
const GROWTH_LAYER_OFFSET = 1;
const DRAGGED_PET_OFFSET = 2;

function groundContactZ(el: HTMLElement, roomHeight: number): number {
  // offsetTop/offsetHeight are layout values, so animations (walk bob, bounce,
  // ride, drag highlight wiggle) do not make the ground line flicker. Elements
  // use `top: y%` with `translate(-50%, -50%)`, so their rendered bottom edge is
  // half a rendered height below the anchor.
  const renderedBottom = el.offsetTop + el.offsetHeight / 2;
  const groundPercent = (renderedBottom / roomHeight) * 100;
  return Math.round(groundPercent * DEPTH_SCALE);
}

/**
 * Applies the shared floor-depth order to the current Room DOM. `draggedPetId`
 * is the Pet currently picked up and dragged by the player, if any.
 */
export function updateRoomDepth(roomRoot: HTMLElement, draggedPetId: string | null): void {
  const room = roomRoot.querySelector<HTMLElement>(ROOM_LAYER_SELECTOR);
  if (!room || room.clientHeight === 0) return;
  const roomHeight = room.clientHeight;

  let maxZ = 0;
  const objectZ = new Map<string, number>();
  // Interactable participation is set from the catalog `interaction` field in
  // renderRoom; non-interactable decorations keep their default low stacking.
  for (const el of room.querySelectorAll<HTMLElement>(INTERACTABLE_ITEM_SELECTOR)) {
    const z = groundContactZ(el, roomHeight);
    if (el.style.zIndex !== String(z)) el.style.zIndex = String(z);
    const itemId = el.dataset.itemId;
    if (itemId) objectZ.set(itemId, z);
    if (z > maxZ) maxZ = z;
  }

  const pets = [...room.querySelectorAll<HTMLElement>(PET_WRAP_SELECTOR)];
  const petZ = new Map<HTMLElement, number>();
  for (const el of pets) {
    let z = groundContactZ(el, roomHeight);
    // A Pet playing with an object stays above that object but still sorts at
    // its floor depth relative to other Pets and objects.
    const interactingWith = el.dataset.interaction;
    const playingWithZ = interactingWith ? objectZ.get(interactingWith) : undefined;
    if (playingWithZ !== undefined) z = Math.max(z, playingWithZ);
    petZ.set(el, z);
    if (z > maxZ) maxZ = z;
  }

  // Growth-stage elements share one layer and keep their relative DOM order.
  const growthZ = String(maxZ + GROWTH_LAYER_OFFSET);
  for (const el of room.querySelectorAll<HTMLElement>(GROWTH_LAYER_SELECTOR)) {
    if (el.style.zIndex !== growthZ) el.style.zIndex = growthZ;
  }

  const draggedZ = String(maxZ + DRAGGED_PET_OFFSET);
  for (const el of pets) {
    const z = el.dataset.petId === draggedPetId ? draggedZ : String(petZ.get(el)!);
    if (el.style.zIndex !== z) el.style.zIndex = z;
  }
}
