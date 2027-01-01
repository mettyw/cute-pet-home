import type { CoatSection } from './engine/types';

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
    cookieJumpHint: 'Drücke „Springen“, sobald der leuchtende Keks im Ring ist.',
    cookieJumpWait: 'Warte auf den Keks …',
    cookieJumpJumpNow: 'Jetzt springen!',
    cookieJumpJump: 'Springen',
    cannonTitle: 'Triff das Ziel!',
    cannonAngle: 'Winkel',
    cannonPower: 'Stärke',
    cannonFire: 'Ab feuern',
    faceDownCard: 'verdeckte Karte',
    yourPet: 'Dein Haustier',
    pet: 'Haustier',
    editPetName: 'Name bearbeiten',
    renamePrompt: 'Wie soll dein Haustier heißen?',
    closetPetAlt: 'Dein Haustier aus der Nähe',
    categoryRoomItems: 'Raumgegenstände',
    categorySnacks: 'Snacks',
    categoryEggs: 'Eier',
    noEggsForSale: 'Keine Eier im Angebot.',
    oneEggAtATime: 'Immer nur ein Ei auf einmal!',
    categorySunglasses: 'Sonnenbrillen',
    categoryHats: 'Mützen',
    categoryScarfs: 'Schals',
    categoryShoes: 'Schuhe',
    mirrorSectionFur: 'Fell',
    mirrorSectionBelly: 'Bauch',
    mirrorSectionMarkings: 'Muster',
    mirrorPatchFur: 'Aktuelle Fellfarbe',
    mirrorPatchBelly: 'Aktuelle Bauchfarbe',
    mirrorPatchMarkings: 'Aktuelle Musterfarbe',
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
    whistle: 'Pfeife',
    whistleTitle: 'Haustier rufen',
    whistleCallAll: 'Alle rufen',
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
    debugDeletePet: 'Letztes Haustier löschen',
    debugHide: 'Debug-Menü ausblenden',
    exchangeSend: 'Haustier versenden',
    exchangeReceive: 'Haustier empfangen',
    exchangeChoosePet: 'Welches Haustier möchtest du versenden?',
    exchangeOnlyGrown: 'Nur ausgewachsene Haustiere können reisen.',
    exchangeNeedTwoPets:
      'Du brauchst mindestens zwei Haustiere, um eines zu versenden. Mindestens eines bleibt immer bei dir.',
    exchangeShowCode: 'Zeige diesen Code auf dem anderen Gerät.',
    exchangeExchangeCode: 'Tausch-Code',
    exchangeThankYouCode: 'Dankeschön-Code',
    exchangeEnterThankYou: 'Scanne den Dankeschön-Code vom anderen Gerät.',
    exchangeEnterCode: 'Scanne den Tausch-Code, den dir das andere Gerät zeigt.',
    exchangeRedeem: 'Einlösen',
    exchangeReceiveConfirm: 'Empfangen',
    exchangeDone: 'Fertig',
    exchangeShowThankYou: 'Zeige diesen Dankeschön-Code auf dem sendenden Gerät.',
    exchangeBackToChooser: 'Zurück zur Haustierauswahl',
    exchangeBackToSettings: 'Zurück zu den Einstellungen',
    exchangeQrLabel: 'QR-Code',
    exchangeErrorInvalidCode: 'Dieser Code ist ungültig.',
    exchangeErrorUnsupportedVersion: 'Dieser Code braucht eine neuere Version des Spiels.',
    exchangeErrorUnknownPet: 'Dieses Haustier ist in dieser Spielversion unbekannt.',
    exchangeErrorMismatch: 'Dieser Dankeschön-Code passt nicht.',
    exchangeErrorPetMissing: 'Dieses Haustier ist nicht mehr auf diesem Gerät.',
    exchangeErrorLastPet: 'Mindestens ein Haustier muss bei dir bleiben.',
    exchangeScan: 'Scannen',
    exchangeStopScan: 'Stoppen',
    exchangeScannerHint: 'Richte die Kamera auf den QR-Code.',
    exchangeScannerVideoLabel: 'Kamerabild',
    exchangeScannerUnavailable: 'Auf diesem Gerät gibt es keine Kamera.',
    exchangeScannerDenied: 'Die Kamera ist nicht erlaubt.',
    exchangeScannerNoCamera: 'Keine Kamera gefunden.',
    exchangeScannerFailed: 'Die Kamera konnte nicht gestartet werden.',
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
    cookieJumpHint: 'Press Jump when the glowing cookie is inside the ring.',
    cookieJumpWait: 'Wait for the cookie …',
    cookieJumpJumpNow: 'Jump now!',
    cookieJumpJump: 'Jump',
    cannonTitle: 'Hit the target!',
    cannonAngle: 'Angle',
    cannonPower: 'Power',
    cannonFire: 'Fire',
    faceDownCard: 'face-down card',
    yourPet: 'Your pet',
    pet: 'Pet',
    editPetName: 'Edit name',
    renamePrompt: 'What is your pet called?',
    closetPetAlt: 'Your pet up close',
    categoryRoomItems: 'Room items',
    categorySnacks: 'Snacks',
    categoryEggs: 'Eggs',
    noEggsForSale: 'No eggs for sale.',
    oneEggAtATime: 'One egg at a time!',
    categorySunglasses: 'Sunglasses',
    categoryHats: 'Hats',
    categoryScarfs: 'Scarfs',
    categoryShoes: 'Shoes',
    mirrorSectionFur: 'Fur',
    mirrorSectionBelly: 'Belly',
    mirrorSectionMarkings: 'Markings',
    mirrorPatchFur: 'Current fur color',
    mirrorPatchBelly: 'Current belly color',
    mirrorPatchMarkings: 'Current markings color',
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
    whistle: 'Whistle',
    whistleTitle: 'Call a pet',
    whistleCallAll: 'Call all pets',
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
    debugDeletePet: 'Delete last pet',
    debugHide: 'Hide debug menu',
    exchangeSend: 'Send a pet',
    exchangeReceive: 'Receive a pet',
    exchangeChoosePet: 'Which pet do you want to send?',
    exchangeOnlyGrown: 'Only grown pets can travel.',
    exchangeNeedTwoPets:
      'You need at least two pets to send one. At least one always stays with you.',
    exchangeShowCode: 'Show this code on the other device.',
    exchangeExchangeCode: 'Exchange code',
    exchangeThankYouCode: 'Thank-you code',
    exchangeEnterThankYou: 'Scan the thank-you code from the other device.',
    exchangeEnterCode: 'Scan the exchange code shown on the other device.',
    exchangeRedeem: 'Redeem',
    exchangeReceiveConfirm: 'Receive',
    exchangeDone: 'Done',
    exchangeShowThankYou: 'Show this thank-you code on the sending device.',
    exchangeBackToChooser: 'Back to pet selection',
    exchangeBackToSettings: 'Back to settings',
    exchangeQrLabel: 'QR code',
    exchangeErrorInvalidCode: 'That code is not valid.',
    exchangeErrorUnsupportedVersion: 'This code needs a newer version of the game.',
    exchangeErrorUnknownPet: 'This pet is not known in this version of the game.',
    exchangeErrorMismatch: 'That thank-you code does not match.',
    exchangeErrorPetMissing: 'That pet is no longer on this device.',
    exchangeErrorLastPet: 'At least one pet must stay with you.',
    exchangeScan: 'Scan',
    exchangeStopScan: 'Stop',
    exchangeScannerHint: 'Point the camera at the QR code.',
    exchangeScannerVideoLabel: 'Camera preview',
    exchangeScannerUnavailable: 'There is no camera on this device.',
    exchangeScannerDenied: 'Camera access is not allowed.',
    exchangeScannerNoCamera: 'No camera found.',
    exchangeScannerFailed: 'The camera could not be started.',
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
    'sunglasses-googly': 'Lustige Kulleraugen-Brille',
    'sunglasses-star': 'Sternen-Sonnenbrille',
    'sunglasses-heart': 'Herz-Sonnenbrille',
    'hat-beanie': 'Bunte Mütze',
    'hat-bow': 'Süße Schleife',
    'hat-beret': 'Baskenmütze',
    'hat-crown': 'Kleine Krone',
    'scarf-cozy': 'Gemütlicher Schal',
    'scarf-striped': 'Gestreifter Schal',
    'scarf-bow': 'Schal mit Schleife',
    shoes: 'Schuhe',
    'shoes-sneakers': 'Coole Turnschuhe',
    'shoes-boots': 'Kuschelstiefel',
    'shoes-sandals': 'Sommer-Sandalen',
    rug: 'Teppich',
    window: 'Fenster',
    wardrobe: 'Kleiderschrank',
    'makeup-mirror': 'Schminkspiegel',
  },
  en: {
    sofa: 'Sofa',
    trampoline: 'Trampoline',
    swing: 'Swing',
    'sunglasses-cool': 'Cool sunglasses',
    'sunglasses-cute': 'Cute sunglasses',
    'sunglasses-googly': 'Funny googly glasses',
    'sunglasses-star': 'Star sunglasses',
    'sunglasses-heart': 'Heart sunglasses',
    'hat-beanie': 'Colorful beanie',
    'hat-bow': 'Cute bow',
    'hat-beret': 'Beret',
    'hat-crown': 'Little crown',
    'scarf-cozy': 'Cozy scarf',
    'scarf-striped': 'Striped scarf',
    'scarf-bow': 'Bow scarf',
    shoes: 'Shoes',
    'shoes-sneakers': 'Cool sneakers',
    'shoes-boots': 'Cozy boots',
    'shoes-sandals': 'Summer sandals',
    rug: 'Rug',
    window: 'Window',
    wardrobe: 'Wardrobe',
    'makeup-mirror': 'Makeup mirror',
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

export function getMakeupMirrorTitle(language: Language, petName: string): string {
  return language === 'de'
    ? `${petName}s Schminkspiegel`
    : `${petName}'s makeup mirror`;
}

const mirrorSectionKeys: Record<CoatSection, TranslationKey> = {
  fur: 'mirrorSectionFur',
  belly: 'mirrorSectionBelly',
  markings: 'mirrorSectionMarkings',
};

const mirrorPatchKeys: Record<CoatSection, TranslationKey> = {
  fur: 'mirrorPatchFur',
  belly: 'mirrorPatchBelly',
  markings: 'mirrorPatchMarkings',
};

export function getMirrorSectionLabel(language: Language, section: CoatSection): string {
  return translate(language, mirrorSectionKeys[section]);
}

export function getMirrorPatchLabel(language: Language, section: CoatSection): string {
  return translate(language, mirrorPatchKeys[section]);
}

/** Accessible option label naming its section and position, never the palette ID. */
export function getMirrorOptionLabel(
  language: Language,
  section: CoatSection,
  index: number,
  total: number,
): string {
  const label = getMirrorSectionLabel(language, section);
  return language === 'de'
    ? `${label}: Farbe ${index} von ${total}`
    : `${label}: color ${index} of ${total}`;
}

export function getPetEggName(language: Language, petName: string): string {
  return language === 'de' ? `${petName}-Ei` : `${petName} egg`;
}

export function getExchangeSentNotice(language: Language, petName: string, coins: number): string {
  if (language === 'de') {
    return `${petName} ist umgezogen! Du hast ${coins} ${coins === 1 ? 'Münze' : 'Münzen'} bekommen.`;
  }
  return `${petName} moved to another device! You got ${coins} ${coins === 1 ? 'coin' : 'coins'}.`;
}

export function getExchangeArrivedNotice(language: Language, petName: string): string {
  return language === 'de' ? `${petName} ist angekommen!` : `${petName} arrived!`;
}
