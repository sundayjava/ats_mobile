import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';

/** Follow the phone, or always light, or always dark. */
export type ThemeChoice = 'system' | 'light' | 'dark';

export const THEME_CHOICES: readonly ThemeChoice[] = ['system', 'light', 'dark'];

const STORAGE_KEY = 'ats.theme';

/** A saved value read back from disk: anything unrecognised means follow the phone. */
export function parseThemeChoice(raw: unknown): ThemeChoice {
  return raw === 'light' || raw === 'dark' ? raw : 'system';
}

/**
 * Tells the phone which look the app wants. Everything that reads the colour scheme (our own colours,
 * the navigation theme, the tab bar, the status bar, the system's dialogs) then follows, so nothing
 * else needs to know a choice was made. 'unspecified' hands the decision back to the phone.
 */
export function applyTheme(choice: ThemeChoice) {
  Appearance.setColorScheme(choice === 'system' ? 'unspecified' : choice);
}

interface ThemeState {
  choice: ThemeChoice;
  /** The person's choice, kept on the phone and applied at once. */
  setChoice: (choice: ThemeChoice) => void;
  /** Reads the saved choice and applies it; call once at start-up, before the first screen shows. */
  load: () => Promise<void>;
}

export const useThemeChoice = create<ThemeState>((set) => ({
  choice: 'system',
  setChoice: (choice) => {
    const clean = parseThemeChoice(choice);
    // The screen changes from this state at once. The phone is told a moment later, once the change has been
    // drawn, so its own (slower) switch of dialogs and system bars never holds the screen up.
    set({ choice: clean });
    setTimeout(() => applyTheme(clean), 250);
    AsyncStorage.setItem(STORAGE_KEY, clean).catch(() => {
      // Not remembering is fine: it applies for this session.
    });
  },
  load: async () => {
    let saved: unknown = null;
    try {
      saved = await AsyncStorage.getItem(STORAGE_KEY);
    } catch {
      // Nothing readable: follow the phone.
    }
    const choice = parseThemeChoice(saved);
    set({ choice });
    applyTheme(choice);
  },
}));
