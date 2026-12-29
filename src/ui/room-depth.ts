/**
 * Floor-depth ordering for the Room.
 *
 * Grown Pets and placed catalog objects with an interaction share one vertical
 * depth order inside the panning `.room` layer. Each element's depth comes from
 * its rendered ground-contact line: the bottom of its center-anchored layout
 * box. Elements lower on the floor paint in front of elements farther back; on
 * an exact tie the Pet stays in front because Pets are appended after placed
 * furniture in the Room DOM.
 */

// Ground-contact percentages are quantized so every participant gets a stable
// integer z-index while preserving their relative floor order.
const DEPTH_SCALE = 100;

function groundContactZ(el: HTMLElement, roomHeight: number): number {
  // offsetTop/offsetHeight are layout values, so animations (walk bob, bounce,
  // ride, drag highlight wiggle) do not make the ground line flicker. Elements
  // use `top: y%` with `translate(-50%, -50%)`, so their rendered bottom edge is
  // half a rendered height below the anchor.
  const renderedBottom = el.offsetTop + el.offsetHeight / 2;
  const groundPercent = (renderedBottom / roomHeight) * 100;
  return Math.round(groundPercent * DEPTH_SCALE);
}

export interface RoomDepthOptions {
  /** Id of the Pet currently picked up and dragged by the player, if any. */
  draggedPetId?: string | null;
}

// Image-load refreshes have no drag context, so each Room root remembers the
// latest dragged Pet reported by its owner.
const draggedPetByRoot = new WeakMap<HTMLElement, string | null>();

/**
 * Applies the shared floor-depth order to the current Room DOM. Called after
 * renders, while Pets move, and when the viewport or layout size changes.
 */
export function updateRoomDepth(roomRoot: HTMLElement, options?: RoomDepthOptions): void {
  if (options && 'draggedPetId' in options) {
    draggedPetByRoot.set(roomRoot, options.draggedPetId ?? null);
  }
  const draggedPetId = draggedPetByRoot.get(roomRoot) ?? null;

  const room = roomRoot.querySelector<HTMLElement>('.room');
  if (!room || room.clientHeight === 0) return;
  const roomHeight = room.clientHeight;

  let maxZ = 0;
  const objectZ = new Map<string, number>();
  // Interactable participation is set from the catalog `interaction` field in
  // renderRoom; non-interactable decorations keep their default low stacking.
  for (const el of room.querySelectorAll<HTMLElement>('.furniture[data-interactable]')) {
    const z = groundContactZ(el, roomHeight);
    el.style.zIndex = String(z);
    const itemId = el.dataset.testid?.replace('placed-', '');
    if (itemId) objectZ.set(itemId, z);
    if (z > maxZ) maxZ = z;
  }

  const pets = [...room.querySelectorAll<HTMLElement>('.pet-wrap')];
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
  for (const el of pets) {
    const z = el.dataset.pet === draggedPetId ? maxZ + 1 : petZ.get(el)!;
    el.style.zIndex = String(z);
  }
}
