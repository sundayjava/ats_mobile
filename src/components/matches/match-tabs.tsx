import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icons/data';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { MATCH_TABS, type MatchTab } from '@/features/matches/tabs';
import { useTheme } from '@/hooks/use-theme';

/** One icon per view: a ball, a club crest (shield) and the follow star. Outlined when off, filled when chosen. */
const TAB_ICON: Record<MatchTab, IconName> = { live: 'football', club: 'shield', following: 'star' };

/** Live, Your club and Following, side by side; the chosen one is filled black or white, opposite to the theme. */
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
            style={[styles.tab, { backgroundColor: active ? theme.text : theme.backgroundElement }]}>
            <Icon name={TAB_ICON[tab]} size={16} color={active ? theme.background : theme.textSecondary} solid={active} />
            <ThemedText type="smallBold" numberOfLines={1} style={{ color: active ? theme.background : theme.textSecondary, flexShrink: 1 }}>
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
  tab: { flex: 1, minHeight: 34, flexDirection: 'row', gap: 6, borderRadius: 20, paddingHorizontal: Spacing.two, alignItems: 'center', justifyContent: 'center' },
});
