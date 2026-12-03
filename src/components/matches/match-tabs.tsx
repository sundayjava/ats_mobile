import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icons/data';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { MATCH_TABS, type MatchTab } from '@/features/matches/tabs';
import { useTheme } from '@/hooks/use-theme';

/** One icon per view: a ball, a club crest (shield) and the follow star. Outlined when off, filled when chosen. */
const TAB_ICON: Record<MatchTab, IconName> = { live: 'football', club: 'shield', following: 'star' };

/** Live, Your club and Following, side by side; the chosen one is tinted with a soft black or white, opposite to the theme. */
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
            style={[styles.tab, { backgroundColor: theme.backgroundElement }]}>
            {/* A soft tint of the theme's opposite; kept always, only its opacity changes, so the rounding never drops on Android. */}
            <View pointerEvents="none" style={[styles.fill, { backgroundColor: theme.text, opacity: active ? FILL_OPACITY : 0 }]} />
            <Icon name={TAB_ICON[tab]} size={16} color={active ? theme.text : theme.textSecondary} solid={active} />
            <ThemedText type="smallBold" numberOfLines={1} style={{ color: active ? theme.text : theme.textSecondary, flexShrink: 1 }}>
              {labels[tab]}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** How strong the chosen tab's tint is: enough to read as chosen, soft enough not to shout. */
const FILL_OPACITY = 0.14;

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 20 },
  row: { flexDirection: 'row', gap: Spacing.two },
  tab: { flex: 1, minHeight: 34, flexDirection: 'row', gap: 6, borderRadius: 20, paddingHorizontal: Spacing.two, alignItems: 'center', justifyContent: 'center' },
});
