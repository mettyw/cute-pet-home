import { describe, expect, it } from 'vitest';
import {
  LANGUAGE_STORAGE_KEY,
  getStoredLanguage,
  getItemName,
  getClosetTitle,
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

  it('provides localized item and toy names and fixes the hatchling term', () => {
    expect(getItemName('de', 'trampoline')).toBe('Trampolin');
    expect(getItemName('en', 'sunglasses-cool')).toBe('Cool sunglasses');
    expect(getItemName('en', 'sunglasses-cute')).toBe('Cute sunglasses');
    expect(getToyName('de', 'ball')).toBe('Ball');
    expect(getToyName('en', 'fish')).toBe('Fish');
    expect(translate('de', 'hatchling')).toBe('Junges Kätzchen in der zerbrochenen Schale');
  });

  it('formats the closet heading naturally in both languages', () => {
    expect(getClosetTitle('de', 'Luna')).toBe('Lunas Schrank');
    expect(getClosetTitle('en', 'Luna')).toBe("Luna's closet");
  });
});
