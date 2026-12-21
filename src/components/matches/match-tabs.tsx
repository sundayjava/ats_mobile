import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icons/data';
import { SoftChip } from '@/components/soft-chip';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { MATCH_TABS, type MatchTab } from '@/features/matches/tabs';
import { useTheme } from '@/hooks/use-theme';

/** One icon per view: a ball, a clock, a club crest (shield) and the follow star. Outlined when off, filled when chosen. */
const TAB_ICON: Record<MatchTab, IconName> = { all: 'football', live: 'clock', club: 'shield', following: 'star' };

/** All, Live, Your club and Following, side by side; the chosen one is tinted with a soft black or white, opposite to the theme. */
export function MatchTabs({ selected, onSelect, labels }: { selected: MatchTab; onSelect: (tab: MatchTab) => void; labels: Record<MatchTab, string> }) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {MATCH_TABS.map((tab) => {
        const active = tab === selected;
        return (
          <SoftChip key={tab} role="tab" active={active} onPress={() => onSelect(tab)} style={styles.tab}>
            <Icon name={TAB_ICON[tab]} size={16} color={active ? theme.text : theme.textSecondary} solid={active} />
            <ThemedText type="smallBold" numberOfLines={1} style={{ color: active ? theme.text : theme.textSecondary, flexShrink: 1 }}>
              {labels[tab]}
            </ThemedText>
          </SoftChip>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  // Each takes the room its words need and shares what is left, so four fit a narrow phone without cutting a name.
  tab: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: 34, flexDirection: 'row', gap: 4, borderRadius: 20, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
});
