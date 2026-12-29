import { displayPetName, growingPet, grownPets } from '../engine/pet';
import {
  DEFAULT_PET_SIZE_CQW,
  DEFAULT_ROOM_HEIGHT_CQW,
  roomXToPercent,
  type ResolvedRoomItem,
  type RoomLayout,
} from '../engine/room-layout';
import type { Config, EngineState, PetState } from '../engine/types';
import { getItemName, getPetEggName, translate, type Language, type TranslationKey } from '../i18n';
import { applyPetCoat, type PetPalettes } from './pet-coat';
import {
  INTERACTABLE_ATTR,
  ITEM_ID_ATTR,
  LAYOUT_ITEM_ATTR,
  LAYOUT_ITEM_SELECTOR,
  PET_WRAP_CLASS,
  PET_WRAP_SELECTOR,
  PLACED_ITEM_CLASS,
  ROOM_LAYER_CLASS,
  ROOM_LAYER_SELECTOR,
  WARDROBE_NAMES_CLASS,
} from './room-contract';

const EGG_CRACK_STAGES = 6;
const WARDROBE_ANCHOR_ATTR = 'data-wardrobe-anchor';
const WARDROBE_ANCHOR_SELECTOR = `[${WARDROBE_ANCHOR_ATTR}]`;

/** Reads the current Grown Pet sprite width (`--pet-size`) in cqw units. */
export function readPetSizeCqw(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--pet-size');
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_PET_SIZE_CQW;
}

/** Reads the current Room height in cqw units so layout footprints use its aspect ratio. */
export function readRoomHeightCqw(roomRoot: HTMLElement): number {
  const width = roomRoot.clientWidth;
  const height = roomRoot.clientHeight;
  return width > 0 && height > 0 ? (height / width) * 100 : DEFAULT_ROOM_HEIGHT_CQW;
}

function applyItemGeometry(el: HTMLElement, item: ResolvedRoomItem): void {
  el.style.left = `${item.leftPercent}%`;
  el.style.top = `${item.y}%`;
  el.style.width = `${item.widthCqw}cqw`;
}

function applyWardrobeAnchorGeometry(el: HTMLElement, item: ResolvedRoomItem): void {
  applyItemGeometry(el, item);
  el.style.height = `${item.heightCqw}cqw`;
}

/** Applies a resolved dynamic layout to an already-rendered Room layer. */
export function applyRoomLayout(roomRoot: HTMLElement, state: EngineState, layout: RoomLayout): void {
  const room = roomRoot.querySelector<HTMLElement>(ROOM_LAYER_SELECTOR);
  if (!room) return;
  room.style.width = `${layout.width}%`;
  room.style.setProperty('--hatch-x', `${layout.centerPercent}%`);

  const itemsById = new Map(layout.items.map((item) => [item.id, item]));
  for (const el of room.querySelectorAll<HTMLElement>(LAYOUT_ITEM_SELECTOR)) {
    const id = el.getAttribute(LAYOUT_ITEM_ATTR);
    const item = id ? itemsById.get(id) : undefined;
    if (item) applyItemGeometry(el, item);
  }
  for (const el of room.querySelectorAll<HTMLElement>(WARDROBE_ANCHOR_SELECTOR)) {
    const id = el.getAttribute(WARDROBE_ANCHOR_ATTR);
    const item = id ? itemsById.get(id) : undefined;
    if (item) applyWardrobeAnchorGeometry(el, item);
  }
  for (const el of room.querySelectorAll<HTMLElement>(PET_WRAP_SELECTOR)) {
    const pet = state.pets.find((entry) => entry.id === el.dataset.pet);
    if (pet) el.style.left = `${roomXToPercent(pet.position.x, layout)}%`;
  }
}

