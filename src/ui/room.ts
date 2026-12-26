import type { EngineState } from '../engine/types';

const FURNITURE_POSITIONS: Record<string, { x: string; y: string; width: string }> = {
  window: { x: '70%', y: '12%', width: '18%' },
  bed: { x: '6%', y: '62%', width: '34%' },
  rug: { x: '30%', y: '82%', width: '40%' },
  toy: { x: '72%', y: '70%', width: '14%' },
};

export function renderRoom(root: HTMLElement, state: EngineState): void {
  root.innerHTML = '';

  const room = document.createElement('div');
  room.className = 'room';
  room.setAttribute('role', 'img');
  room.setAttribute('aria-label', 'The pet room');

  for (const item of state.placedFurniture) {
    const position = FURNITURE_POSITIONS[item];
    if (!position) continue;
    const el = document.createElement('img');
    el.src = `assets/items/${item}.svg`;
    el.alt = item;
    el.className = 'furniture';
    el.style.left = position.x;
    el.style.top = position.y;
    el.style.width = position.width;
    room.appendChild(el);
  }

  if (state.stage === 'egg') {
    const egg = document.createElement('img');
    egg.src = 'assets/egg.svg';
    egg.alt = 'Starter Egg';
    egg.className = 'egg';
    room.appendChild(egg);
  }

  root.appendChild(room);
}
