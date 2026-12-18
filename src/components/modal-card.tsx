import type { ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** The dimmed area behind every card that opens over a screen: the same in light and dark. */
export const MODAL_BACKDROP = 'rgba(0,0,0,0.55)';

/**
 * How every small modal card looks, in light and in dark alike: its own raised surface (not the screen's colour, or it
 * disappears into the page), a thin edge in a slightly stronger tone, and a soft shadow. Padding is snug.
 * Used by the club help, the notification question and the dropdown lists, so they match.
 */
export function useModalCard(): ViewStyle {
  const theme = useTheme();
  return {
    backgroundColor: theme.backgroundElement,
    borderColor: theme.backgroundSelected,
    borderWidth: 1,
    borderRadius: 14,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  };
}
