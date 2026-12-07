import { StyleSheet, Text } from 'react-native';

import { ACCENT } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The name of the font as registered by `loadAsync` in the root layout. */
export const WORDMARK_FONT = 'PressStart2P_400Regular';

/**
 * "ALLTIMESCORES" in the pixel type the website's footer uses (Press Start 2P): ALLTIME in the theme's text
 * colour, SCORES in the brand red. Every letter is one font-size wide, so thirteen of them take 13 × `size`;
 * it shrinks to fit when the space is narrower than that.
 */
export function Wordmark({ size = 15 }: { size?: number }) {
  const theme = useTheme();
  return (
    <Text accessibilityRole="header" accessibilityLabel="AllTimeScores" numberOfLines={1} adjustsFontSizeToFit style={[styles.text, { fontSize: size }]}>
      <Text style={{ color: theme.text }}>ALLTIME</Text>
      <Text style={{ color: ACCENT }}>SCORES</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  // The font is a single weight: asking for bold would make Android draw a second, smeared copy of it.
  text: { fontFamily: WORDMARK_FONT, fontWeight: '400' },
});
