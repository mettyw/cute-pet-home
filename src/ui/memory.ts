import { dismissWrongPair, flipCard } from '../engine/minigame';
import type { EngineState } from '../engine/types';
import { getToyName, translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';

export function renderMemoryGame(
  root: HTMLElement,
  state: EngineState,
  onCardFlip: () => void,
  onWrongPairDismissed: () => void,
  onLeave: () => void,
  language: Language,
): void {
  const round = state.minigame;
  if (!round || round.kind !== 'memory') return;

  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, 'memoryTitle'),
    leaveTestId: 'leave-minigame',
    onLeave,
  });

  const grid = document.createElement('div');
  grid.className = 'memory-grid';
  grid.dataset.testid = 'memory-grid';

  round.cards.forEach((toy, index) => {
    const card = document.createElement('button');
    card.className = 'memory-card';
    card.dataset.testid = `card-${index}`;
    card.dataset.toy = toy;
    const isUp =
      round.matched.includes(index) || round.flipped.includes(index);
    card.dataset.face = isUp ? 'up' : 'down';
    if (round.wrongPair?.includes(index)) card.dataset.state = 'wrong';
    if (round.matched.includes(index)) card.dataset.state = 'matched';

    const img = document.createElement('img');
    img.draggable = false;
    img.src = `assets/toys/${toy}.svg`;
    img.alt = isUp ? getToyName(language, toy) : translate(language, 'faceDownCard');
    card.appendChild(img);

    card.addEventListener('click', () => {
      if (round.wrongPair) {
        dismissWrongPair(state);
        onWrongPairDismissed();
        return;
      }
      flipCard(state, index);
      onCardFlip();
    });

    grid.appendChild(card);
  });

  content.appendChild(grid);
}
