import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useThemeChoice } from '@/features/theme/store';

/**
 * The look the app is showing. A chosen light or dark wins at once, straight from the app's own state,
 * without waiting for the phone to confirm a switch (that round trip is what made the change slow);
 * "phone setting" follows what the phone says.
 */
export function useColorScheme(): 'light' | 'dark' {
  const choice = useThemeChoice((s) => s.choice);
  const system = useSystemColorScheme();
  return choice === 'system' ? (system === 'dark' ? 'dark' : 'light') : choice;
}
