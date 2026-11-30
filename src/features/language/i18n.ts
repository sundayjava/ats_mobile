import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { create } from 'zustand';

import { en } from '@/locales/en';

import { FALLBACK_LANGUAGE, type LanguageChoice, parseChoice, resolveLanguage } from './languages';

const STORAGE_KEY = 'ats.language';

const deviceLanguages = () => getLocales().map((l) => l.languageTag);

const i18next = createInstance();

void i18next.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: FALLBACK_LANGUAGE,
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

interface LanguageState {
  choice: LanguageChoice;
  /** The person's choice, kept on the phone and applied at once. */
  setChoice: (choice: LanguageChoice) => void;
  /** Reads the saved choice; call once at start-up. */
  load: () => Promise<void>;
}

export const useLanguage = create<LanguageState>((set) => ({
  choice: 'system',
  setChoice: (choice) => {
    const clean = parseChoice(choice);
    set({ choice: clean });
    void i18next.changeLanguage(resolveLanguage(clean, deviceLanguages()));
    AsyncStorage.setItem(STORAGE_KEY, clean).catch(() => {
      // Not remembering is fine: it applies for this session.
    });
  },
  load: async () => {
    let saved: unknown = null;
    try {
      saved = await AsyncStorage.getItem(STORAGE_KEY);
    } catch {
      // No saved choice we can read: follow the phone.
    }
    const choice = parseChoice(saved);
    set({ choice });
    await i18next.changeLanguage(resolveLanguage(choice, deviceLanguages()));
  },
}));

export default i18next;
