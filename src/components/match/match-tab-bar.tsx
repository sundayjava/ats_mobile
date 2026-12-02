import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The match's tabs in one row that scrolls sideways when they don't fit; the open one is underlined. */
export function MatchTabBar<T extends string>({
  tabs,
  selected,
  onSelect,
}: {
  tabs: readonly { key: T; label: string }[];
  selected: T;
  onSelect: (key: T) => void;
}) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.row}>
      {tabs.map((tab) => {
        const active = tab.key === selected;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(tab.key)}
            style={[styles.tab, { borderBottomColor: active ? ACCENT : 'transparent' }]}>
            <ThemedText type="smallBold" style={{ color: active ? theme.text : theme.textSecondary }}>
              {tab.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: Spacing.two },
  tab: { minHeight: 44, paddingHorizontal: Spacing.three, justifyContent: 'center', borderBottomWidth: 3 },
});
