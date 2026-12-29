import {
  dragPetTo,
  isItemInUseByOtherPet,
  petById,
  petWanderTarget,
  startPetInteraction,
} from '../engine/pet';
import { recordInteraction } from '../engine/prompts';
import { roomXAtClientX, roomXToPercent, type RoomLayout } from '../engine/room-layout';
import type { Config, EngineState, PetState } from '../engine/types';
import { ITEM_ID_ATTR, PET_SELECTOR, PLACED_ITEM_SELECTOR, ROOM_LAYER_SELECTOR } from './room-contract';

export interface PetDragHandlers {
  /** The current dynamic Room layout, used to map pointer positions and re-render Pet left offsets. */
  getLayout: () => RoomLayout;
  getElapsed: () => number;
  onInteraction: (itemId: string) => void;
  onDrop: () => void;
  onWanderTarget: (pet: PetState, target: { x: number; y: number } | null) => void;
  onAutonomousTarget: (pet: PetState, target: string | null) => void;
  /** Pans the room horizontally by deltaX pixels; positive pans right. */
  panRoomBy: (deltaX: number) => void;
  /**
   * A Pet was dropped on a room object that is not a play interaction (e.g. the
   * Wardrobe). Returns whether the drop was handled.
   */
  onDropOnObject?: (pet: PetState, itemId: string) => boolean;
  /** The Pet being dragged changed (drag started or ended). */
  onDragStateChange?: () => void;
}

// Holding a dragged Pet within this distance of either edge of the room
// viewport scrolls the room at up to this speed (pixels per second).
const EDGE_AUTOSCROLL_ZONE_PX = 48;
const EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND = 600;
const EDGE_AUTOSCROLL_MAX_FRAME_SECONDS = 0.25;

function edgeAutoscrollVelocity(clientX: number, viewport: DOMRect): number {
  const zone = Math.min(EDGE_AUTOSCROLL_ZONE_PX, viewport.width / 2);
  const leftDistance = clientX - viewport.left;
  const rightDistance = viewport.right - clientX;
  if (leftDistance < zone) {
    const intensity = Math.min(Math.max(1 - leftDistance / zone, 0), 1);
    return -EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND * intensity;
  }
  if (rightDistance < zone) {
    const intensity = Math.min(Math.max(1 - rightDistance / zone, 0), 1);
    return EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND * intensity;
  }
  return 0;
}

export interface PetDragController {
  /** The Pet currently being dragged, if any. */
  draggedPet: () => PetState | null;
  isDragging: () => boolean;
}

/** Finds the Room element that renders a given Pet. */
export function petElement(roomRoot: HTMLElement, pet: PetState): HTMLElement | null {
  for (const el of roomRoot.querySelectorAll<HTMLElement>(PET_SELECTOR)) {
    if (el.dataset.pet === pet.id) return el;
  }
  return null;
}

