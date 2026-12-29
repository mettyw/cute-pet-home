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
  /**
   * A Pet was dropped on a room object that is not a play interaction (e.g. the
   * Wardrobe). Returns whether the drop was handled.
   */
  onDropOnObject?: (pet: PetState, itemId: string) => boolean;
  /** The Pet being dragged changed (drag started or ended). */
  onDragStateChange?: () => void;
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
  let highlightedItem: string | null = null;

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
    const pet = petById(state, wrap.dataset.pet ?? '');
    if (!pet || pet.stage !== 'grown') return;
    draggingPet = pet;
    event.preventDefault();
    handlers.onDragStateChange?.();
  }

  function finishPetDrag(target: EventTarget | null, clientX: number, clientY: number): void {
    const pet = draggingPet;
    if (!pet) return;
    const placedId = placedItemAtPoint(target, clientX, clientY);
    const dropPosition = petPositionAtPoint(clientX, clientY);
    dragPetTo(pet, dropPosition.x, dropPosition.y);

    draggingPet = null;
    handlers.onAutonomousTarget(pet, null);
    clearDragOverHighlights();
    handlers.onDragStateChange?.();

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
    if (!draggingPet) return;
    event.preventDefault();
    const position = petPositionAtPoint(event.clientX, event.clientY);
    dragPetTo(draggingPet, position.x, position.y);
    const pet = petElement(roomRoot, draggingPet);
    if (pet) {
      pet.style.left = `${draggingPet.position.x}%`;
      pet.style.top = `${draggingPet.position.y}%`;
    }
    const hovered = placedItemAtPoint(event.target, event.clientX, event.clientY);
    setDragOverHighlight(hovered);
  }

  function handlePetPointerUp(event: PointerEvent): void {
    if (!draggingPet) return;
    event.preventDefault();
    finishPetDrag(event.target, event.clientX, event.clientY);
  }

  function handlePetPointerCancel(event: PointerEvent): void {
    if (!draggingPet) return;
    finishPetDrag(event.target, event.clientX, event.clientY);
  }

  window.addEventListener('pointermove', handlePetPointerMove);
  window.addEventListener('pointerup', handlePetPointerUp);
  window.addEventListener('pointercancel', handlePetPointerCancel);

  roomRoot.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest<HTMLElement>('[data-testid="pet"]');
    if (wrap) {
      const pet = petById(state, wrap.dataset.pet ?? '');
      if (!pet || pet.stage !== 'grown') return;
      draggingPet = pet;
      event.dataTransfer?.setData('text/plain', 'pet');
      handlers.onDragStateChange?.();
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
  roomRoot.addEventListener('dragend', () => {
    if (!draggingPet) return;
    draggingPet = null;
    clearDragOverHighlights();
    handlers.onDragStateChange?.();
  });

  return {
    draggedPet: () => draggingPet,
    isDragging: () => draggingPet !== null,
  };
}
