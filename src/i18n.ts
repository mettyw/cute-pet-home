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
    inRoom: 'Im Zimmer',
    backToRoom: 'Zurück zum Zimmer',
    memoryTitle: 'Finde die Spielzeugpaare!',
    cookieJumpTitle: 'Springe von Keks zu Keks!',
    cookieJumpJump: 'Springen',
    cannonTitle: 'Triff das Ziel!',
    cannonAngle: 'Winkel',
    cannonPower: 'Stärke',
    cannonFire: 'Ab feuern',
    faceDownCard: 'verdeckte Karte',
    yourPet: 'Dein Haustier',
    pet: 'Haustier',
    namePet: 'Nenne dein Haustier',
    renamePet: 'Dein Haustier umbenennen',
    renamePrompt: 'Wie soll dein Haustier heißen?',
    closetTitle: 'Schrank',
    closetPetAlt: 'Dein Haustier aus der Nähe',
    categoryRoomItems: 'Raumgegenstände',
    categorySnacks: 'Snacks',
    categoryEggs: 'Eier',
    allPetsOwned: 'Du hast schon alle Haustiere!',
    oneEggAtATime: 'Immer nur ein Ei auf einmal!',
    categorySunglasses: 'Sonnenbrillen',
    categoryHats: 'Mützen',
    categoryScarfs: 'Schals',
    categoryShoes: 'Schuhe',
    takeOff: 'Ablegen',
    wear: 'Anziehen',
    starterEgg: 'Starter-Ei',
    eggHint: 'Tippe auf das Ei!',
    snackBox: 'Keksdose',
    cookies: 'Kekse',
    buyCookies: 'Kekse kaufen',
    snack: 'Leckerli',
    wantsSnack: 'Wünscht sich ein Leckerli',
    hatchling: 'Junges Tier in der zerbrochenen Schale',
    wantsBottle: 'Wünscht sich die Flasche',
    bottle: 'Flasche',
    petRoom: 'Das Zimmer des Haustiers',
    play: 'Spielen',
    tasks: 'Aufgaben',
    languageLabel: 'Sprache',
    languageGerman: 'Deutsch',
    languageEnglish: 'Englisch',
    promptTryTrampoline: 'Hüpfe auf dem Trampolin!',
    promptCozyCorner: 'Gestalte eine gemütliche Ecke mit einem Sofa.',
    promptTrySwing: 'Schaukel auf der Schaukel!',
    promptVisitWardrobe: 'Besuche den Kleiderschrank!',
    promptGeneric: 'Versuche eine neue Aktivität!',
    settings: 'Einstellungen',
    resetGame: 'Spiel zurücksetzen',
    resetGameConfirm: 'Möchtest du das Spiel wirklich zurücksetzen? Dein Fortschritt geht verloren.',
    debugTitle: 'Debug',
    debugAddCoins: '+5 Münzen',
    debugAddCookies: '+3 Kekse',
    debugInstantHatch: 'Sofort schlüpfen',
    debugGrowUp: 'Sofort erwachsen werden',
    debugResetPurchases: 'Käufe zurücksetzen',
    debugResetGame: 'Spiel zurücksetzen',
    debugHide: 'Debug-Menü ausblenden',
  },
  en: {
    shop: 'Shop',
    buy: 'Buy',
    remove: 'Remove',
    place: 'Place',
    inRoom: 'In the room',
    backToRoom: 'Back to room',
    memoryTitle: 'Find the toy pairs!',
    cookieJumpTitle: 'Jump from cookie to cookie!',
    cookieJumpJump: 'Jump',
    cannonTitle: 'Hit the target!',
    cannonAngle: 'Angle',
    cannonPower: 'Power',
    cannonFire: 'Fire',
    faceDownCard: 'face-down card',
    yourPet: 'Your pet',
    pet: 'Pet',
    namePet: 'Name your pet',
    renamePet: 'Rename your pet',
    renamePrompt: 'What is your pet called?',
    closetTitle: 'closet',
    closetPetAlt: 'Your pet up close',
    categoryRoomItems: 'Room items',
    categorySnacks: 'Snacks',
    categoryEggs: 'Eggs',
    allPetsOwned: 'You already have every pet!',
    oneEggAtATime: 'One egg at a time!',
    categorySunglasses: 'Sunglasses',
    categoryHats: 'Hats',
    categoryScarfs: 'Scarfs',
    categoryShoes: 'Shoes',
    takeOff: 'Take off',
    wear: 'Wear',
    starterEgg: 'Starter Egg',
    eggHint: 'Tap the egg!',
    snackBox: 'Cookie jar',
    cookies: 'Cookies',
    buyCookies: 'Buy cookies',
    snack: 'Snack',
    wantsSnack: 'Wants a snack',
    hatchling: 'Hatchling in its broken shell',
    wantsBottle: 'Wants the bottle',
    bottle: 'Bottle',
    petRoom: 'The pet room',
    play: 'Play',
    tasks: 'Tasks',
    languageLabel: 'Language',
    languageGerman: 'German',
    languageEnglish: 'English',
    promptTryTrampoline: 'Bounce on the trampoline!',
    promptCozyCorner: 'Make a cozy corner with a sofa.',
    promptTrySwing: 'Try the swing!',
    promptVisitWardrobe: 'Visit the wardrobe!',
    promptGeneric: 'Try a new room activity!',
    settings: 'Settings',
    resetGame: 'Reset game',
    resetGameConfirm: 'Do you really want to reset the game? Your progress will be lost.',
    debugTitle: 'Debug',
    debugAddCoins: '+5 coins',
    debugAddCookies: '+3 cookies',
    debugInstantHatch: 'Instant hatch',
    debugGrowUp: 'Grow up immediately',
    debugResetPurchases: 'Reset purchases',
    debugResetGame: 'Reset game',
    debugHide: 'Hide debug menu',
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

const itemNames: Record<Language, Record<string, string>> = {
  de: {
    sofa: 'Sofa',
    trampoline: 'Trampolin',
    swing: 'Schaukel',
    'sunglasses-cool': 'Coole Sonnenbrille',
    'sunglasses-cute': 'Süße Sonnenbrille',
    'hat-beanie': 'Bunte Mütze',
    'scarf-cozy': 'Gemütlicher Schal',
    shoes: 'Schuhe',
    rug: 'Teppich',
    window: 'Fenster',
    wardrobe: 'Kleiderschrank',
  },
  en: {
    sofa: 'Sofa',
    trampoline: 'Trampoline',
    swing: 'Swing',
    'sunglasses-cool': 'Cool sunglasses',
    'sunglasses-cute': 'Cute sunglasses',
    'hat-beanie': 'Colorful beanie',
    'scarf-cozy': 'Cozy scarf',
    shoes: 'Shoes',
    rug: 'Rug',
    window: 'Window',
    wardrobe: 'Wardrobe',
  },
};

const toyNames: Record<Language, Record<string, string>> = {
  de: {
    ball: 'Ball',
    fish: 'Fisch',
    star: 'Stern',
    heart: 'Herz',
  },
  en: {
    ball: 'Ball',
    fish: 'Fish',
    star: 'Star',
    heart: 'Heart',
  },
};

export function getItemName(language: Language, itemId: string): string {
  return itemNames[language][itemId] ?? itemId;
}

export function getToyName(language: Language, toyId: string): string {
  return toyNames[language][toyId] ?? toyId;
}

export function getClosetTitle(language: Language, petName: string): string {
  return language === 'de'
    ? `${petName}s Schrank`
    : `${petName}'s closet`;
}

export function getPetEggName(language: Language, petName: string): string {
  return language === 'de' ? `${petName}-Ei` : `${petName} egg`;
}
