import {
  dragPetTo,
  isItemInUseByOtherPet,
  petById,
  petWanderTarget,
  startPetInteraction,
} from '../engine/pet';
import { recordInteraction } from '../engine/prompts';
import type { Config, EngineState, PetState } from '../engine/types';

export interface PetDragHandlers {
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
  for (const el of roomRoot.querySelectorAll<HTMLElement>('[data-testid="pet"]')) {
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

  function isInteractableItem(itemId: string): boolean {
    const item = config.catalog.find((entry) => entry.id === itemId);
    return Boolean(item && item.interaction);
  }

  function clearDragOverHighlights(): void {
    for (const el of roomRoot.querySelectorAll<HTMLElement>('[data-testid^="placed-"]')) {
      el.classList.remove('drag-over');
    }
    highlightedItem = null;
  }

  function setDragOverHighlight(itemId: string | null): void {
    if (itemId === highlightedItem) return;
    clearDragOverHighlights();
    if (!itemId || !isInteractableItem(itemId)) return;
    const el = roomRoot.querySelector<HTMLElement>(`[data-testid="placed-${itemId}"]`);
    if (el) {
      el.classList.add('drag-over');
      highlightedItem = itemId;
    }
  }

  function petPositionAtPoint(clientX: number, clientY: number): { x: number; y: number } {
    const room = roomRoot.querySelector<HTMLElement>('.room');
    if (!room) return { x: 50, y: 84 };
    const bounds = room.getBoundingClientRect();
    return {
      x: ((clientX - bounds.left) / bounds.width) * 100,
      y: ((clientY - bounds.top) / bounds.height) * 100,
    };
  }

  function placedItemAtPoint(target: EventTarget | null, clientX: number, clientY: number): string | null {
    const targetItem = target instanceof Element ? target.closest<HTMLElement>('[data-testid^="placed-"]') : null;
    if (targetItem) return targetItem.dataset.testid?.replace('placed-', '') ?? null;

    for (const item of roomRoot.querySelectorAll<HTMLElement>('[data-testid^="placed-"]')) {
      const bounds = item.getBoundingClientRect();
      if (
        clientX >= bounds.left &&
        clientX <= bounds.right &&
        clientY >= bounds.top &&
        clientY <= bounds.bottom
      ) {
        return item.dataset.testid?.replace('placed-', '') ?? null;
      }
    }

    const hit = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-testid^="placed-"]');
    return hit?.dataset.testid?.replace('placed-', '') ?? null;
  }

  function startDrag(event: PointerEvent, wrap: HTMLElement): void {
    if (draggingPet) return;
    const pet = petById(state, wrap.dataset.pet ?? '');
    if (!pet || pet.stage !== 'grown') return;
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
    startEdgeAutoscrollIfNeeded();
  }

  function updateDraggedPet(target: EventTarget | null): void {
    if (!draggingPet) return;
    const position = petPositionAtPoint(dragClientX, dragClientY);
    dragPetTo(draggingPet, position.x, position.y);
    const pet = petElement(roomRoot, draggingPet);
    if (pet) {
      pet.dataset.dragging = 'true';
      pet.style.left = `${draggingPet.position.x}%`;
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

  function finishPetDrag(target: EventTarget | null, clientX: number, clientY: number): void {
    const pet = draggingPet;
    if (!pet) return;
    stopEdgeAutoscroll();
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
    const draggedEl = petElement(roomRoot, pet);
    if (draggedEl) delete draggedEl.dataset.dragging;
    const placedId = placedItemAtPoint(target, clientX, clientY);
    const dropPosition = petPositionAtPoint(clientX, clientY);
    dragPetTo(pet, dropPosition.x, dropPosition.y);

    draggingPet = null;
    handlers.onAutonomousTarget(pet, null);
    clearDragOverHighlights();

    const handledAsObject = placedId
      ? (handlers.onDropOnObject?.(pet, placedId) ?? false)
      : false;
    if (
      placedId &&
      !handledAsObject &&
      startPetInteraction(state, pet, config, placedId, handlers.getElapsed())
    ) {
      recordInteraction(state, placedId);
      handlers.onInteraction(placedId);
      handlers.onWanderTarget(pet, null);
    } else {
      handlers.onWanderTarget(pet, petWanderTarget());
    }
    handlers.onDrop();
  }

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest<HTMLElement>('[data-testid="pet"]');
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
    if (!draggingPet) return;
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
    const wrap = target.closest<HTMLElement>('[data-testid="pet"]');
    if (wrap) {
      const pet = petById(state, wrap.dataset.pet ?? '');
      if (!pet || pet.stage !== 'grown') return;
      if (!draggingPet) {
        draggingPet = pet;
        activePointerId = null;
      }
      event.dataTransfer?.setData('text/plain', 'pet');
    }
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
