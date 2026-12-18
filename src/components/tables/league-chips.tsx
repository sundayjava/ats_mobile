import { useEffect, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet } from 'react-native';

import { LeagueLogo } from '@/components/matches/league-logo';
import { SoftChip } from '@/components/soft-chip';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { TABLE_LEAGUES, type TableLeague } from '@/features/tables/leagues';
import { useTheme } from '@/hooks/use-theme';

/** The competitions to choose between; the chosen one scrolls into view. */
export function LeagueChips({ selected, onSelect, leagues = TABLE_LEAGUES }: { selected: number; onSelect: (id: number) => void; leagues?: readonly TableLeague[] }) {
  const theme = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const at = leagues.findIndex((l) => l.id === selected);
    if (at > 1) scroll.current?.scrollTo({ x: (at - 1) * 150, animated: true });
  }, [selected, leagues]);

  return (
    <ScrollView showsVerticalScrollIndicator={false} ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {leagues.map((league) => {
        const active = league.id === selected;
        return (
          <SoftChip key={league.id} active={active} onPress={() => onSelect(league.id)} style={styles.chip}>
            <LeagueLogo id={league.id} size={20} />
            <ThemedText type="smallBold" style={{ color: active ? theme.text : theme.textSecondary }} numberOfLines={1}>
              {league.short}
            </ThemedText>
          </SoftChip>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { gap: Spacing.two, paddingVertical: Spacing.one },
  chip: { minHeight: 40, flexDirection: 'row', gap: 8, borderRadius: 20, paddingHorizontal: Spacing.three, alignItems: 'center', justifyContent: 'center' },
});
