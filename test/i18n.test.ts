import { describe, expect, it } from 'vitest';
import {
  LANGUAGE_STORAGE_KEY,
  getStoredLanguage,
  getItemName,
  getMakeupMirrorTitle,
  getMirrorOptionLabel,
  getMirrorPatchLabel,
  getMirrorSectionLabel,
  getExchangeArrivedNotice,
  getExchangeSentNotice,
  getPetEggName,
  getToyName,
  setStoredLanguage,
  translate,
} from '../src/i18n';

function fakeStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe('language selection', () => {
  it('defaults to German when no choice is stored', () => {
    expect(getStoredLanguage(fakeStorage())).toBe('de');
  });

  it('restores an English choice and falls back for invalid values', () => {
    expect(getStoredLanguage(fakeStorage({ [LANGUAGE_STORAGE_KEY]: 'en' }))).toBe('en');
    expect(getStoredLanguage(fakeStorage({ [LANGUAGE_STORAGE_KEY]: 'xx' }))).toBe('de');
  });

  it('persists and restores the selected language', () => {
    const storage = fakeStorage();
    setStoredLanguage(storage, 'en');
    expect(getStoredLanguage(storage)).toBe('en');
  });

  it('provides both German and English translations for UI keys', () => {
    expect(translate('de', 'shop')).toBe('Laden');
    expect(translate('en', 'shop')).toBe('Shop');
    expect(translate('de', 'backToRoom')).toBe('Zurück zum Zimmer');
  });

  it('localizes the cookie-jump timing hint and jump-button cues', () => {
    expect(translate('de', 'cookieJumpHint')).toContain('Ring');
    expect(translate('en', 'cookieJumpHint')).toContain('ring');
    expect(translate('de', 'cookieJumpWait')).toBe('Warte auf den Keks …');
    expect(translate('en', 'cookieJumpWait')).toBe('Wait for the cookie …');
    expect(translate('de', 'cookieJumpJumpNow')).toBe('Jetzt springen!');
    expect(translate('en', 'cookieJumpJumpNow')).toBe('Jump now!');
  });

  it('provides localized item and toy names and fixes the hatchling term', () => {
    expect(getItemName('de', 'trampoline')).toBe('Trampolin');
    expect(getItemName('en', 'sunglasses-cool')).toBe('Cool sunglasses');
    expect(getItemName('en', 'sunglasses-cute')).toBe('Cute sunglasses');
    expect(getToyName('de', 'ball')).toBe('Ball');
    expect(getToyName('en', 'fish')).toBe('Fish');
    expect(translate('de', 'hatchling')).toBe('Junges Tier in der zerbrochenen Schale');
  });

  it('uses neutral pet wording for generic UI strings', () => {
    expect(translate('de', 'yourPet')).toBe('Dein Haustier');
    expect(translate('en', 'yourPet')).toBe('Your pet');
    expect(translate('de', 'editPetName')).toBe('Name bearbeiten');
    expect(translate('en', 'editPetName')).toBe('Edit name');
    expect(translate('de', 'renamePrompt')).toBe('Wie soll dein Haustier heißen?');
    expect(translate('en', 'renamePrompt')).toBe('What is your pet called?');
    expect(translate('de', 'closetPetAlt')).toBe('Dein Haustier aus der Nähe');
    expect(translate('en', 'closetPetAlt')).toBe('Your pet up close');
    expect(translate('de', 'petRoom')).toBe('Das Zimmer des Haustiers');
    expect(translate('en', 'petRoom')).toBe('The pet room');
  });

  it('provides both languages for the shop eggs, wardrobe, and egg names', () => {
    expect(translate('de', 'categoryEggs')).toBe('Eier');
    expect(translate('en', 'categoryEggs')).toBe('Eggs');
    expect(translate('de', 'allPetsOwned')).toBe('Du hast schon alle Haustiere!');
    expect(translate('en', 'allPetsOwned')).toBe('You already have every pet!');
    expect(translate('de', 'oneEggAtATime')).toBe('Immer nur ein Ei auf einmal!');
    expect(translate('en', 'oneEggAtATime')).toBe('One egg at a time!');
    expect(translate('de', 'promptVisitWardrobe')).toBe('Besuche den Kleiderschrank!');
    expect(translate('en', 'promptVisitWardrobe')).toBe('Visit the wardrobe!');
    expect(getItemName('de', 'wardrobe')).toBe('Kleiderschrank');
    expect(getItemName('en', 'wardrobe')).toBe('Wardrobe');
    expect(getPetEggName('de', 'Capybara')).toBe('Capybara-Ei');
    expect(getPetEggName('en', 'Capybara')).toBe('Capybara egg');
  });

  it('provides settings and reset game strings in both languages', () => {
    expect(translate('de', 'settings')).toBe('Einstellungen');
    expect(translate('en', 'settings')).toBe('Settings');
    expect(translate('de', 'resetGame')).toBe('Spiel zurücksetzen');
    expect(translate('en', 'resetGame')).toBe('Reset game');
    expect(translate('de', 'resetGameConfirm')).toContain('wirklich zurücksetzen');
    expect(translate('en', 'resetGameConfirm')).toContain('really want to reset');
  });

  it('localizes the Makeup Mirror item name and dialog title in both languages', () => {
    expect(getItemName('de', 'makeup-mirror')).toBe('Schminkspiegel');
    expect(getItemName('en', 'makeup-mirror')).toBe('Makeup mirror');
    expect(getMakeupMirrorTitle('de', 'Luna')).toBe('Lunas Schminkspiegel');
    expect(getMakeupMirrorTitle('en', 'Luna')).toBe("Luna's makeup mirror");
  });


  it('localizes Makeup Mirror section labels and accessible patch and option labels', () => {
    expect(getMirrorSectionLabel('de', 'fur')).toBe('Fell');
    expect(getMirrorSectionLabel('de', 'belly')).toBe('Bauch');
    expect(getMirrorSectionLabel('de', 'markings')).toBe('Muster');
    expect(getMirrorSectionLabel('en', 'fur')).toBe('Fur');
    expect(getMirrorSectionLabel('en', 'belly')).toBe('Belly');
    expect(getMirrorSectionLabel('en', 'markings')).toBe('Markings');
    expect(getMirrorPatchLabel('de', 'fur')).toBe('Aktuelle Fellfarbe');
    expect(getMirrorPatchLabel('en', 'markings')).toBe('Current markings color');
    expect(getMirrorOptionLabel('de', 'fur', 1, 4)).toBe('Fell: Farbe 1 von 4');
    expect(getMirrorOptionLabel('en', 'belly', 2, 4)).toBe('Belly: color 2 of 4');
    // Palette IDs stay internal; accessible labels never expose them.
    for (const section of ['fur', 'belly', 'markings'] as const) {
      for (const language of ['de', 'en'] as const) {
        const label = getMirrorOptionLabel(language, section, 1, 4).toLowerCase();
        for (const paletteId of ['cream', 'ginger', 'smoke', 'tuxedo']) {
          expect(label).not.toContain(paletteId);
        }
      }
    }
  });

  it('provides pet exchange strings and notices in both languages', () => {
    expect(translate('de', 'exchangeSend')).toBe('Haustier versenden');
    expect(translate('en', 'exchangeSend')).toBe('Send a pet');
    expect(translate('de', 'exchangeReceive')).toBe('Haustier empfangen');
    expect(translate('en', 'exchangeReceive')).toBe('Receive a pet');
    expect(translate('de', 'exchangeErrorAlreadyOwned')).toBe('Dieses Haustier hast du schon!');
    expect(translate('en', 'exchangeErrorAlreadyOwned')).toBe('You already have this pet!');
    expect(translate('de', 'exchangeErrorMismatch')).toBe('Dieser Dankeschön-Code passt nicht.');
    expect(translate('en', 'exchangeErrorMismatch')).toBe('That thank-you code does not match.');
    expect(translate('de', 'exchangeEnterCode')).toBe(
      'Scanne den Tausch-Code, den dir das andere Gerät zeigt.',
    );
    expect(translate('en', 'exchangeEnterCode')).toBe(
      'Scan the exchange code shown on the other device.',
    );
    expect(translate('de', 'exchangeEnterThankYou')).toBe(
      'Scanne den Dankeschön-Code vom anderen Gerät.',
    );
    expect(translate('en', 'exchangeEnterThankYou')).toBe(
      'Scan the thank-you code from the other device.',
    );
    expect(getExchangeSentNotice('de', 'Mimi', 3)).toBe(
      'Mimi ist umgezogen! Du hast 3 Münzen bekommen.',
    );
    expect(getExchangeSentNotice('en', 'Mimi', 3)).toBe(
      'Mimi moved to another device! You got 3 coins.',
    );
    expect(getExchangeSentNotice('en', 'Mimi', 1)).toBe(
      'Mimi moved to another device! You got 1 coin.',
    );
    expect(getExchangeArrivedNotice('de', 'Mimi')).toBe('Mimi ist angekommen!');
    expect(getExchangeArrivedNotice('en', 'Mimi')).toBe('Mimi arrived!');
  });

  it('provides camera scanner labels and fallback messages in both languages', () => {
    expect(translate('de', 'exchangeScan')).toBe('Scannen');
    expect(translate('en', 'exchangeScan')).toBe('Scan');
    expect(translate('de', 'exchangeStopScan')).toBe('Stoppen');
    expect(translate('en', 'exchangeStopScan')).toBe('Stop');
    expect(translate('de', 'exchangeScannerHint')).toBe('Richte die Kamera auf den QR-Code.');
    expect(translate('en', 'exchangeScannerHint')).toBe('Point the camera at the QR code.');
    expect(translate('de', 'exchangeScannerUnavailable')).toBe(
      'Auf diesem Gerät gibt es keine Kamera.',
    );
    expect(translate('en', 'exchangeScannerUnavailable')).toBe(
      'There is no camera on this device.',
    );
    expect(translate('de', 'exchangeScannerDenied')).toBe('Die Kamera ist nicht erlaubt.');
    expect(translate('en', 'exchangeScannerDenied')).toBe('Camera access is not allowed.');
    expect(translate('de', 'exchangeScannerNoCamera')).toBe('Keine Kamera gefunden.');
    expect(translate('en', 'exchangeScannerNoCamera')).toBe('No camera found.');
    expect(translate('de', 'exchangeScannerFailed')).toBe(
      'Die Kamera konnte nicht gestartet werden.',
    );
    expect(translate('en', 'exchangeScannerFailed')).toBe('The camera could not be started.');
    expect(translate('de', 'exchangeBackToChooser')).toBe('Zurück zur Haustierauswahl');
    expect(translate('en', 'exchangeBackToChooser')).toBe('Back to pet selection');
    expect(translate('de', 'exchangeBackToSettings')).toBe('Zurück zu den Einstellungen');
    expect(translate('en', 'exchangeBackToSettings')).toBe('Back to settings');
  });
});
