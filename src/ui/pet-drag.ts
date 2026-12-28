import { dragPetTo, petWanderTarget, startPetInteraction } from '../engine/pet';
import { recordInteraction } from '../engine/prompts';
import type { Config, EngineState } from '../engine/types';

export interface PetDragHandlers {
  getElapsed: () => number;
  onInteraction: (itemId: string) => void;
  onDrop: () => void;
  onWanderTarget: (target: { x: number; y: number } | null) => void;
  onAutonomousTarget: (target: string | null) => void;
}

export interface PetDragController {
  isDragging: () => boolean;
}

// Handles dragging the grown pet with pointer events (touch/mouse) and the
// HTML5 drag fallback, including the drag-over highlight on interactable items.
export function createPetDragController(
  roomRoot: HTMLElement,
  state: EngineState,
  config: Config,
  handlers: PetDragHandlers,
): PetDragController {
  let draggingPet = false;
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

  function placedItemAtPoint(target: Element | null, clientX: number, clientY: number): string | null {
    const targetItem = target?.closest<HTMLElement>('[data-testid^="placed-"]');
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

  function finishPetDrag(target: Element | null, clientX: number, clientY: number): void {
    if (!draggingPet) return;
    const placedId = placedItemAtPoint(target, clientX, clientY);
    const dropPosition = petPositionAtPoint(clientX, clientY);
    dragPetTo(state, dropPosition.x, dropPosition.y);

    draggingPet = false;
    handlers.onAutonomousTarget(null);
    clearDragOverHighlights();

    if (placedId && startPetInteraction(state, config, placedId, handlers.getElapsed())) {
      recordInteraction(state, placedId);
      handlers.onInteraction(placedId);
      handlers.onWanderTarget(null);
    } else {
      handlers.onWanderTarget(petWanderTarget());
    }
    handlers.onDrop();
  }

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest('[data-testid="pet"]');
    if (!wrap || state.stage !== 'grown') return;
    draggingPet = true;
    event.preventDefault();
  });

  function handlePetPointerMove(event: PointerEvent): void {
    if (!draggingPet) return;
    event.preventDefault();
    const position = petPositionAtPoint(event.clientX, event.clientY);
    dragPetTo(state, position.x, position.y);
    const pet = roomRoot.querySelector<HTMLElement>('[data-testid="pet"]');
    if (pet) {
      pet.style.left = `${state.petPosition.x}%`;
      pet.style.top = `${state.petPosition.y}%`;
    }
    const hovered = placedItemAtPoint(event.target as HTMLElement, event.clientX, event.clientY);
    setDragOverHighlight(hovered);
  }

  function handlePetPointerUp(event: PointerEvent): void {
    if (!draggingPet) return;
    event.preventDefault();
    finishPetDrag(event.target as HTMLElement, event.clientX, event.clientY);
  }

  function handlePetPointerCancel(event: PointerEvent): void {
    if (!draggingPet) return;
    finishPetDrag(event.target as HTMLElement, event.clientX, event.clientY);
  }

  window.addEventListener('pointermove', handlePetPointerMove);
  window.addEventListener('pointerup', handlePetPointerUp);
  window.addEventListener('pointercancel', handlePetPointerCancel);

  roomRoot.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest('[data-testid="pet"]');
    if (wrap) {
      draggingPet = true;
      event.dataTransfer?.setData('text/plain', 'pet');
    }
  });
  roomRoot.addEventListener('dragover', (event) => {
    if (draggingPet) event.preventDefault();
  });
  roomRoot.addEventListener('drop', (event) => {
    const target = event.target as HTMLElement;
    if (draggingPet) {
      event.preventDefault();
      finishPetDrag(target, event.clientX, event.clientY);
    }
  });

  return {
    isDragging: () => draggingPet,
  };
}