const PROMPT_DESCRIPTION_KEYS: Record<string, TranslationKey> = {
  'try-trampoline': 'promptTryTrampoline',
  'cozy-corner': 'promptCozyCorner',
  'try-swing': 'promptTrySwing',
  'visit-wardrobe': 'promptVisitWardrobe',
};

export interface PetView {
  /** The Grown Pet sprite, inlined into the page so CSS can animate its parts. */
  spriteSvg: string;
  egg: string;
  /** The egg SVG inlined so the crack groups can respond to data-cracks. */
  eggSvg: string;
  /** The Hatchling SVG inlined so it inherits the coat palette and pattern. */
  hatchlingSvg: string;
  /** Palette definition asset keyed by configured palette ID. */
  palettes: PetPalettes;
  /** First configured palette ID; fallback for an unknown saved palette. */
  defaultPalette: string;
  /** Configured pattern IDs; fallback for an unknown saved pattern is `plain`. */
  patterns: readonly string[];
  displayName: { de: string; en: string };
}

/** The loaded assets of every configured Pet, by Pet Definition id. */
export type PetViews = Readonly<Record<string, PetView>>;

function renderGrownPet(
  pet: PetState,
  view: PetView,
  language: Language,
  layout: RoomLayout,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = PET_WRAP_CLASS;
  wrap.dataset.testid = 'pet';
  wrap.dataset.pet = pet.id;
  applyPetCoat(wrap, pet.coat, view);

  const layer = document.createElement('div');
  layer.className = 'pet-layer';
  wrap.appendChild(layer);

  const body = document.createElement('div');
  body.className = 'pet';
  body.setAttribute('role', 'img');
  body.setAttribute(
    'aria-label',
    displayPetName(pet.name) || view.displayName[language] || translate(language, 'pet'),
  );
  body.innerHTML = view.spriteSvg;
  layer.appendChild(body);

  for (const outfitId of pet.equippedOutfits) {
    const overlay = document.createElement('img');
    overlay.draggable = false;
    overlay.src = `assets/outfits/${outfitId}.svg`;
    overlay.alt = getItemName(language, outfitId);
    overlay.className = `pet-overlay pet-overlay-${outfitId}`;
    layer.appendChild(overlay);
  }

  wrap.style.left = `${roomXToPercent(pet.position.x, layout)}%`;
  wrap.style.top = `${pet.position.y}%`;
  wrap.dataset.expression = pet.expression;
  wrap.dataset.facing = 'right';
  if (pet.reactionUntil > 0) wrap.dataset.reacting = 'true';
  if (pet.interaction) {
    wrap.dataset.interaction = pet.interaction.item;
  }
  if (pet.desire) {
    const bubble = document.createElement('div');
    bubble.className = 'prompt-bubble snack-bubble';
    bubble.dataset.testid = 'pet-desire';
    const icon = document.createElement('img');
    icon.draggable = false;
    if (pet.desire.kind === 'snack') {
      icon.src = 'assets/snack.svg';
      icon.alt = translate(language, 'wantsSnack');
    } else {
      icon.src = `assets/items/${pet.desire.itemId}.svg`;
      icon.alt = getItemName(language, pet.desire.itemId);
    }
    bubble.appendChild(icon);
    wrap.appendChild(bubble);
  }
  if (pet.hearts) {
    const hearts = document.createElement('div');
    hearts.className = 'pet-hearts';
    hearts.dataset.testid = 'pet-hearts';
    for (let i = 0; i < 5; i++) {
      const heart = document.createElement('span');
      heart.className = `pet-heart pet-heart-${i + 1}`;
      heart.textContent = '💗';
      hearts.appendChild(heart);
    }
    wrap.appendChild(hearts);
  }
  if (pet.eating) {
    const cookie = document.createElement('img');
    cookie.draggable = false;
    cookie.src = 'assets/snack.svg';
    cookie.alt = '';
    cookie.className = 'pet-cookie';
    cookie.dataset.testid = 'pet-cookie';
    wrap.appendChild(cookie);

    for (const side of ['left', 'right']) {
      for (let i = 0; i < 3; i++) {
        const crumb = document.createElement('span');
        crumb.className = `crumb crumb-${side} crumb-${i + 1}`;
        crumb.dataset.testid = 'crumb';
        wrap.appendChild(crumb);
      }
    }
  }
  return wrap;
}

