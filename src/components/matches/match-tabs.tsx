import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { MATCH_TABS, type MatchTab } from '@/features/matches/tabs';
import { useTheme } from '@/hooks/use-theme';

/** Live, Your club and Following, side by side; the chosen one is filled with the accent. */
export function MatchTabs({ selected, onSelect, labels }: { selected: MatchTab; onSelect: (tab: MatchTab) => void; labels: Record<MatchTab, string> }) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {MATCH_TABS.map((tab) => {
        const active = tab === selected;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(tab)}
            style={[styles.tab, { backgroundColor: active ? ACCENT : theme.backgroundElement }]}>
            <ThemedText type="smallBold" numberOfLines={1} style={{ color: active ? '#fff' : theme.text }}>
              {labels[tab]}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  tab: { flex: 1, minHeight: 40, borderRadius: 20, paddingHorizontal: Spacing.two, alignItems: 'center', justifyContent: 'center' },
});
