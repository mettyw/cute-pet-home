import type { Config, EngineState } from '../engine/types';
import { isPromptComplete } from '../engine/prompts';
import { getItemName, translate, type Language } from '../i18n';

const FURNITURE_POSITIONS: Record<string, { x: string; y: string; width: string }> = {
  window: { x: '70%', y: '12%', width: '18%' },
  bed: { x: '22%', y: '60%', width: '32%' },
  rug: { x: '30%', y: '82%', width: '40%' },
  toy: { x: '72%', y: '70%', width: '14%' },
};

const EGG_CRACK_STAGES = 4;

export function renderRoom(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  onRemoveItem: (id: string) => void,
  onRenamePet: () => void,
  onLanguageChange: (language: Language) => void,
  language: Language,
): void {
  root.innerHTML = '';

  const room = document.createElement('div');
  room.className = 'room';
  room.setAttribute('role', 'img');
  room.setAttribute('aria-label', translate(language, 'petRoom'));

  for (const item of state.placedFurniture) {
    const catalogEntry = config.catalog.find((entry) => entry.id === item);
    const position = catalogEntry
      ? { x: `${catalogEntry.position.x}%`, y: `${catalogEntry.position.y}%`, width: '30%' }
      : FURNITURE_POSITIONS[item];
    if (!position) continue;
    const el = document.createElement('img');
    el.src = `assets/items/${item}.svg`;
    el.alt = getItemName(language, item);
    el.className = 'furniture';
    el.style.left = position.x;
    el.style.top = position.y;
    el.style.width = position.width;
    if (catalogEntry) {
      el.dataset.testid = `placed-${item}`;
      el.addEventListener('click', () => onRemoveItem(item));
    }
    room.appendChild(el);
  }

  if (state.stage === 'egg') {
    const egg = document.createElement('img');
    egg.src = 'assets/egg.svg';
    egg.alt = translate(language, 'starterEgg');
    egg.className = 'egg';
    egg.dataset.testid = 'egg';
    const crackStage = Math.min(
      Math.floor((state.eggTapsDone / state.eggTapTarget) * EGG_CRACK_STAGES),
      EGG_CRACK_STAGES,
    );
    if (crackStage > 0) egg.dataset.cracks = String(crackStage);
    room.appendChild(egg);
  }

  if (state.stage === 'hatchling') {
    const hatchling = document.createElement('img');
    hatchling.src = 'assets/hatchling.svg';
    hatchling.alt = translate(language, 'hatchling');
    hatchling.className = 'hatchling';
    hatchling.dataset.testid = 'hatchling';
    room.appendChild(hatchling);

    if (state.babyPromptDue) {
      const bubble = document.createElement('div');
      bubble.className = 'prompt-bubble';
      bubble.dataset.testid = 'bottle-prompt';
      const bottleIcon = document.createElement('img');
      bottleIcon.src = 'assets/bottle.svg';
      bottleIcon.alt = translate(language, 'wantsBottle');
      bubble.appendChild(bottleIcon);
      room.appendChild(bubble);
    }

    const bottle = document.createElement('img');
    bottle.src = 'assets/bottle.svg';
    bottle.alt = translate(language, 'bottle');
    bottle.className = 'bottle';
    bottle.dataset.testid = 'bottle';
    bottle.draggable = true;
    room.appendChild(bottle);
  }

  if (state.stage === 'grown') {
    const kitten = document.createElement('div');
    kitten.className = 'kitten-wrap';
    kitten.dataset.testid = 'kitten';

    const body = document.createElement('img');
    body.src = 'assets/kitten.svg';
    body.alt = state.petName || translate(language, 'kitten');
    body.className = 'kitten';
    kitten.appendChild(body);

    for (const outfitId of state.equippedOutfits) {
      const overlay = document.createElement('img');
      overlay.src = `assets/outfits/${outfitId}.svg`;
      overlay.alt = getItemName(language, outfitId);
      overlay.className = `kitten-overlay kitten-overlay-${outfitId}`;
      kitten.appendChild(overlay);
    }

    kitten.style.left = `${state.petPosition.x}%`;
    kitten.style.top = `${state.petPosition.y}%`;
    if (state.petReactionUntil > 0) kitten.dataset.reacting = 'true';
    if (state.petInteraction) {
      kitten.dataset.interaction = state.petInteraction.item;
      const item = config.catalog.find((entry) => entry.id === state.petInteraction!.item);
      if (item) {
        kitten.style.left = `${item.position.x}%`;
        kitten.style.top = `${item.position.y - 8}%`;
      }
    }
    room.appendChild(kitten);

    if (!state.petName) {
      const nameButton = document.createElement('button');
      nameButton.className = 'name-button';
      nameButton.textContent = translate(language, 'nameKitten');
      nameButton.dataset.testid = 'name-kitten';
      nameButton.addEventListener('click', onRenamePet);
      room.appendChild(nameButton);
    } else {
      const nameLabel = document.createElement('button');
      nameLabel.className = 'pet-name';
      nameLabel.dataset.testid = 'pet-name';
      // The name is editable at any time: tapping it renames the pet.
      nameLabel.title = translate(language, 'renameKitten');
      nameLabel.addEventListener('click', onRenamePet);
      nameLabel.textContent = state.petName;
      room.appendChild(nameLabel);
    }

    const cards = document.createElement('div');
    cards.className = 'prompt-cards';
    for (const prompt of config.roomPrompts) {
      const done = state.completedPrompts.includes(prompt.id);
      const card = document.createElement('div');
      card.className = `prompt-card${done ? ' done' : ''}`;
      card.dataset.testid = done ? `prompt-card-${prompt.id}-done` : `prompt-card-${prompt.id}`;

      const picture = document.createElement('span');
      if (prompt.requiresOwned.length > 0) {
        const img = document.createElement('img');
        img.src = `assets/items/${prompt.requiresOwned[0]}.svg`;
        img.alt = getItemName(language, prompt.requiresOwned[0]);
        picture.appendChild(img);
      } else {
        picture.textContent = '🎯';
      }
      card.appendChild(picture);

      const description = document.createElement('span');
      description.textContent = prompt.id === 'try-trampoline'
        ? translate(language, 'promptTryTrampoline')
        : prompt.id === 'cozy-corner'
          ? translate(language, 'promptCozyCorner')
          : translate(language, 'promptGeneric');
      card.appendChild(description);

      if (done) {
        const badge = document.createElement('span');
        badge.className = 'prompt-done-badge';
        badge.textContent = '✓';
        card.appendChild(badge);
      }

      cards.appendChild(card);
    }
    room.appendChild(cards);
  }

  const minigameButton = document.createElement('button');
  minigameButton.className = 'minigame-button';
  minigameButton.textContent = `🎮 ${translate(language, 'play')}`;
  minigameButton.dataset.testid = 'open-minigame';
  room.appendChild(minigameButton);

  const huntButton = document.createElement('button');
  huntButton.className = 'minigame-button hunt-button';
  huntButton.textContent = `🔍 ${translate(language, 'seek')}`;
  huntButton.dataset.testid = 'open-toy-hunt';
  room.appendChild(huntButton);

  const shopButton = document.createElement('button');
  shopButton.className = 'minigame-button shop-button';
  shopButton.textContent = `🛍️ ${translate(language, 'shop')}`;
  shopButton.dataset.testid = 'open-catalog';
  room.appendChild(shopButton);

  if (state.stage === 'grown') {
    const closetButton = document.createElement('button');
    closetButton.className = 'minigame-button closet-button';
    closetButton.textContent = `👗 ${translate(language, 'closet')}`;
    closetButton.dataset.testid = 'open-closet';
    room.appendChild(closetButton);
  }

  const languageSelector = document.createElement('label');
  languageSelector.className = 'language-selector';
  languageSelector.dataset.testid = 'language-selector';
  languageSelector.textContent = `${translate(language, 'languageLabel')}: `;

  const languageSelect = document.createElement('select');
  languageSelect.dataset.testid = 'language-select';
  for (const [value, key] of [
    ['de', 'languageGerman'],
    ['en', 'languageEnglish'],
  ] as const) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = translate(language, key);
    option.selected = language === value;
    languageSelect.appendChild(option);
  }
  languageSelect.addEventListener('change', () => {
    onLanguageChange(languageSelect.value === 'en' ? 'en' : 'de');
  });
  languageSelector.appendChild(languageSelect);
  room.appendChild(languageSelector);

  root.appendChild(room);
}
