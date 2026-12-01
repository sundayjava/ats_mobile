import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { LineupView } from '@/features/match/detail';
import { useTheme } from '@/hooks/use-theme';

const POSITION: Record<string, string> = { G: 'GK', D: 'DEF', M: 'MID', F: 'FWD' };

function PlayerList({ title, players }: { title: string; players: LineupView['starters'] }) {
  return (
    <View style={styles.list}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {title}
      </ThemedText>
      {players.map((p, i) => (
        <View key={`${p.number}-${p.name}-${i}`} style={styles.player}>
          <ThemedText style={styles.number} themeColor="textSecondary">
            {p.number ?? ''}
          </ThemedText>
          <ThemedText style={{ flex: 1 }} numberOfLines={1}>
            {p.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {p.pos ? (POSITION[p.pos] ?? p.pos) : ''}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** One team at a time (home or away), with its formation, coach, starters and substitutes. */
export function LineupsTab({ views }: { views: readonly LineupView[] }) {
  const theme = useTheme();
  const [selected, setSelected] = useState(0);
  const view = views[Math.min(selected, views.length - 1)];
  if (!view) return null;

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.switch}>
        {views.map((v, i) => (
          <Pressable
            key={v.teamId}
            accessibilityRole="button"
            accessibilityState={{ selected: i === selected }}
            onPress={() => setSelected(i)}
            style={[styles.pill, { backgroundColor: i === selected ? ACCENT : theme.backgroundElement }]}>
            <ThemedText type="smallBold" style={{ color: i === selected ? '#fff' : theme.text }} numberOfLines={1}>
              {v.name}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      <ThemedText themeColor="textSecondary">
        {[view.formation, view.coach ? `Coach: ${view.coach}` : null].filter(Boolean).join(' · ')}
      </ThemedText>
      <PlayerList title="Starting XI" players={view.starters} />
      <PlayerList title="Substitutes" players={view.substitutes} />
    </View>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', gap: Spacing.two },
  pill: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.two },
  list: { gap: Spacing.one },
  player: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  number: { width: 28, textAlign: 'right' },
});