// Handles dragging a grown pet with pointer events (touch/mouse) and the
// HTML5 drag fallback, including the drag-over highlight on interactable items.
export function createPetDragController(
  roomRoot: HTMLElement,
  state: EngineState,
  config: Config,
  handlers: PetDragHandlers,
): PetDragController {
  let draggingPet: PetState | null = null;
  let activePointerId: number | null = null;
  let highlightedItem: string | null = null;
  let dragClientX = 0;
  let dragClientY = 0;
  let autoScrollFrame: number | null = null;
  let autoScrollLastTime: number | null = null;
  let html5DragSource: Element | null = null;
  let html5DraggedPet: PetState | null = null;

  function isInteractableItem(itemId: string): boolean {
    const item = config.catalog.find((entry) => entry.id === itemId);
    return Boolean(item && item.interaction);
  }

  function clearDragOverHighlights(): void {
    for (const el of roomRoot.querySelectorAll<HTMLElement>(PLACED_ITEM_SELECTOR)) {
      el.classList.remove('drag-over');
    }
    highlightedItem = null;
  }

  function setDragOverHighlight(itemId: string | null): void {
    if (itemId === highlightedItem) return;
    clearDragOverHighlights();
    if (!itemId || !isInteractableItem(itemId)) return;
    const el = roomRoot.querySelector<HTMLElement>(`[${ITEM_ID_ATTR}="${itemId}"]`);
    if (el) {
      el.classList.add('drag-over');
      highlightedItem = itemId;
    }
  }

  function petPositionAtPoint(
    clientX: number,
    clientY: number,
    layout: RoomLayout = handlers.getLayout(),
  ): { x: number; y: number } {
    const room = roomRoot.querySelector<HTMLElement>(ROOM_LAYER_SELECTOR);
    if (!room) return { x: 0, y: 84 };
    const bounds = room.getBoundingClientRect();
    return {
      x: roomXAtClientX(clientX, bounds, layout),
      y: ((clientY - bounds.top) / bounds.height) * 100,
    };
  }

  /** Room canvas drag bounds: the full dynamic canvas width and Room-height percent. */
  function dragBounds(layout: RoomLayout): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } {
    return { minX: layout.left, maxX: layout.right, minY: 0, maxY: 100 };
  }

  function placedItemAtPoint(target: EventTarget | null, clientX: number, clientY: number): string | null {
    const targetItem = target instanceof Element ? target.closest<HTMLElement>(PLACED_ITEM_SELECTOR) : null;
    if (targetItem) return targetItem.dataset.itemId ?? null;

    for (const item of roomRoot.querySelectorAll<HTMLElement>(PLACED_ITEM_SELECTOR)) {
      const bounds = item.getBoundingClientRect();
      if (
        clientX >= bounds.left &&
        clientX <= bounds.right &&
        clientY >= bounds.top &&
        clientY <= bounds.bottom
      ) {
        return item.dataset.itemId ?? null;
      }
    }

    const hit = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>(PLACED_ITEM_SELECTOR);
    return hit?.dataset.itemId ?? null;
  }

  function startDrag(event: PointerEvent, wrap: HTMLElement): void {
    if (activePointerId !== null) return;
    const pet = petById(state, wrap.dataset.pet ?? '');
    if (!pet || pet.stage !== 'grown') return;
    detachHtml5DragEnd();
    draggingPet = pet;
    activePointerId = event.pointerId;
    dragClientX = event.clientX;
    dragClientY = event.clientY;
    if (event.isTrusted) {
      try {
        roomRoot.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic events and pointers that are no longer active cannot be captured.
      }
    }
    event.preventDefault();
    handlers.onDragStateChange?.();
    startEdgeAutoscrollIfNeeded();
  }

  function updateDraggedPet(target: EventTarget | null): void {
    if (!draggingPet) return;
    const layout = handlers.getLayout();
    const position = petPositionAtPoint(dragClientX, dragClientY, layout);
    dragPetTo(draggingPet, position.x, position.y, dragBounds(layout));
    const pet = petElement(roomRoot, draggingPet);
    if (pet) {
      pet.dataset.dragging = 'true';
      pet.style.left = `${roomXToPercent(draggingPet.position.x, layout)}%`;
      pet.style.top = `${draggingPet.position.y}%`;
    }
    const hovered = placedItemAtPoint(target, dragClientX, dragClientY);
    setDragOverHighlight(hovered);
  }

  function stopEdgeAutoscroll(): void {
    if (autoScrollFrame !== null) {
      cancelAnimationFrame(autoScrollFrame);
      autoScrollFrame = null;
    }
    autoScrollLastTime = null;
  }

  function stepEdgeAutoscroll(timestamp: number): void {
    autoScrollFrame = null;
    if (!draggingPet) {
      autoScrollLastTime = null;
      return;
    }
    const velocity = edgeAutoscrollVelocity(dragClientX, roomRoot.getBoundingClientRect());
    if (velocity === 0) {
      autoScrollLastTime = null;
      return;
    }
    const elapsedSeconds = autoScrollLastTime === null
      ? 0
      : Math.min(
          Math.max((timestamp - autoScrollLastTime) / 1000, 0),
          EDGE_AUTOSCROLL_MAX_FRAME_SECONDS,
        );
    autoScrollLastTime = timestamp;
    if (elapsedSeconds > 0) {
      handlers.panRoomBy(velocity * elapsedSeconds);
      updateDraggedPet(null);
    }
    autoScrollFrame = requestAnimationFrame(stepEdgeAutoscroll);
  }

  function startEdgeAutoscrollIfNeeded(): void {
    if (autoScrollFrame !== null || !draggingPet) return;
    if (edgeAutoscrollVelocity(dragClientX, roomRoot.getBoundingClientRect()) === 0) return;
    autoScrollLastTime = null;
    autoScrollFrame = requestAnimationFrame(stepEdgeAutoscroll);
  }

  function detachHtml5DragEnd(): void {
    if (html5DragSource) {
      html5DragSource.removeEventListener('dragend', handleHtml5DragEnd);
      html5DragSource = null;
    }
    html5DraggedPet = null;
  }

  function releaseActivePointer(): void {
    const pointerId = activePointerId;
    activePointerId = null;
    if (pointerId !== null) {
      try {
        if (roomRoot.hasPointerCapture(pointerId)) {
          roomRoot.releasePointerCapture(pointerId);
        }
      } catch {
        // The pointer may already be gone (e.g. blur or pointercancel).
      }
    }
  }

  function clearDragState(pet: PetState): void {
    stopEdgeAutoscroll();
    releaseActivePointer();
    const draggedEl = petElement(roomRoot, pet);
    if (draggedEl) delete draggedEl.dataset.dragging;
    draggingPet = null;
    detachHtml5DragEnd();
    handlers.onAutonomousTarget(pet, null);
    clearDragOverHighlights();
    handlers.onDragStateChange?.();
  }

  function handleHtml5DragEnd(): void {
    const pet = draggingPet;
    // Ignore a stale dragend from an earlier HTML5 drag if another Pet is now
    // being dragged, e.g. by pointer.
    if (!pet || pet !== html5DraggedPet) {
      detachHtml5DragEnd();
      return;
    }
    clearDragState(pet);
  }

  function finishPetDrag(target: EventTarget | null, clientX: number, clientY: number): void {
    const pet = draggingPet;
    if (!pet) return;
    const layout = handlers.getLayout();
    const placedId = placedItemAtPoint(target, clientX, clientY);
    const dropPosition = petPositionAtPoint(clientX, clientY, layout);
    dragPetTo(pet, dropPosition.x, dropPosition.y, dragBounds(layout));

    clearDragState(pet);

    const handledAsObject = placedId
      ? (handlers.onDropOnObject?.(pet, placedId) ?? false)
      : false;
    if (
      placedId &&
      !handledAsObject &&
      startPetInteraction(state, pet, config, placedId, handlers.getElapsed(), true, layout)
    ) {
      recordInteraction(state, placedId);
      handlers.onInteraction(placedId);
      handlers.onWanderTarget(pet, null);
    } else {
      handlers.onWanderTarget(pet, petWanderTarget(layout.bounds));
    }
    handlers.onDrop();
  }

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest<HTMLElement>(PET_SELECTOR);
    if (wrap) startDrag(event, wrap);
  });

  function handlePetPointerMove(event: PointerEvent): void {
    if (!draggingPet || event.pointerId !== activePointerId) return;
    event.preventDefault();
    dragClientX = event.clientX;
    dragClientY = event.clientY;
    updateDraggedPet(event.target);
    startEdgeAutoscrollIfNeeded();
  }

  function handlePetPointerUp(event: PointerEvent): void {
    if (!draggingPet || event.pointerId !== activePointerId) return;
    event.preventDefault();
    finishPetDrag(event.target, event.clientX, event.clientY);
  }

  function handlePetPointerCancel(event: PointerEvent): void {
    if (!draggingPet || event.pointerId !== activePointerId) return;
    finishPetDrag(null, dragClientX, dragClientY);
  }

  function cancelActiveDrag(): void {
    if (!draggingPet || activePointerId === null) return;
    finishPetDrag(null, dragClientX, dragClientY);
  }

  window.addEventListener('pointermove', handlePetPointerMove);
  window.addEventListener('pointerup', handlePetPointerUp);
  window.addEventListener('pointercancel', handlePetPointerCancel);
  window.addEventListener('blur', cancelActiveDrag);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelActiveDrag();
  });

  roomRoot.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest<HTMLElement>(PET_SELECTOR);
    if (!wrap || activePointerId !== null) return;
    const pet = petById(state, wrap.dataset.pet ?? '');
    if (!pet || pet.stage !== 'grown') return;
    detachHtml5DragEnd();
    // Native dragend fires on the drag source even after a Room re-render has
    // detached it, so listen on the source itself instead of relying on the
    // event bubbling to roomRoot.
    html5DragSource = event.target instanceof Element ? event.target : wrap;
    html5DraggedPet = pet;
    html5DragSource.addEventListener('dragend', handleHtml5DragEnd);
    draggingPet = pet;
    activePointerId = null;
    event.dataTransfer?.setData('text/plain', 'pet');
    handlers.onDragStateChange?.();
  });
  roomRoot.addEventListener('dragover', (event) => {
    if (draggingPet) event.preventDefault();
  });
  roomRoot.addEventListener('drop', (event) => {
    if (draggingPet) {
      event.preventDefault();
      finishPetDrag(event.target, event.clientX, event.clientY);
    }
  });

  return {
    draggedPet: () => draggingPet,
    isDragging: () => draggingPet !== null,
  };
}
