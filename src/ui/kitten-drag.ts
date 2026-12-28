import { dragPetTo, petWanderTarget, startPetInteraction } from '../engine/pet';
import { recordInteraction } from '../engine/prompts';
import type { Config, EngineState } from '../engine/types';

export interface KittenDragHandlers {
  getElapsed: () => number;
  onInteraction: (itemId: string) => void;
  onDrop: () => void;
  onWanderTarget: (target: { x: number; y: number } | null) => void;
  onAutonomousTarget: (target: string | null) => void;
}

export interface KittenDragController {
  isDragging: () => boolean;
}

// Handles dragging the grown kitten with pointer events (touch/mouse) and the
// HTML5 drag fallback, including the drag-over highlight on interactable items.
export function createKittenDragController(
  roomRoot: HTMLElement,
  state: EngineState,
  config: Config,
  handlers: KittenDragHandlers,
): KittenDragController {
  let draggingKitten = false;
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

  function kittenPositionAtPoint(clientX: number, clientY: number): { x: number; y: number } {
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

  function finishKittenDrag(target: Element | null, clientX: number, clientY: number): void {
    if (!draggingKitten) return;
    const placedId = placedItemAtPoint(target, clientX, clientY);
    const dropPosition = kittenPositionAtPoint(clientX, clientY);
    dragPetTo(state, dropPosition.x, dropPosition.y);

    draggingKitten = false;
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
    const wrap = target.closest('[data-testid="kitten"]');
    if (!wrap || state.stage !== 'grown') return;
    draggingKitten = true;
    event.preventDefault();
  });

  function handleKittenPointerMove(event: PointerEvent): void {
    if (!draggingKitten) return;
    event.preventDefault();
    const position = kittenPositionAtPoint(event.clientX, event.clientY);
    dragPetTo(state, position.x, position.y);
    const kitten = roomRoot.querySelector<HTMLElement>('[data-testid="kitten"]');
    if (kitten) {
      kitten.style.left = `${state.petPosition.x}%`;
      kitten.style.top = `${state.petPosition.y}%`;
    }
    const hovered = placedItemAtPoint(event.target as HTMLElement, event.clientX, event.clientY);
    setDragOverHighlight(hovered);
  }

  function handleKittenPointerUp(event: PointerEvent): void {
    if (!draggingKitten) return;
    event.preventDefault();
    finishKittenDrag(event.target as HTMLElement, event.clientX, event.clientY);
  }

  function handleKittenPointerCancel(event: PointerEvent): void {
    if (!draggingKitten) return;
    finishKittenDrag(event.target as HTMLElement, event.clientX, event.clientY);
  }

  window.addEventListener('pointermove', handleKittenPointerMove);
  window.addEventListener('pointerup', handleKittenPointerUp);
  window.addEventListener('pointercancel', handleKittenPointerCancel);

  roomRoot.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    const wrap = target.closest('[data-testid="kitten"]');
    if (wrap) {
      draggingKitten = true;
      event.dataTransfer?.setData('text/plain', 'kitten');
    }
  });
  roomRoot.addEventListener('dragover', (event) => {
    if (draggingKitten) event.preventDefault();
  });
  roomRoot.addEventListener('drop', (event) => {
    const target = event.target as HTMLElement;
    if (draggingKitten) {
      event.preventDefault();
      finishKittenDrag(target, event.clientX, event.clientY);
    }
  });

  return {
    isDragging: () => draggingKitten,
  };
}
