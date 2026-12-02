import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useDrawer } from '@/features/drawer/store';
import { useTheme } from '@/hooks/use-theme';

/** A screen's big title with the menu button at its right end, which opens the side drawer. */
export function ScreenTitle({ children, trailing }: { children: ReactNode; trailing?: ReactNode }) {
  const theme = useTheme();
  const show = useDrawer((s) => s.show);
  return (
    <View style={styles.row}>
      <ThemedText type="title" accessibilityRole="header" style={styles.title}>
        {children}
      </ThemedText>
      {trailing}
      <Pressable accessibilityRole="button" accessibilityLabel="Search" onPress={() => router.push('/search')} hitSlop={8} style={styles.menu}>
        <Icon name="search" size={24} color={theme.text} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Menu" onPress={show} hitSlop={8} style={styles.menu}>
        <Icon name="menu" size={26} color={theme.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  title: { flex: 1 },
  menu: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