export interface RenderRoomOptions {
  language: Language;
  snackBoxSvg: string;
  showPrompts: boolean;
  /** Resolved dynamic Room layout for the currently placed objects. */
  layout: RoomLayout;
  /** Called when placed item art has loaded and its rendered geometry is known. */
  onRoomGeometryChange: () => void;
  /** Opens the rename prompt for the Pet whose name label was tapped. */
  onRenamePet: (pet: PetState) => void;
}

function renderWardrobeNames(
  state: EngineState,
  language: Language,
  onRenamePet: (pet: PetState) => void,
): HTMLElement | null {
  const pets = grownPets(state);
  if (pets.length === 0) return null;
  const names = document.createElement('div');
  names.className = WARDROBE_NAMES_CLASS;
  names.dataset.testid = 'wardrobe-names';
  for (const pet of pets) {
    if (pet.name) {
      const nameLabel = document.createElement('button');
      nameLabel.type = 'button';
      nameLabel.className = 'pet-name';
      nameLabel.dataset.testid = 'pet-name';
      nameLabel.dataset.pet = pet.id;
      nameLabel.title = translate(language, 'renamePet');
      nameLabel.addEventListener('click', () => onRenamePet(pet));
      nameLabel.textContent = displayPetName(pet.name);
      names.appendChild(nameLabel);
    } else {
      const nameButton = document.createElement('button');
      nameButton.type = 'button';
      nameButton.className = 'name-button';
      nameButton.textContent = translate(language, 'namePet');
      nameButton.dataset.testid = 'name-pet';
      nameButton.dataset.pet = pet.id;
      nameButton.addEventListener('click', () => onRenamePet(pet));
      names.appendChild(nameButton);
    }
  }
  return names;
}

