import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { ACCENT, Fonts, Heading, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'headline' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  // The headline face is a single weight per file: asking for bold on top would make Android draw it twice.
  title: {
    fontFamily: Heading.extra,
    fontSize: 34,
    fontWeight: 400,
    lineHeight: 40,
  },
  subtitle: {
    fontFamily: Heading.extra,
    fontSize: 32,
    lineHeight: 44,
    fontWeight: 400,
  },
  /** A story's headline: callers set the size. */
  headline: {
    fontFamily: Heading.bold,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 400,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    color: ACCENT,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
