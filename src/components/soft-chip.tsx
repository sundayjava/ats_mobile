import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** How strong the chosen chip's tint is: enough to read as chosen, soft enough not to shout. */
export const CHIP_FILL_OPACITY = 0.14;

/**
 * A chip or tab that is tinted with a soft black or white (opposite to the theme) when chosen. Its text and icons
 * should use `theme.text` when chosen and `theme.textSecondary` otherwise. The tint is always there and only its
 * opacity changes, so the rounding never drops on Android.
 */
export function SoftChip({
  active,
  onPress,
  role = 'button',
  style,
  radius = 20,
  children,
}: {
  active: boolean;
  onPress: () => void;
  role?: 'button' | 'tab';
  style: StyleProp<ViewStyle>;
  radius?: number;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole={role} accessibilityState={{ selected: active }} onPress={onPress} style={[style, { backgroundColor: theme.backgroundElement, borderRadius: radius }]}>
      <View pointerEvents="none" style={[styles.fill, { backgroundColor: theme.text, opacity: active ? CHIP_FILL_OPACITY : 0, borderRadius: radius }]} />
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});
