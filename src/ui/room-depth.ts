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

/**
 * Applies the shared floor-depth order to the current Room DOM. Called after
 * renders, while Pets move, and when the viewport or layout size changes.
 */
export function updateRoomDepth(roomRoot: HTMLElement): void {
  const room = roomRoot.querySelector<HTMLElement>('.room');
  if (!room || room.clientHeight === 0) return;
  const roomHeight = room.clientHeight;

  // Interactable participation is set from the catalog `interaction` field in
  // renderRoom; non-interactable decorations keep their default low stacking.
  for (const el of room.querySelectorAll<HTMLElement>('.furniture[data-interactable]')) {
    el.style.zIndex = String(groundContactZ(el, roomHeight));
  }
  for (const el of room.querySelectorAll<HTMLElement>('.pet-wrap')) {
    el.style.zIndex = String(groundContactZ(el, roomHeight));
  }
}
