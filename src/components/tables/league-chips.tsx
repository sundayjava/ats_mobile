import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet } from 'react-native';

import { LeagueLogo } from '@/components/matches/league-logo';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { TABLE_LEAGUES } from '@/features/tables/leagues';
import { useTheme } from '@/hooks/use-theme';

/** The competitions to choose between; the chosen one scrolls into view. */
export function LeagueChips({ selected, onSelect }: { selected: number; onSelect: (id: number) => void }) {
  const theme = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const at = TABLE_LEAGUES.findIndex((l) => l.id === selected);
    if (at > 1) scroll.current?.scrollTo({ x: (at - 1) * 150, animated: true });
  }, [selected]);

  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {TABLE_LEAGUES.map((league) => {
        const active = league.id === selected;
        return (
          <Pressable
            key={league.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(league.id)}
            style={[styles.chip, { backgroundColor: active ? ACCENT : theme.backgroundElement }]}>
            <LeagueLogo id={league.id} size={20} />
            <ThemedText type="smallBold" style={{ color: active ? '#fff' : theme.text }} numberOfLines={1}>
              {league.short}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { gap: Spacing.two, paddingVertical: Spacing.one },
  chip: { minHeight: 40, flexDirection: 'row', gap: 8, borderRadius: 20, paddingHorizontal: Spacing.three, alignItems: 'center', justifyContent: 'center' },
});
