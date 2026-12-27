export type Language = 'de' | 'en';

export interface LanguageStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const LANGUAGE_STORAGE_KEY = 'kitten-game-language';

const translations = {
  de: {
    shop: 'Laden',
    buy: 'Kaufen',
    remove: 'Entfernen',
    place: 'Platzieren',
    backToRoom: 'Zurück zum Zimmer',
    memoryTitle: 'Finde die Spielzeugpaare!',
    huntTitle: 'Finde die versteckten Spielzeuge!',
    faceDownCard: 'verdeckte Karte',
    yourKitten: 'Dein Kätzchen',
    kitten: 'Kätzchen',
    nameKitten: 'Nenne dein Kätzchen',
    renameKitten: 'Dein Kätzchen umbenennen',
    renamePrompt: 'Wie soll dein Kätzchen heißen?',
    closetTitle: 'Schrank',
    closetKittenAlt: 'Dein Kätzchen aus der Nähe',
    takeOff: 'Ablegen',
    wear: 'Anziehen',
    starterEgg: 'Starter-Ei',
    hatchling: 'Küken in der zerbrochenen Schale',
    wantsBottle: 'Wünscht sich die Flasche',
    bottle: 'Flasche',
    petRoom: 'Das Zimmer des Kätzchens',
    play: 'Spielen',
    seek: 'Suchen',
    closet: 'Schrank',
    languageLabel: 'Sprache',
    languageGerman: 'Deutsch',
    languageEnglish: 'Englisch',
    promptTryTrampoline: 'Hüpfe auf dem Trampolin!',
    promptCozyCorner: 'Gestalte eine gemütliche Ecke mit einem Sofa.',
  },
  en: {
    shop: 'Shop',
    buy: 'Buy',
    remove: 'Remove',
    place: 'Place',
    backToRoom: 'Back to room',
    memoryTitle: 'Find the toy pairs!',
    huntTitle: 'Find the hidden toys!',
    faceDownCard: 'face-down card',
    yourKitten: 'Your kitten',
    kitten: 'Kitten',
    nameKitten: 'Name your kitten',
    renameKitten: 'Rename your kitten',
    renamePrompt: 'What is your kitten called?',
    closetTitle: 'closet',
    closetKittenAlt: 'Your kitten up close',
    takeOff: 'Take off',
    wear: 'Wear',
    starterEgg: 'Starter Egg',
    hatchling: 'Hatchling in its broken shell',
    wantsBottle: 'Wants the bottle',
    bottle: 'Bottle',
    petRoom: 'The pet room',
    play: 'Play',
    seek: 'Seek',
    closet: 'Closet',
    languageLabel: 'Language',
    languageGerman: 'German',
    languageEnglish: 'English',
    promptTryTrampoline: 'Bounce on the trampoline!',
    promptCozyCorner: 'Make a cozy corner with a sofa.',
  },
} as const;

export type TranslationKey = keyof typeof translations.de;

export function getStoredLanguage(storage: LanguageStorage): Language {
  const stored = storage.getItem(LANGUAGE_STORAGE_KEY);
  return stored === 'en' || stored === 'de' ? stored : 'de';
}

export function setStoredLanguage(storage: LanguageStorage, language: Language): void {
  storage.setItem(LANGUAGE_STORAGE_KEY, language);
}

export function translate(language: Language, key: TranslationKey): string {
  return translations[language][key];
}