export function renderRoom(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  petViews: PetViews,
  options: RenderRoomOptions,
): void {
  const { language, snackBoxSvg, showPrompts, layout, onRoomGeometryChange, onRenamePet } =
    options;
  root.innerHTML = '';
  const wardrobeFixture = config.catalog.find(
    (entry) => entry.kind === 'fixture' && entry.interaction === 'closet',
  );

  const room = document.createElement('div');
  room.className = ROOM_LAYER_CLASS;
  room.dataset.testid = 'room-canvas';
  room.setAttribute('role', 'img');
  room.setAttribute('aria-label', translate(language, 'petRoom'));
  room.style.width = `${layout.width}%`;
  room.style.setProperty('--hatch-x', `${layout.centerPercent}%`);
  // The pan layer is the bottom layer: fixed UI (cookie jar, bottle, buttons,
  // prompt cards) is appended to the viewport root afterwards so it paints on
  // top of the room background.
  root.appendChild(room);

  // Decorative trims at the left and right canvas borders mark where the
  // pannable Room ends. They live inside the panning layer so they move with
  // the Room and always sit on the true canvas edges, and they are appended
  // before items and Pets so room content paints above them.
  for (const side of ['left', 'right'] as const) {
    const indicator = document.createElement('div');
    indicator.className = 'room-edge-indicator';
    indicator.dataset.side = side;
    indicator.dataset.testid = `room-edge-${side}`;
    indicator.setAttribute('aria-hidden', 'true');
    room.appendChild(indicator);
  }

  const layoutItems = new Map(layout.items.map((item) => [item.id, item]));
  for (const item of state.placedFurniture) {
    const catalogEntry = config.catalog.find((entry) => entry.id === item);
    const placement = layoutItems.get(item);
    if (!placement) continue;
    const el = document.createElement('img');
    el.draggable = false;
    // Item art defines the rendered height used for floor depth, so the host
    // refreshes depth once the image has loaded and its layout box is known.
    el.addEventListener('load', () => {
      if (el.isConnected) onRoomGeometryChange();
    }, { once: true });
    el.src = `assets/items/${item}.svg`;
    el.alt = getItemName(language, item);
    el.className = PLACED_ITEM_CLASS;
    applyItemGeometry(el, placement);
    el.setAttribute(LAYOUT_ITEM_ATTR, item);
    el.dataset.testid = `placed-${item}`;
    if (catalogEntry) {
      // Real data attribute for production logic; data-testid stays for tests.
      el.setAttribute(ITEM_ID_ATTR, item);
      if (catalogEntry.interaction) {
        el.setAttribute(INTERACTABLE_ATTR, 'true');
      }
    }
    room.appendChild(el);

    if (wardrobeFixture && item === wardrobeFixture.id) {
      const names = renderWardrobeNames(state, language, onRenamePet);
      if (names) {
        const anchor = document.createElement('div');
        anchor.className = 'wardrobe-names-anchor';
        anchor.setAttribute(WARDROBE_ANCHOR_ATTR, item);
        applyWardrobeAnchorGeometry(anchor, placement);
        anchor.appendChild(names);
        room.appendChild(anchor);
      }
    }
  }

  const growing = growingPet(state);
  const growingView = growing ? petViews[growing.id] : undefined;

  if (growing?.stage === 'egg' && growingView) {
    const egg = document.createElement('div');
    egg.className = 'egg';
    egg.dataset.testid = 'egg';
    egg.setAttribute('role', 'img');
    // The first Pet hatches from the free Starter Egg; every later one from a bought egg.
    egg.setAttribute(
      'aria-label',
      state.pets[0] === growing
        ? translate(language, 'starterEgg')
        : getPetEggName(language, growingView.displayName[language]),
    );
    egg.innerHTML = growingView.eggSvg;
    // One additional crack layer per counted tap.
    const crackStage = Math.min(growing.eggTapsDone, EGG_CRACK_STAGES);
    if (crackStage > 0) egg.dataset.cracks = String(crackStage);
    room.appendChild(egg);

    if (growing.eggTapsDone < growing.eggTapTarget) {
      const hint = document.createElement('div');
      hint.className = 'prompt-bubble egg-hint';
      hint.dataset.testid = 'egg-hint';
      hint.textContent = translate(language, 'eggHint');
      room.appendChild(hint);
    }
  }

  if (growing?.stage === 'hatchling' && growingView) {
    const hatchling = document.createElement('div');
    hatchling.className = 'hatchling';
    hatchling.dataset.testid = 'hatchling';
    hatchling.dataset.pet = growing.id;
    hatchling.setAttribute('role', 'img');
    hatchling.setAttribute('aria-label', translate(language, 'hatchling'));
    hatchling.draggable = false;
    applyPetCoat(hatchling, growing.coat, growingView);
    hatchling.innerHTML = growingView.hatchlingSvg;
    room.appendChild(hatchling);

    if (growing.babyPromptDue) {
      const bubble = document.createElement('div');
      bubble.className = 'prompt-bubble';
      bubble.dataset.testid = 'bottle-prompt';
      const bottleIcon = document.createElement('img');
      bottleIcon.draggable = false;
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
    // The bottle stays fixed to the viewport (it does not pan with the room)
    // so it remains reachable for feeding the hatchling.
    root.appendChild(bottle);
  }

  for (const pet of grownPets(state)) {
    const view = petViews[pet.id];
    if (view) room.appendChild(renderGrownPet(pet, view, language, layout));
  }

  if (grownPets(state).length > 0) {
    const snackBox = document.createElement('div');
    snackBox.className = 'snack-box';
    snackBox.dataset.testid = 'snack-box';
    snackBox.dataset.cookies = String(Math.min(state.cookies, 3));
    snackBox.setAttribute('role', 'img');
    snackBox.setAttribute('aria-label', translate(language, 'snackBox'));
    snackBox.innerHTML = snackBoxSvg;
    snackBox.draggable = true;
    // The snack box stays fixed to the viewport (it does not pan with the room)
    // so it remains reachable for feeding.
    root.appendChild(snackBox);

    if (showPrompts) {
      const cards = document.createElement('div');
      cards.className = 'prompt-cards';
      for (const prompt of config.roomPrompts) {
        const done = state.completedPrompts.includes(prompt.id);
        const card = document.createElement('div');
        card.className = `prompt-card${done ? ' done' : ''}`;
        card.dataset.testid = done ? `prompt-card-${prompt.id}-done` : `prompt-card-${prompt.id}`;

        const picture = document.createElement('span');
        const pictureItem = prompt.requiresOwned[0] ?? prompt.requiresInteraction;
        if (pictureItem) {
          const img = document.createElement('img');
          img.draggable = false;
          img.src = `assets/items/${pictureItem}.svg`;
          img.alt = getItemName(language, pictureItem);
          picture.appendChild(img);
        } else {
          picture.textContent = '🎯';
        }
        card.appendChild(picture);

        const description = document.createElement('span');
        description.textContent = translate(
          language,
          PROMPT_DESCRIPTION_KEYS[prompt.id] ?? 'promptGeneric',
        );
        card.appendChild(description);

        if (done) {
          const badge = document.createElement('span');
          badge.className = 'prompt-done-badge';
          badge.textContent = '✓';
          card.appendChild(badge);
        }

        cards.appendChild(card);
      }
      // Prompt cards stay fixed to the viewport, not panning with the room.
      root.appendChild(cards);
    }
  }

  // Icon-only action buttons sit in a row along the room's top edge, clear of
  // the walkable floor and the prompt cards.
  const actions = document.createElement('div');
  actions.className = 'room-actions';

  const minigameButton = document.createElement('button');
  minigameButton.className = 'minigame-button';
  minigameButton.innerHTML = '<img src="assets/icons/play.svg" alt="" />';
  minigameButton.title = translate(language, 'play');
  minigameButton.setAttribute('aria-label', translate(language, 'play'));
  minigameButton.dataset.testid = 'open-minigame';
  actions.appendChild(minigameButton);

  const shopButton = document.createElement('button');
  shopButton.className = 'minigame-button';
  shopButton.innerHTML = '<img src="assets/icons/shop.svg" alt="" />';
  shopButton.title = translate(language, 'shop');
  shopButton.setAttribute('aria-label', translate(language, 'shop'));
  shopButton.dataset.testid = 'open-catalog';
  actions.appendChild(shopButton);

  // Action row stays fixed to the viewport, not panning with the room.
  root.appendChild(actions);

  // The todo-list button sits at the far right edge of the room, separate from
  // the left action row.
  const tasksButton = document.createElement('button');
  tasksButton.className = 'minigame-button tasks-button';
  tasksButton.innerHTML = '<img src="assets/icons/tasks.svg" alt="" />';
  tasksButton.title = translate(language, 'tasks');
  tasksButton.setAttribute('aria-label', translate(language, 'tasks'));
  tasksButton.dataset.testid = 'toggle-prompts';
  if (showPrompts) tasksButton.dataset.active = 'true';
  const hasOpenPrompts = config.roomPrompts.some(
    (prompt) => !state.completedPrompts.includes(prompt.id),
  );
  if (hasOpenPrompts && !showPrompts) {
    const badge = document.createElement('span');
    badge.className = 'tasks-badge';
    badge.dataset.testid = 'tasks-badge';
    tasksButton.appendChild(badge);
  }
  // Tasks button stays fixed to the viewport, not panning with the room.
  root.appendChild(tasksButton);
}
